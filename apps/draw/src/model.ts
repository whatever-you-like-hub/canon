export type Point = { x: number; y: number; pressure: number }
export type Stroke = { id: number; label: string; points: Point[]; color: string; width: number }
export type History = { past: Stroke[][]; present: Stroke[]; future: Stroke[][]; key?: string }

export const emptyHistory: History = { past: [], present: [], future: [] }

/** 같은 key가 이어지면 실행 취소 한 단계로 합친다. 굵기 슬라이더를 끄는 동안 쓴다. */
export function commit(history: History, next: Stroke[], key?: string): History {
  if (next === history.present) return history
  const merged = key !== undefined && key === history.key
  return { past: merged ? history.past : [...history.past, history.present], present: next, future: [], key }
}

/** 끌기 하나가 끝나면 합치기를 닫아 다음 조절이 새 실행 취소 단계가 되게 한다. */
export const seal = (history: History): History => ({ ...history, key: undefined })

export function undo(history: History): History {
  const previous = history.past.at(-1)
  if (!previous) return history
  return { past: history.past.slice(0, -1), present: previous, future: [history.present, ...history.future] }
}

export function redo(history: History): History {
  const [next, ...future] = history.future
  if (!next) return history
  return { past: [...history.past, history.present], present: next, future }
}

export const nextId = (strokes: Stroke[]) => Math.max(0, ...strokes.map((stroke) => stroke.id)) + 1

function distanceToSegment(point: Point, from: Point, to: Point) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const lengthSquared = dx * dx + dy * dy
  const along = lengthSquared ? Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared)) : 0
  return Math.hypot(point.x - from.x - along * dx, point.y - from.y - along * dy)
}

/** 지워서 나뉜 조각(1-1, 1-2)이 번호를 쓰지 않도록 앞 번호만 센다. */
export const nextLabel = (strokes: Stroke[]) => String(Math.max(0, ...strokes.map((stroke) => parseInt(stroke.label, 10))) + 1)

/** `end`에서 끝나는 선분의 굵기다. 점 하나인 획은 이 값이 지름이다. 그리기, 지우기, 선택이 함께 쓴다. */
export const segmentWidth = (stroke: Stroke, end: Point) => stroke.width * end.pressure

/** 점 사이가 넓으면 지우개가 그 사이를 통과하므로 2px 이하 간격으로 채운다. */
function densify(points: Point[]) {
  return points.flatMap((point, index) => {
    const previous = points[index - 1]
    // 첫 점의 필압은 그려지지 않으므로 첫 선분의 굵기에 맞춘다.
    if (!previous) return [{ ...point, pressure: (points[1] ?? point).pressure }]
    const steps = Math.max(1, Math.ceil(Math.hypot(point.x - previous.x, point.y - previous.y) / 2))
    return Array.from({ length: steps }, (_, step) => {
      const ratio = (step + 1) / steps
      return {
        x: previous.x + (point.x - previous.x) * ratio,
        y: previous.y + (point.y - previous.y) * ratio,
        // 선분은 끝점 필압의 굵기로 그리므로 채운 점도 같은 값을 써야 보이는 모양이 유지된다.
        pressure: point.pressure,
      }
    })
  })
}

/** 지우개가 지나간 선분에 닿은 부분만 없애고 남은 조각을 별도 획으로 나눈다. 닿지 않으면 같은 배열을 돌려준다. */
export function erase(strokes: Stroke[], from: Point, to: Point, radius: number): Stroke[] {
  let id = nextId(strokes)
  let changed = false

  const result = strokes.flatMap((stroke) => {
    const pieces: Point[][] = [[]]
    let hit = false
    const points = densify(stroke.points)
    for (const [index, point] of points.entries()) {
      // 점 주위에는 들어오는 선분과 나가는 선분 중 굵은 쪽이 보인다.
      const drawnWidth = Math.max(segmentWidth(stroke, point), segmentWidth(stroke, points[index + 1] ?? point))
      if (distanceToSegment(point, from, to) <= radius + drawnWidth / 2) {
        hit = true
        pieces.push([])
      } else {
        pieces.at(-1)!.push(point)
      }
    }
    if (!hit) return [stroke]

    changed = true
    const kept = pieces.filter((piece) => piece.length > 0)
    return kept.map((piece, index) => ({
      ...stroke,
      id: index === 0 ? stroke.id : id++,
      label: kept.length > 1 ? `${stroke.label}-${index + 1}` : stroke.label,
      points: piece,
    }))
  })

  return changed ? result : strokes
}

/** 위에 그린 획부터 찾는다. */
export function hitTest(strokes: Stroke[], point: Point, slack: number) {
  return strokes.findLast((stroke) =>
    stroke.points.some((end, index) => {
      const start = stroke.points[index - 1] ?? end
      // 첫 점은 첫 선분의 굵기로 보인다.
      const drawnEnd = index === 0 ? stroke.points[1] ?? end : end
      return distanceToSegment(point, start, end) <= segmentWidth(stroke, drawnEnd) / 2 + slack
    }))
}

/** 펜을 한 번이라도 쓴 뒤의 손가락 입력은 손바닥으로 보고 버린다. 획을 바꾸지 않는 선택은 예외다. */
export function acceptsPointer(pointer: { pointerType: string; button: number }, penSeen: boolean, selecting = false) {
  return pointer.button === 0 && (selecting || !(penSeen && pointer.pointerType === 'touch'))
}

/** 펜만 필압을 굵기에 반영한다. 마우스와 손가락의 pressure는 실제 측정값이 아니다. */
export const pressureScale = (pointerType: string, pressure: number) => (pointerType === 'pen' ? 0.4 + pressure * 1.2 : 1)
