import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({ entryPoints: [`${import.meta.dirname}/model.ts`], format: 'esm', write: false })
const model = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`)

const at = (x, y) => ({ x, y, pressure: 1 })
const line = { id: 1, label: '1', color: 'red', width: 2, points: [at(0, 0), at(100, 0)] }

test('erasing the middle splits one stroke into two, even between sparse points', () => {
  const result = model.erase([line], at(50, -10), at(50, 10), 5)
  assert.deepEqual(result.map((stroke) => stroke.id), [1, 2])
  assert.deepEqual(result.map((stroke) => stroke.label), ['1-1', '1-2'])
  assert.equal(model.nextLabel(result), '2')
  assert.ok(result[0].points.at(-1).x < 45 && result[1].points[0].x > 55)
})

test('an eraser that misses keeps the same array, so no undo step is added', () => {
  const strokes = [line]
  assert.equal(model.erase(strokes, at(50, 50), at(60, 50), 5), strokes)
  const history = model.commit(model.emptyHistory, strokes)
  assert.equal(model.commit(history, strokes), history)
})

test('a hard-pressed stroke is erased and hit at its drawn edge', () => {
  const thick = [{ ...line, width: 20, points: line.points.map((point) => ({ ...point, pressure: 1.6 })) }]
  assert.notEqual(model.erase(thick, at(50, 18), at(50, 18), 4), thick)
  assert.equal(model.hitTest(thick, at(50, 18), 4).id, 1)
})

test('a one-point piece the eraser did not touch survives', () => {
  const result = model.erase([line], at(93, 0), at(93, 0), 4)
  assert.deepEqual(result.map((stroke) => stroke.points.length > 1), [true, false])
  assert.equal(result[1].points[0].x, 100)
})

test('erasing the visible edge of a pressure-thickened segment removes it and keeps the drawn width', () => {
  // 선분은 끝점 필압의 굵기(32px)로 그려지므로 y=16까지 보인다.
  const stroke = { ...line, width: 20, points: [{ ...at(0, 0), pressure: 0.4 }, { ...at(100, 0), pressure: 1.6 }] }
  const result = model.erase([stroke], at(10, 18), at(10, 18), 4)
  assert.equal(result.length, 2)
  assert.deepEqual([...new Set(result[1].points.slice(1).map((point) => model.segmentWidth(stroke, point)))], [32])
})

test('the undrawn pressure of the first point does not widen erase or hit', () => {
  // 첫 선분은 둘째 점의 필압(8px)으로 그려진다.
  const strokes = [{ ...line, width: 20, points: [{ ...at(0, 0), pressure: 1.6 }, { ...at(100, 0), pressure: 0.4 }] }]
  assert.equal(model.erase(strokes, at(0, 16), at(0, 16), 4), strokes)
  assert.equal(model.hitTest(strokes, at(0, 16), 4), undefined)
})

test('a sealed commit starts a new undo step', () => {
  let history = model.commit(model.emptyHistory, [line], 'width:1')
  history = model.commit(model.seal(history), [{ ...line, width: 9 }], 'width:1')
  assert.equal(model.undo(history).present[0].width, 2)
})

test('undo, redo and merged commits', () => {
  let history = model.commit(model.emptyHistory, [line])
  history = model.commit(history, [{ ...line, width: 3 }], 'width:1')
  history = model.commit(history, [{ ...line, width: 4 }], 'width:1')
  assert.equal(model.undo(history).present[0].width, 2)
  assert.equal(model.redo(model.undo(history)).present[0].width, 4)
  assert.deepEqual(model.undo(model.undo(history)).present, [])
})

test('hit test finds the top stroke near the line only', () => {
  const strokes = [line, { ...line, id: 2 }]
  assert.equal(model.hitTest(strokes, at(50, 5), 8).id, 2)
  assert.equal(model.hitTest(strokes, at(50, 30), 8), undefined)
})

test('touch is ignored once a pen was used, and only pen pressure changes width', () => {
  assert.equal(model.acceptsPointer({ pointerType: 'touch', button: 0 }, false), true)
  assert.equal(model.acceptsPointer({ pointerType: 'touch', button: 0 }, true), false)
  assert.equal(model.acceptsPointer({ pointerType: 'touch', button: 0 }, true, true), true)
  assert.equal(model.acceptsPointer({ pointerType: 'mouse', button: 2 }, false), false)
  assert.equal(model.pressureScale('mouse', 0.5), 1)
  assert.ok(model.pressureScale('pen', 0.9) > model.pressureScale('pen', 0.1))
})
