import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { createApp } from './app.ts'
import { localAccess } from './local-access.ts'
import { lockAcervo } from './maintenance.ts'
import { lockSelectedDatabase } from './release-maintenance.ts'

async function start() {
  const supervised = process.argv.includes('--supervised')
  const port = Number(process.env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Porta inválida.')
  const access = localAccess(port, process.env.LOREKEEPER_HTTPS_ORIGINS)
  const database = resolve(process.env.LOREKEEPER_DB_PATH || 'data/lorekeeper.sqlite')
  mkdirSync(dirname(database), { recursive: true })
  const data = supervised ? process.env.LOREKEEPER_INSTALL_DATA : undefined
  const unlockSelection = data ? await lockSelectedDatabase(data, database) : undefined
  let unlockDatabase: (() => void) | undefined
  const unlock = () => {
    try { unlockDatabase?.() } finally { unlockSelection?.() }
  }
  let app: ReturnType<typeof createApp>
  try {
    if (supervised) unlockDatabase = lockAcervo(database)
    app = createApp(database, resolve('dist'), access)
  } catch (error) {
    unlock()
    throw error
  }

  try {
    const address = await app.listen({ host: '127.0.0.1', port })
    const control = supervised ? createInterface({ input: process.stdin }) : undefined
    let shutdown: Promise<void> | undefined
    const stop = () => {
      shutdown ??= app.close().catch(error => {
        console.error(error)
        process.exitCode = 1
      }).finally(() => {
        unlock()
        control?.close()
        if (control) process.stdin.destroy()
      })
      return shutdown
    }
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
    control?.on('line', line => { if (line === 'STOP') void stop() })
    control?.once('close', stop)
    console.log(supervised ? 'READY ' + address : 'Lorekeeper disponível em ' + address)
  } catch (error) {
    try { await app.close() } finally { unlock() }
    throw error
  }
}

try {
  await start()
} catch (error) {
  console.error(error)
  process.exitCode = 1
}
