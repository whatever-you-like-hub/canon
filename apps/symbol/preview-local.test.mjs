import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { get } from 'node:http'
import { createInterface } from 'node:readline'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

test('the preview serves the default MIDI beside the page', async (ctx) => {
  const child = spawn(process.execPath, [fileURLToPath(new URL('./preview-local.mjs', import.meta.url))], {
    env: { ...process.env, CANON_STUDIO_PORT: '0' },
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
  const page = await fetch(address)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /fetch\('\.\/default\.mid'/)
  const url = new URL('default.mid', page.url)
  const result = await fetch(url)
  assert.equal(result.status, 200)
  assert.equal(result.headers.get('content-type'), 'audio/midi')
  assert.equal(result.headers.get('cache-control'), 'no-store')
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), await readFile(new URL('./default.mid', import.meta.url)))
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
  assert.equal((await fetch(new URL('studio-default-midi', address))).status, 404)
})
