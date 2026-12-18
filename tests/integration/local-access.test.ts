import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../../src/server/app.ts'
import { localAccess } from '../../src/server/local-access.ts'

test('WIN-08: valida autoridade, origem e proxy antes de persistir', async () => {
  const app = createApp(':memory:', undefined, localAccess(3000, 'https://lore.example.ts.net'))
  const url = '/api/campaigns'
  const local = '127.0.0.1:3000'
  try {
    for (const headers of [
      { host: 'rebind.example:3000', origin: 'http://rebind.example:3000' },
      { host: '127.0.0.1:3001', origin: 'http://127.0.0.1:3001' },
      { host: local, origin: 'https://external.example' },
      { host: local, origin: 'null' },
      { host: local },
      { host: local, origin: 'http://' + local, 'x-forwarded-host': 'external.example' },
      { host: local, origin: 'http://' + local, forwarded: 'host=external.example' },
      { host: local, origin: 'https://lore.example.ts.net' },
    ]) {
      const response = await app.inject({ method: 'POST', url, payload: { name: 'Indevida' }, headers })
      assert.equal(response.statusCode, 403, JSON.stringify(headers))
    }
    assert.equal((await app.inject({ method: 'OPTIONS', url, headers: {
      host: local, origin: 'https://external.example', 'access-control-request-method': 'POST',
    } })).statusCode, 403)
    assert.equal((await app.inject({ method: 'POST', url, payload: 'name=Indevida', headers: {
      host: local, origin: 'https://external.example', 'content-type': 'application/x-www-form-urlencoded',
    } })).statusCode, 403)
    assert.deepEqual((await app.inject({ url, headers: { host: local } })).json(), [])
    for (const [host, origin] of [[local, 'http://' + local], ['lore.example.ts.net', 'https://lore.example.ts.net']]) {
      assert.equal((await app.inject({ method: 'POST', url, payload: { name: host }, headers: { host, origin } })).statusCode, 201)
    }
    assert.equal((await app.inject({ url, headers: {
      host: 'lore.example.ts.net', 'x-forwarded-proto': 'https',
    } })).json().length, 2)
  } finally {
    await app.close()
  }
})
