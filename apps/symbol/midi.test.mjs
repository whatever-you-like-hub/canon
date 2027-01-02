import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const script = page.slice(page.indexOf('      function readMidi('), page.indexOf('      async function renderMidi('))
const geometry = page.slice(page.indexOf('      const PRESSURE_MULT'), page.indexOf('      function computeStaticVertices('))
const seam = page.slice(page.indexOf('      function openRibbonSeam('), page.indexOf('      function ribbonEdges('))
const { readMidi, midiCurvePoint, midiContourPoint, computeMidiVertices, openRibbonSeam, MIDI_CURVES, MIDI_CYCLE_SECONDS } = vm.runInNewContext(`
  const TWO_PI = 2 * Math.PI
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
  const smoothstep = (low, high, x) => {
    const t = clamp((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)
  }
  const lerp = (a, b, t) => a + (b - a) * t
  ${geometry}
  ${seam}
  ${script}
  ;({ readMidi, midiCurvePoint, midiContourPoint, computeMidiVertices, openRibbonSeam, MIDI_CURVES, MIDI_CYCLE_SECONDS })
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

test('the packaged default MIDI reaches the tenth stage at the original duration', () => {
  const file = readFileSync(new URL('./default.mid', import.meta.url))
  const midi = readMidi(arrayBuffer(file))
  assert.equal(midi.duration, 198.46875)
  assert.equal(midi.stages.length, 10)
  const last = midi.stages.at(-1)
  assert.equal(last.shape, 9)
  assert.equal(last.start, 192)
  assert.equal(last.end, midi.duration)
})

const distance = (a, b) => Math.hypot(...Array.from(a, (n, i) => n - b[i]))

test('the closed contour keeps the same position and tangent at the join even during a Stage transition', () => {
  const delta = 1e-5
  for (let shape = 1; shape < MIDI_CURVES.length; shape++) {
    const stages = [{ shape: shape - 1, start: 0 }, { shape, start: 12 }]
    for (const time of [11.9999, 12, 12.2, 12.8, 13.6, 14.9, 16.35, 18.5]) {
      const contour = age => midiContourPoint(stages, time, age)
      const head = contour(0), end = contour(MIDI_CYCLE_SECONDS)
      assert.ok(distance(head, end) < 1e-9)
      const right = contour(delta).map((value, i) => (value - head[i]) / delta)
      const left = contour(MIDI_CYCLE_SECONDS - delta).map((value, i) => (end[i] - value) / delta)
      assert.ok(distance(left, right) < .02)
    }
  }
})

test('all voices use the same spatial path at one third of a lap apart', () => {
  for (let shape = 0; shape < MIDI_CURVES.length; shape++) {
    const stages = [{ shape, start: 0 }]
    const time = MIDI_CYCLE_SECONDS * 3
    for (const i of [0, 1, 2]) {
      const delay = MIDI_CYCLE_SECONDS * i / 3
      const point = midiContourPoint(stages, time, delay)
      assert.ok(distance(point, midiCurvePoint(stages, time - delay)) < 1e-9)
      assert.ok(distance(point, MIDI_CURVES[shape](-i * 2 * Math.PI / 3)) < 1e-9)
    }
  }
})

test('the outer opening trims only the ends and keeps pressure-off width constant', () => {
  const midiScene = { time: 13, stages: [{ shape: 0, start: 0 }, { shape: 1, start: 12 }] }
  const baseWidth = 5
  const vertices = computeMidiVertices(900, { midiScene, baseWidth, pressureMode: 'off' })
  for (const scale of [.7, 1]) {
    const projected = vertices.map(p => ({ ...p, x: p.x * 180, y: p.y * 180, w: p.w * scale }))
    const open = openRibbonSeam(projected)
    assert.ok(open.every(point => point.w === baseWidth * scale))
    assert.ok(open.slice(1, -1).every(point => projected.includes(point)))
    const separation = Math.hypot(open[0].x - open.at(-1).x, open[0].y - open.at(-1).y)
    assert.ok(separation - baseWidth * scale > 1)
  }
  const pressure = computeMidiVertices(900, { midiScene, baseWidth, pressureMode: 'clear' })
  assert.ok(pressure.some(point => point.w < baseWidth) && pressure.some(point => point.w > baseWidth))
})
