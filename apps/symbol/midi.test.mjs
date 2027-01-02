import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const script = page.slice(page.indexOf('      function readMidi('), page.indexOf('      async function renderMidi('))
const geometry = page.slice(page.indexOf('      const MIDI_CURVES'), page.indexOf('      function computeVertices('))
const { readMidi, midiCurvePoint } = vm.runInNewContext(`
  const TWO_PI = 2 * Math.PI
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
  const smoothstep = (low, high, x) => {
    const t = clamp((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)
  }
  const lerp = (a, b, t) => a + (b - a) * t
  ${geometry}
  ${script}
  ;({ readMidi, midiCurvePoint })
`)

function chunk(name, bytes) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(bytes.length)
  return Buffer.concat([Buffer.from(name), length, Buffer.from(bytes)])
}

function fixture() {
  return Buffer.concat([
    chunk('MThd', [0, 1, 0, 2, 1, 224]),
    chunk('MTrk', [
      0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20,
      0x8f, 0x00, 0xff, 0x51, 3, 0x0f, 0x42, 0x40,
      0, 0xff, 0x58, 4, 3, 2, 24, 8,
      0x8b, 0x20, 0xff, 0x06, 0,
      0x8b, 0x20, 0xff, 0x2f, 0
    ]),
    chunk('MTrk', [
      0, 0x90, 60, 80,
      0x83, 0x60, 60, 0,
      0x8b, 0x20, 60, 96,
      0x83, 0x60, 60, 0,
      0, 0xff, 0x2f, 0
    ])
  ])
}

const arrayBuffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)

test('MIDI timing honors running status, tempo changes, and the last track ending', () => {
  const midi = readMidi(arrayBuffer(fixture()))
  assert.equal(midi.duration, 8)
  assert.deepEqual(Array.from(midi.notes, note => [note.start, note.end]), [[0, .5], [2, 3]])
  assert.equal(midi.pulseAt(3), 5)
  assert.equal(midi.stages[0].lastBar, 3)
})

test('a truncated MIDI track is rejected', () => {
  assert.throws(() => readMidi(arrayBuffer(fixture().subarray(0, -1))), /Invalid or unsupported MIDI/)
})

test('a Stage boundary keeps the trajectory continuous and the final stable lap closes', () => {
  const stages = [{ shape: 0, start: 0 }, { shape: 9, start: 12 }]
  const point = time => midiCurvePoint(stages, time)
  const distance = (a, b) => Math.hypot(...Array.from(a, (n, i) => n - b[i]))
  assert.ok(distance(point(11.9999), point(12.0001)) < .001)
  assert.ok(distance(point(18.5), point(18.5 - 4.8)) < 1e-9)
})
