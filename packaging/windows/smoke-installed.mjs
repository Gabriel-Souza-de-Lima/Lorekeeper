import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [root, profile] = process.argv.slice(2)
const load = path => import(pathToFileURL(resolve(root, 'src/server', path)))
const { openDatabase } = await load('database.ts')
const { createVerifiedBackup, restoreAcervo } = await load('maintenance.ts')
const active = JSON.parse(await readFile(resolve(profile, 'active-release.json'), 'utf8'))
const source = resolve(profile, active.database)
const database = openDatabase(source)
try {
  database.exec("INSERT INTO campaigns (id, name, created_at, updated_at) VALUES ('beta', 'Campanha fictícia', '1', '1')")
  const key = randomBytes(32)
  const backup = resolve(profile, 'smoke.lkb')
  const restored = resolve(profile, 'restored.sqlite')
  await createVerifiedBackup(source, backup, key)
  await assert.rejects(restoreAcervo(backup, restored, randomBytes(32)))
  await restoreAcervo(backup, restored, key)
  const copy = openDatabase(restored)
  try {
    assert.equal(copy.prepare('SELECT name FROM campaigns').pluck().get(), 'Campanha fictícia')
    assert.equal(copy.pragma('integrity_check', { simple: true }), 'ok')
  } finally {
    copy.close()
  }
} finally {
  database.close()
}
console.log('Smoke instalado: SQLite, backup criptografado, chave incorreta e restauração aprovados.')
