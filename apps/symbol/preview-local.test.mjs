import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

test('the MIDI endpoint serves only the configured local file to the local preview', async (ctx) => {
  const folder = await mkdtemp(join(tmpdir(), 'canon-preview-test-'))
  ctx.after(() => rm(folder, { recursive: true, force: true }))
  const filename = join(folder, 'fixture.mid')
  const child = spawn(process.execPath, [fileURLToPath(new URL('./preview-local.mjs', import.meta.url))], {
    env: { ...process.env, CANON_STUDIO_PORT: '0', CANON_STUDIO_DEFAULT_MIDI: filename },
    stdio: ['ignore', 'pipe', 'inherit']
  })
  ctx.after(async () => {
    if (child.exitCode !== null || child.signalCode !== null) return
    const exited = once(child, 'exit')
    child.kill()
    await exited
  })
  const lines = createInterface({ input: child.stdout })
  const [startup] = await once(lines, 'line')
  assert.match(startup, /^preview: /)
  const address = JSON.parse(startup.slice('preview: '.length))
  assert.equal(new URL(address).hostname, '127.0.0.1')
  const url = new URL('studio-default-midi', address)
  assert.equal((await fetch(url)).status, 204)

  await writeFile(filename, Buffer.alloc(16))
  assert.equal((await fetch(url)).status, 204)
  const bytes = Buffer.from([77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96])
  await writeFile(filename, bytes)
  const result = await fetch(url)
  assert.equal(result.headers.get('content-type'), 'audio/midi')
  assert.equal(result.headers.get('cache-control'), 'no-store')
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), bytes)
  assert.equal(result.headers.get('access-control-allow-origin'), null)

  const crossOrigin = await fetch(url, { headers: { Origin: 'http://localhost' } })
  assert.equal(crossOrigin.status, 403)
  const otherHost = await new Promise((resolve, reject) => {
    get(url, { headers: { Host: 'localhost' } }, response => {
      response.resume()
      resolve(response.statusCode)
    }).on('error', reject)
  })
  assert.equal(otherHost, 403)
  assert.equal((await fetch(new URL('fixture.mid', address))).status, 404)
})
