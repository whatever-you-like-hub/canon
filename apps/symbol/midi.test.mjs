import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const script = page.slice(page.indexOf('      function readMidi('), page.indexOf('      async function renderMidi('))
const rotations = page.slice(page.indexOf('      function qNorm('), page.indexOf('      // 단위 구면 S²'))
const geometry = page.slice(page.indexOf('      const PRESSURE_MULT'), page.indexOf('      function computeStaticVertices('))
const seam = page.slice(page.indexOf('      function betweenRibbonPoints('), page.indexOf('      function ribbonEdges('))
const solidSvg = page.slice(page.indexOf('      function solidStrokeSvg('), page.indexOf('      function flatMark('))
const motionSvg = page.slice(page.indexOf('      function motionSvg('), page.indexOf('      function faviconBlob('))
const { readMidi, midiCurvePoint, midiContourPoint, computeMidiVertices, openRibbonShape, MIDI_CURVES, MIDI_CYCLE_SECONDS } = vm.runInNewContext(`
  const TWO_PI = 2 * Math.PI
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
  const smoothstep = (low, high, x) => {
    const t = clamp((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)
  }
  const lerp = (a, b, t) => a + (b - a) * t
  ${rotations}
  ${geometry}
  ${seam}
  ${script}
  ;({ readMidi, midiCurvePoint, midiContourPoint, computeMidiVertices, openRibbonShape, MIDI_CURVES, MIDI_CYCLE_SECONDS })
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

test('the control-point loops keep continuous acceleration at their joins', () => {
  const delta = 1e-4
  for (const [shape, count] of [[2, 29], [3, 13], [4, 22], [5, 19], [6, 24], [7, 33], [9, 29]]) {
    const curve = MIDI_CURVES[shape]
    for (let i = 0; i < count; i++) {
      const phase = i * 2 * Math.PI / count
      const acceleration = step => {
        const center = curve(phase + step)
        const outside = curve(phase + 2 * step)
        return curve(phase).map((value, axis) => (value - 2 * center[axis] + outside[axis]) / delta ** 2)
      }
      assert.ok(distance(acceleration(delta), acceleration(-delta)) < .1, `Stage ${shape + 1}, join ${i + 1}`)
    }
  }
})

function sampledCurvature(curve, phase, delta) {
  const before = curve(phase - delta), current = curve(phase), after = curve(phase + delta)
  const ab = distance(before, current), bc = distance(current, after), ac = distance(before, after)
  const dot = (ac ** 2 - ab ** 2 - bc ** 2) / (2 * ab * bc)
  return 2 * Math.sqrt(Math.max(0, 1 - dot ** 2)) / ac
}

test('the two tightest knots retain enough turning radius in space', () => {
  const delta = 2 * Math.PI / 720
  for (const [shape, limit] of [[4, 20], [8, 15]]) {
    for (let i = 0; i < 720; i++) {
      assert.ok(sampledCurvature(MIDI_CURVES[shape], i * delta, delta) < limit, `Stage ${shape + 1}, sample ${i}`)
    }
  }
})

test('stages 3 and 5 retain broad bends in the front projection', () => {
  const delta = 2 * Math.PI / 720
  for (const [shape, limit] of [[2, 10], [4, 8]]) {
    const front = phase => MIDI_CURVES[shape](phase).slice(0, 2)
    for (let i = 0; i < 720; i++) {
      assert.ok(sampledCurvature(front, i * delta, delta) < limit, `Stage ${shape + 1}, sample ${i}`)
    }
  }
})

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

test('spatial ends have distinct positions and tangents while the body follows the timed contour', () => {
  const count = 900
  const coords = point => [point.x, point.y, point.z]
  const direction = (a, b) => coords(b).map((value, axis) => value - coords(a)[axis])
  for (const [shape, time] of [0, 12, 36, 48, 72, 96, 108, 132, 144, 192].entries()) {
    const stages = [{ shape, start: time }]
    const points = computeMidiVertices(count, { midiScene: { stages, time }, baseWidth: 5, pressureMode: 'off' })
    assert.equal(points.length, count + 1)
    if (shape === 0) {
      const approach = direction(points.at(-5), points.at(-1))
      assert.ok(approach[0] > 0 && Math.abs(approach[1] / approach[0]) < .16)
    }
    if ([3, 4, 8].includes(shape)) {
      assert.ok(distance(coords(points[0]), coords(points.at(-1))) > .14)
      const tail = direction(points[0], points[4])
      const head = direction(points.at(-5), points.at(-1))
      const dot = tail.reduce((sum, value, axis) => sum + value * head[axis], 0)
      assert.ok(dot / (Math.hypot(...tail) * Math.hypot(...head)) < .99)
    }
    for (const sample of [120, 300, 600, 780]) {
      const age = MIDI_CYCLE_SECONDS * (1 - sample / count)
      assert.ok(distance(coords(points[sample]), midiContourPoint(stages, time, age)) < 1e-12)
    }
  }
})

test('playback from zero draws only the path already traveled in its first lap', () => {
  const stages = [{ shape: 0, start: 0 }]
  const coords = point => [point.x, point.y, point.z]
  const sample = (time, drawFromStart = true) => computeMidiVertices(900, {
    midiScene: { stages, time, drawFromStart }, baseWidth: 5, pressureMode: 'off'
  })
  assert.equal(sample(0).length, 0)
  assert.equal(sample(0, false).length, 901)
  const origin = midiContourPoint(stages, 0, 0)
  for (const time of [.005, .1, .5, 1.45, 2.9]) {
    const points = sample(time)
    assert.ok(points.length > 1 && points.length < 901)
    assert.ok(distance(coords(points[0]), origin) < 1e-12)
    const projected = points.map(p => ({ ...p, x: p.x * 180, y: p.y * 180 }))
    const ribbon = openRibbonShape(projected, 180)
    assert.ok(ribbon.points.every(point => Number.isFinite(point.w)))
    assert.equal(ribbon.points[0].w, 0)
    assert.equal(ribbon.points.at(-1).w, 0)
  }
  assert.deepEqual(sample(MIDI_CYCLE_SECONDS), sample(MIDI_CYCLE_SECONDS, false))
  assert.deepEqual(sample(48), sample(48, false))
})

test('the last lap leaves the moving head in place and clears the oldest path first', () => {
  const endTime = 198.46875
  const count = 900
  const stages = [{ shape: 9, start: 192 }]
  const sample = (time, ending = endTime) => computeMidiVertices(count, {
    midiScene: { stages, time, endTime: ending }, baseWidth: 5, pressureMode: 'off'
  })
  const point = vertex => [vertex.x, vertex.y, vertex.z]
  const full = sample(endTime - MIDI_CYCLE_SECONDS)
  const half = sample(endTime - MIDI_CYCLE_SECONDS / 2)
  const last = sample(endTime - .03)
  assert.equal(full.length, count + 1)
  assert.deepEqual(full, sample(endTime - MIDI_CYCLE_SECONDS, Infinity))
  assert.ok(Math.abs(half.length - (count / 2 + 1)) <= 1)
  assert.ok(last.length > 1 && last.length < half.length)
  assert.ok(distance(point(half.at(-1)), point(sample(endTime - MIDI_CYCLE_SECONDS / 2, Infinity).at(-1))) < 1e-12)
  assert.ok(last[0].w < half[0].w)
  assert.equal(sample(endTime).length, 0)
  assert.equal(sample(endTime, Infinity).length, count + 1)
})

test('the open ends keep a uniform pressure-off body and a longer tail taper', () => {
  const midiScene = { time: 13, stages: [{ shape: 0, start: 0 }, { shape: 1, start: 12 }] }
  const baseWidth = 5
  const vertices = computeMidiVertices(900, { midiScene, baseWidth, pressureMode: 'off' })
  for (const scale of [.7, 1, 1.4]) {
    const projected = vertices.map(p => ({ ...p, x: p.x * 180, y: p.y * 180, w: p.w * scale }))
    const { points, body, tips: [tail, head] } = openRibbonShape(projected, 180)
    assert.ok(body.every(point => Math.abs(point.w - baseWidth * scale) < 1e-10))
    assert.ok(body.slice(8, -8).every(point => projected.includes(point)))
    assert.equal(tail[0].w, 0)
    assert.equal(head.at(-1).w, 0)
    assert.ok(tail[0].offset > 0 && head.at(-1).offset > 0)
    const length = tip => tip.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point.x - tip[index].x, point.y - tip[index].y), 0)
    assert.ok(length(tail) > 4 * length(head))
    const firstMark = (tip, fraction) => {
      const start = tip[0]
      const threshold = length(tip) * fraction
      return tip.find(point => Math.hypot(point.x - start.x, point.y - start.y) >= threshold)
    }
    assert.ok(firstMark(tail, .2).w < baseWidth * scale * .35)
    assert.ok(firstMark(head.slice().reverse(), .2).w > baseWidth * scale * .6)
    assert.equal(points[0].x, projected[0].x)
    assert.equal(points.at(-1).x, projected.at(-1).x)
  }
  const pressure = computeMidiVertices(900, { midiScene, baseWidth, pressureMode: 'clear' })
  const projected = pressure.map(p => ({ ...p, x: p.x * 180, y: p.y * 180 }))
  const { body, points } = openRibbonShape(projected, 180)
  assert.ok(body.some(point => point.w < baseWidth) && body.some(point => point.w > baseWidth))
  for (const sample of [120, 300, 600, 780]) assert.ok(body.includes(projected[sample]))
  assert.equal(points[0].w, 0)
  assert.equal(points.at(-1).w, 0)
})

test('motion SVG still chases the full contour with pressure off', () => {
  const svg = vm.runInNewContext(`
    const state = { theme: 'dark', pressureMode: 'off', strokeWidthScale: 1 }
    const knotOptions = () => ({ pressureMode: 'off' })
    const vectorGeometry = () => ({
      center: 'M10,10L20,20', tips: 'M8,8L10,11L9,10Z', width: 5, trace: 'M8,8L22,22'
    })
    const foreground = () => '#FFFFFF'
    const vectorBlob = text => text
    const svgRoot = (width, height, body) => '<svg>' + body + '</svg>'
    ${solidSvg}
    ${motionSvg}
    motionSvg()
  `)
  assert.match(svg, /@keyframes chase/)
  assert.match(svg, /<mask[^>]+id="knot"/)
  assert.match(svg, /<g mask="url\(#knot\)">/)
  assert.equal((svg.match(/d="M8,8L22,22"/g) ?? []).length, 3)
})
