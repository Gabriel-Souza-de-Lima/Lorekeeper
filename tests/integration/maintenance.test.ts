import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { openDatabase } from '../../src/server/database.ts'
import { createVerifiedBackup, restoreAcervo } from '../../src/server/maintenance.ts'

test('WIN-05/06: copia WAL, recupera com chave portátil e preserva o original', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'lk recuperação '))
  const source = join(dir, 'source.sqlite')
  const destination = join(dir, 'destination.sqlite')
  const backup = join(dir, 'external.lkb')
  const key = randomBytes(32)
  const writer = openDatabase(source)
  const other = openDatabase(destination)
  try {
    writer.prepare("INSERT INTO campaigns (id, name, created_at, updated_at) VALUES ('source', 'Campanha recuperada', '1', '1')").run()
    other.prepare("INSERT INTO campaigns (id, name, created_at, updated_at) VALUES ('other', 'Campanha anterior', '1', '1')").run()
    other.close()
    await createVerifiedBackup(source, backup, key)
    const original = await readFile(destination)
    await assert.rejects(restoreAcervo(backup, destination, randomBytes(32)))
    assert.deepEqual(await readFile(destination), original)
    await writeFile(destination + '-wal', '')
    await assert.rejects(restoreAcervo(backup, destination, key), /servidor|auxiliar/)
    assert.deepEqual(await readFile(destination), original)
    await rm(destination + '-wal')
    const recovery = await restoreAcervo(backup, destination, key)
    assert.ok(recovery)
    const restored = openDatabase(destination)
    const previous = openDatabase(recovery)
    try {
      assert.equal(restored.prepare('SELECT name FROM campaigns').pluck().get(), 'Campanha recuperada')
      assert.equal(previous.prepare('SELECT name FROM campaigns').pluck().get(), 'Campanha anterior')
    } finally {
      restored.close()
      previous.close()
    }
  } finally {
    if (other.open) other.close()
    writer.close()
    await rm(dir, { recursive: true, force: true })
  }
})

test('WIN-06: bloqueia restauração concorrente e preserva anexos, histórico e vínculos', async () => {
  const { lockAcervo } = await import('../../src/server/maintenance.ts')
  const dir = await mkdtemp(join(tmpdir(), 'lk-exclusao-'))
  const database = join(dir, 'acervo.sqlite')
  const backup = join(dir, 'acervo.lkb')
  const key = randomBytes(32)
  const seed = openDatabase(database)
  try {
    seed.exec(`
      INSERT INTO campaigns (id, name, created_at, updated_at) VALUES ('c', 'Fictícia', '1', '1');
      INSERT INTO documents (id, campaign_id, type, title, body, created_at, updated_at)
        VALUES ('s', 'c', 'session', 'Sessão', '', '1', '1'), ('w', 'c', 'npc', 'NPC', '', '1', '1');
      INSERT INTO sessions (document_id, session_date) VALUES ('s', '2026-01-01');
      INSERT INTO session_revisions (document_id, version, title, body, created_at) VALUES ('s', 1, 'Revisão', 'Texto', '1');
      INSERT INTO document_links (source_id, target_id, origin) VALUES ('s', 'w', 'manual');
      INSERT INTO attachments (id, campaign_id, name, filename, origin, mime, bytes, sha256, created_at)
        VALUES ('a', 'c', 'Anexo', 'anexo.png', '', 'image/png', X'010203', 'hash', '1');
    `)
    await createVerifiedBackup(database, backup, key)
    seed.close()
    await createVerifiedBackup(database, join(dir, 'backup-com-servidor-parado.lkb'), key)
    const unlock = lockAcervo(database)
    try {
      await assert.rejects(restoreAcervo(backup, database, key), /em uso/)
    } finally {
      unlock()
    }
    await restoreAcervo(backup, database, key)
    const result = openDatabase(database)
    try {
      assert.equal(result.prepare('SELECT body FROM session_revisions').pluck().get(), 'Texto')
      assert.equal(result.prepare('SELECT target_id FROM document_links').pluck().get(), 'w')
      assert.deepEqual(result.prepare('SELECT bytes FROM attachments').pluck().get(), Buffer.from([1, 2, 3]))
      assert.deepEqual(result.pragma('foreign_key_check'), [])
    } finally { result.close() }
  } finally {
    if (seed.open) seed.close()
    await rm(dir, { recursive: true, force: true })
  }
})

test('WIN-07: ativação troca o conjunto em uma publicação e falha deixa o anterior selecionado', async () => {
  const { activateRelease, readSelection } = await import('../../src/server/release-maintenance.ts')
  const folder = await mkdtemp(join(tmpdir(), 'lk-ativacao-'))
  const db = join(folder, 'lorekeeper.sqlite')
  const seed = openDatabase(db)
  seed.exec("INSERT INTO campaigns (id, name, created_at, updated_at) VALUES ('c', 'Fictícia', '1', '1')")
  seed.close()
  const first = { sequence: 1, revision: 'a'.repeat(40) }
  const second = { sequence: 2, revision: 'b'.repeat(40) }
  try {
    const initial = await activateRelease(folder, first)
    await assert.rejects(activateRelease(folder, second, () => { throw new Error('falha na migração') }), /falha na migração/)
    assert.deepEqual(await readSelection(folder), initial)
    const updated = await activateRelease(folder, second)
    assert.equal(updated.sequence, 2)
    assert.notEqual(updated.database, initial.database)
    const result = openDatabase(join(folder, updated.database))
    try {
      assert.equal(result.prepare('SELECT name FROM campaigns').pluck().get(), 'Fictícia')
      assert.equal(result.pragma('integrity_check', { simple: true }), 'ok')
    } finally { result.close() }
    assert.deepEqual(await activateRelease(folder, second), updated)
    await assert.rejects(activateRelease(folder, first), /anterior/)
    await assert.rejects(activateRelease(folder, { ...second, revision: 'c'.repeat(40) }), /sequência/)
    assert.deepEqual(await readSelection(folder), updated)
  } finally { await rm(folder, { recursive: true, force: true }) }
})

test('WIN-07/09: rejeita dois processos de versão e arquivos de instalação adulterados', async () => {
  const { createHash } = await import('node:crypto')
  const { dirname } = await import('node:path')
  const { mkdir } = await import('node:fs/promises')
  const { activateRelease, lockSelectedDatabase, verifyRelease } = await import('../../src/server/release-maintenance.ts')
  const folder = await mkdtemp(join(tmpdir(), 'lk-manifesto-'))
  const revision = { sequence: 1, revision: 'd'.repeat(40) }
  const files = ['Lorekeeper.exe', 'runtime/node.exe', 'release.json', 'src/server/index.ts', 'dist/index.html']
  try {
    for (const name of files) {
      const file = join(folder, name)
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, 'fixture')
    }
    const manifest = files.map(path => ({
      path, size: 7, sha256: createHash('sha256').update('fixture').digest('hex'),
    }))
    await writeFile(join(folder, 'manifest.json'), JSON.stringify({ ...revision, files: manifest }))
    await verifyRelease(folder, revision)
    await writeFile(join(folder, 'dist/index.html'), 'damaged')
    await assert.rejects(verifyRelease(folder, revision), /alterado/)
    const selection = await activateRelease(folder, revision)
    const unlock = await lockSelectedDatabase(folder, join(folder, selection.database))
    try {
      await assert.rejects(activateRelease(folder, { sequence: 2, revision: 'e'.repeat(40) }), /em uso/)
    } finally { unlock() }
    await assert.rejects(lockSelectedDatabase(folder, join(folder, 'acervo-incorreto.sqlite')), /acervo ativo/)
  } finally { await rm(folder, { recursive: true, force: true }) }
})
