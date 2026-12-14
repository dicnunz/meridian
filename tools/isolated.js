// Serve only one local HTML file on an ephemeral loopback port. In this
// test path the browser receives ordinary HTTP chunks, not a base64 copy
// of the whole build over a single DevTools interception message.
import http from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { once } from 'node:events'
export async function oneFile(page, filename) {
  const info = statSync(filename)
  const server = http.createServer((req, res) => {
    if (req.url.split('?')[0] !== '/' || req.method !== 'GET') {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': String(info.size),
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src data: blob:; font-src data:; worker-src blob:",
    })
    const stream = createReadStream(filename)
    stream.on('error', () => res.destroy())
    res.on('close', () => stream.destroy())
    stream.pipe(res)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  server.unref()
  const root = 'http://127.0.0.1:' + server.address().port + '/'
  page.once('close', () => server.close())
  const requests = []
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url().split('?')[0])
  })
  return { root, requests }
}
