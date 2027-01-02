import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'

const host = '127.0.0.1'
const port = Number(process.env.CANON_STUDIO_PORT ?? 43761)
const defaultMidi = process.env.CANON_STUDIO_DEFAULT_MIDI
const page = new URL('./index.html', import.meta.url)
const maxMidiBytes = 10 * 1024 * 1024

if (process.argv.length > 2 || !Number.isInteger(port) || port < 0 || port > 65535) {
  const help = process.argv.length === 3 && process.argv[2] === '--help'
  if (!help) console.log('error: Use no arguments and a valid CANON_STUDIO_PORT.')
  console.log('usage: node apps/symbol/preview-local.mjs')
  console.log('configuration: CANON_STUDIO_DEFAULT_MIDI and CANON_STUDIO_PORT are optional.')
  process.exit(help ? 0 : 2)
}

const server = createServer(async (request, response) => {
  const address = `${host}:${server.address().port}`
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('X-Content-Type-Options', 'nosniff')
  if (request.headers.host !== address ||
      (request.headers.origin && request.headers.origin !== `http://${address}`) ||
      ![undefined, 'none', 'same-origin'].includes(request.headers['sec-fetch-site'])) {
    response.writeHead(403).end()
    return
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405).end()
    return
  }
  if (request.url === '/studio-default-midi') {
    try {
      const info = defaultMidi && await stat(defaultMidi)
      if (!info || !info.isFile() || info.size < 14 || info.size > maxMidiBytes) {
        response.writeHead(204).end()
        return
      }
      const bytes = await readFile(defaultMidi)
      if (bytes.length > maxMidiBytes || bytes.toString('ascii', 0, 4) !== 'MThd') {
        response.writeHead(204).end()
        return
      }
      response.writeHead(200, { 'Content-Type': 'audio/midi', 'Content-Length': bytes.length })
        .end(request.method === 'HEAD' ? undefined : bytes)
    } catch {
      response.writeHead(204).end()
    }
    return
  }
  if (request.url !== '/' && request.url !== '/index.html') {
    response.writeHead(404).end()
    return
  }
  try {
    const html = await readFile(page)
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': html.length })
      .end(request.method === 'HEAD' ? undefined : html)
  } catch {
    response.writeHead(500).end()
  }
})

server.on('error', () => {
  console.log('error: The preview could not bind to the loopback port.')
  console.log('help: Close the existing preview or set CANON_STUDIO_PORT to a free port.')
  process.exitCode = 1
})
server.listen(port, host, () => console.log(`preview: "http://${host}:${server.address().port}/"`))
