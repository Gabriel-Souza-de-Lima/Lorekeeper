import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { test } from 'node:test'
import Database from 'better-sqlite3'

test('WIN-02/03/04: prontidão, persistência, encerramento e porta ocupada', { timeout: 15_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'Lorekeeper sessão '))
  const database = join(folder, 'acervo.sqlite')
  const occupied = createServer()
  await new Promise<void>(resolve => occupied.listen(0, '127.0.0.1', resolve))
  const address = occupied.address()
  assert.ok(address && typeof address !== 'string')
  const port = address.port
  const origin = 'http://127.0.0.1:' + port
  const active = new Set<ReturnType<typeof spawn>>()
  function start() {
    const child = spawn(process.execPath, ['src/server/index.ts', '--supervised'], {
      env: { ...process.env, PORT: String(port), LOREKEEPER_DB_PATH: database, LOREKEEPER_HTTPS_ORIGINS: '' },
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    active.add(child)
    child.stdin.on('error', () => {})
    const done = once(child, 'close').then(([code]) => { active.delete(child); return code })
    return { child, done, lines: createInterface({ input: child.stdout }) }
  }

  try {
    const blocked = start()
    const errors = once(blocked.child.stderr, 'data')
    assert.equal(await blocked.done, 1)
    assert.match(String((await errors)[0]), /EADDRINUSE/)
    await new Promise<void>(resolve => occupied.close(() => resolve()))

    for (const fresh of [true, false]) {
      const server = start()
      const line = await Promise.race([once(server.lines, 'line').then(([message]) => message), server.done])
      assert.equal(line, 'READY ' + origin)
      const endpoint = origin + '/api/campaigns'
      const records = await (await fetch(endpoint)).json()
      assert.equal(records.length, fresh ? 0 : 1)
      if (fresh) {
        assert.equal((await fetch(endpoint, {
          method: 'POST', headers: { origin, 'content-type': 'application/json' },
          body: JSON.stringify({ name: 'Campanha fictícia' }),
        })).status, 201)
      }
      server.child.stdin.end('STOP\n')
      assert.equal(await server.done, 0)
      const db = new Database(database, { fileMustExist: true })
      try {
        assert.equal(db.pragma('integrity_check', { simple: true }), 'ok')
        assert.deepEqual(db.pragma('foreign_key_check'), [])
        db.exec('BEGIN EXCLUSIVE; COMMIT')
      } finally {
        db.close()
      }
    }
  } finally {
    if (occupied.listening) occupied.close()
    await Promise.all([...active].map(async child => {
      const ended = once(child, 'close')
      child.kill()
      await ended
    }))
    await rm(folder, { recursive: true, force: true })
  }
})

test('WIN-04: fechamento aguarda uma gravação aceita pelo Fastify', { timeout: 10_000 }, async () => {
  const { createApp } = await import('../../src/server/app.ts')
  const folder = await mkdtemp(join(tmpdir(), 'Lorekeeper operação '))
  const database = join(folder, 'acervo.sqlite')
  const app = createApp(database)
  const entered = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  let closing: Promise<void> | undefined
  let client: Promise<Response> | undefined
  try {
    app.addHook('preHandler', async request => {
      if (request.method !== 'POST') return
      entered.resolve()
      await release.promise
    })
    const origin = await app.listen({ host: '127.0.0.1', port: 0 })
    client = fetch(origin + '/api/campaigns', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Operação em andamento' }),
    })
    await Promise.race([entered.promise, client.then(() => assert.fail('A requisição deveria estar em andamento.'))])
    closing = app.close()
    release.resolve()
    const response = await client
    assert.equal(response.status, 201)
    const { id } = await response.json()
    await closing
    const db = new Database(database, { fileMustExist: true, readonly: true })
    try {
      assert.deepEqual(db.prepare('SELECT id FROM campaigns').all(), [{ id }])
    } finally {
      db.close()
    }
  } finally {
    release.resolve()
    await client?.catch(() => {})
    await (closing ?? app.close())
    await rm(folder, { recursive: true, force: true })
  }
})
