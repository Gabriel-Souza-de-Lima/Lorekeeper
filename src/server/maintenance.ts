import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { link, lstat, mkdir, mkdtemp, open, rename, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { validateDatabase } from './backup.ts'
import { openDatabase } from './database.ts'
import { encryptBackup, restoreEncryptedBackup } from './encrypted-backup.ts'

async function entry(path: string) {
  try {
    return await lstat(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
}

export async function assertClosed(database: string) {
  for (const suffix of ['-wal', '-shm', '-journal']) {
    if (await entry(database + suffix)) {
      throw new Error('Arquivo auxiliar encontrado. Confirme que o servidor está fechado; preserve os arquivos do acervo.')
    }
  }
}

export function migrateVerifiedCopy(path: string) {
  const copy = openDatabase(path)
  try { validateDatabase(copy) } finally { copy.close() }
}

export async function createVerifiedBackup(database: string, destination: string, key: Buffer) {
  const target = resolve(destination)
  const external = await mkdtemp(join(dirname(target), '.lorekeeper-backup-'))
  try {
    const copy = join(external, 'backup.lkb')
    const local = await mkdtemp(join(dirname(resolve(database)), '.lorekeeper-verificacao-'))
    try {
      await encryptBackup(database, copy, key, true)
      await restoreEncryptedBackup(copy, join(local, 'verified.sqlite'), key)
      await link(copy, target)
    } finally {
      await rm(local, { recursive: true, force: true })
    }
  } finally {
    await rm(external, { recursive: true, force: true })
  }
}

export function lockAcervo(database: string) {
  const lock = new Database(resolve(database) + '.operation-lock', { timeout: 0 })
  try {
    lock.exec('BEGIN IMMEDIATE')
  } catch (error) {
    lock.close()
    if ((error as { code?: string }).code === 'SQLITE_BUSY') {
      throw new Error('O acervo está em uso por outro processo do Lorekeeper.')
    }
    throw error
  }
  return () => lock.close()
}

export async function restoreAcervo(backup: string, database: string, key: Buffer) {
  const unlock = lockAcervo(database)
  try {
    return await replaceWithVerifiedCopy(backup, database, key)
  } finally {
    unlock()
  }
}

async function replaceWithVerifiedCopy(backup: string, database: string, key: Buffer) {
  const active = resolve(database)
  await assertClosed(active)
  const original = await entry(active)
  if (original && !original.isFile()) throw new Error('O acervo ativo precisa ser um arquivo regular.')
  const staged = await mkdtemp(join(dirname(active), '.lorekeeper-restauracao-'))
  const incoming = join(staged, 'candidate.sqlite')
  try {
    await restoreEncryptedBackup(backup, incoming, key)
    migrateVerifiedCopy(incoming)

    const verified = await open(incoming, 'r+')
    try { await verified.sync() } finally { await verified.close() }
    await assertClosed(incoming)
    await assertClosed(active)
    const current = await entry(active)
    if (original?.ino !== current?.ino || original?.size !== current?.size ||
        original?.mtimeMs !== current?.mtimeMs) throw new Error('O acervo mudou durante a restauração.')

    if (!original) {
      await link(incoming, active)
      return
    }
    const recoveryDir = join(dirname(active), 'recuperacao')
    await mkdir(recoveryDir, { recursive: true, mode: 0o700 })
    const previous = join(recoveryDir, 'anterior-' + randomUUID() + '.sqlite')
    await link(active, previous)
    await rename(incoming, active)
    return previous
  } finally {
    await rm(staged, { recursive: true, force: true })
  }
}
