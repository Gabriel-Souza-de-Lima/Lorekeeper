import type { onRequestHookHandler } from 'fastify'

export function localAccess(port: number, httpsOrigins = ''): onRequestHookHandler {
  const localAuthorities = ['127.0.0.1', 'localhost'].map(host => port === 80 ? host : host + ':' + port)
  const origins = new Map(localAuthorities.map(host => [host, 'http://' + host]))
  const proxyHosts = new Set<string>()
  for (const entry of httpsOrigins.split(',').map(value => value.trim()).filter(Boolean)) {
    const url = new URL(entry)
    if (url.protocol !== 'https:' || entry !== url.origin || !url.hostname.endsWith('.ts.net')) {
      throw new Error('Informe origens HTTPS canônicas do Tailscale em LOREKEEPER_HTTPS_ORIGINS.')
    }
    proxyHosts.add(url.host)
    origins.set(url.host, url.origin)
  }

  return (request, reply, done) => {
    const host = request.headers.host ?? ''
    const expectedOrigin = origins.get(host)
    const origin = request.headers.origin
    const read = request.method === 'GET' || request.method === 'HEAD'
    const forwarded = Object.keys(request.headers).some(name =>
      name === 'forwarded' || name.startsWith('x-forwarded-') || name === 'x-real-ip')
    const rawHeaders = request.raw.rawHeaders
    const headerNames = rawHeaders.filter((_, index) => index % 2 === 0).map(name => name.toLowerCase())
    if (!expectedOrigin ||
      headerNames.filter(name => name === 'host').length !== 1 ||
      headerNames.filter(name => name === 'origin').length > 1 ||
      (forwarded && !proxyHosts.has(host)) ||
      (origin === undefined ? !read : origin !== expectedOrigin) ||
      request.method === 'OPTIONS' ||
      request.headers['sec-fetch-site'] === 'cross-site') {
      void reply.code(403).send({ message: 'Endereço ou origem não autorizada.' })
      return
    }
    done()
  }
}
