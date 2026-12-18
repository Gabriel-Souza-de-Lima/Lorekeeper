import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { constants } from 'node:fs'
import { copyFile, lstat, mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { assertClosed, lockAcervo, migrateVerifiedCopy } from './maintenance.ts'

type Release = { sequence: number; revision: string }
type Selection = Release & { database: string }

function validRelease(release: Release) {
  return Number.isSafeInteger(release?.sequence) && release.sequence > 0 &&
    /^[a-f0-9]{40}$/.test(release.revision)
}

function missing(error: unknown) {
  return (error as NodeJS.ErrnoException).code === 'ENOENT'
}

export async function readSelection(data: string): Promise<Selection | undefined> {
  try {
    const current = JSON.parse(await readFile(resolve(data, 'active-release.json'), 'utf8')) as Selection
    if (!validRelease(current) || !/^(?:lorekeeper|acervo-[a-f0-9-]{36})\.sqlite$/.test(current.database)) {
      throw new Error('A seleção do acervo ativo é inválida.')
    }
    return current
  } catch (error) {
    if (!missing(error)) throw error
  }
}

export async function lockSelectedDatabase(data: string, database: string) {
  const unlock = lockAcervo(resolve(data, 'active-release'))
  try {
    const current = await readSelection(data)
    if (!current || resolve(data, current.database) !== resolve(database)) {
      throw new Error('Esta versão não aponta para o acervo ativo.')
    }
    return unlock
  } catch (error) {
    unlock()
    throw error
  }
}

export async function verifyRelease(root: string, expected: Release) {
  const manifest = JSON.parse((await readFile(resolve(root, 'manifest.json'), 'utf8')).replace(/^\uFEFF/, ''))
  if (manifest.revision !== expected.revision || manifest.sequence !== expected.sequence || !Array.isArray(manifest.files)) {
    throw new Error('O manifesto não corresponde à versão instalada.')
  }
  const seen = new Set<string>()
  for (const entry of manifest.files) {
    const { path, sha256, size } = entry
    if (typeof path !== 'string' || !/^[A-Fa-f0-9]{64}$/.test(sha256) || !Number.isSafeInteger(size)) {
      throw new Error('O manifesto contém um arquivo inválido.')
    }
    const filename = resolve(root, path)
    if (!filename.startsWith(resolve(root) + sep) || seen.has(path)) throw new Error('Caminho inválido no manifesto.')
    seen.add(path)
    const file = await lstat(filename)
    if (!file.isFile() || file.size !== size) throw new Error('Arquivo ausente ou alterado: ' + path)
    const digest = createHash('sha256')
    for await (const block of createReadStream(filename)) digest.update(block)
    if (digest.digest('hex') !== sha256.toLowerCase()) throw new Error('Arquivo alterado: ' + path)
  }
  for (const name of ['Lorekeeper.exe', 'runtime/node.exe', 'release.json', 'src/server/index.ts', 'dist/index.html']) {
    if (!seen.has(name)) throw new Error('A instalação está incompleta.')
  }
}

export async function activateRelease(data: string, release: Release, migrate = migrateVerifiedCopy) {
  if (!validRelease(release)) throw new Error('Versão da distribuição inválida.')
  await mkdir(data, { recursive: true, mode: 0o700 })
  const releaseLock = lockAcervo(resolve(data, 'active-release'))
  try {
    const current = await readSelection(data)
    if (current && current.sequence > release.sequence) throw new Error('Esta versão é anterior à versão do acervo.')
    if (current && current.sequence === release.sequence) {
      if (current.revision !== release.revision) throw new Error('Esta sequência já pertence a outra revisão.')
      await assertClosed(resolve(data, current.database))
      return current
    }

    const database = current?.database ?? 'lorekeeper.sqlite'
    const active = resolve(data, database)
    const unlock = lockAcervo(active)
    let staged: string | undefined
    const marker = resolve(data, 'active-release-' + randomUUID() + '.tmp')
    try {
      await assertClosed(active)
      let exists = true
      try {
        if (!(await lstat(active)).isFile()) throw new Error('O acervo precisa ser um arquivo regular.')
      } catch (error) {
        if (!missing(error)) throw error
        exists = false
      }
      if (current && !exists) throw new Error('O acervo ativo não foi localizado; recupere uma cópia antes de atualizar.')
      const next = { ...release, database }
      if (exists) {
        next.database = 'acervo-' + randomUUID() + '.sqlite'
        staged = resolve(data, next.database)
        await copyFile(active, staged, constants.COPYFILE_EXCL)
        await assertClosed(active)
        migrate(staged)
        await assertClosed(staged)
      } else {
        // A fresh installation gets an empty, fully initialized database before activation.
        next.database = 'acervo-' + randomUUID() + '.sqlite'
        staged = resolve(data, next.database)
        migrate(staged)
        await assertClosed(staged)
      }
      const file = await open(staged, 'r+')
      try { await file.sync() } finally { await file.close() }
      const pointer = await open(marker, 'wx', 0o600)
      try { await pointer.writeFile(JSON.stringify(next)); await pointer.sync() } finally { await pointer.close() }
      await rename(marker, resolve(data, 'active-release.json'))
      staged = undefined
      return next
    } finally {
      unlock()
      await rm(marker, { force: true })
      if (staged) await rm(staged, { force: true })
    }
  } finally {
    releaseLock()
  }
}
