import { useRef, useState, type PointerEvent } from 'react'
import { acceptsPointer, erase, hitTest, nextId, nextLabel, pressureScale, segmentWidth, type Point, type Stroke } from './model'

export type Tool = 'pen' | 'eraser' | 'select'

type Props = {
  strokes: Stroke[]
  tool: Tool
  color: string
  width: number
  eraserRadius: number
  selectedId: number | null
  onSelect: (id: number | null) => void
  onCommit: (strokes: Stroke[]) => void
}

// base는 끌기를 시작할 때의 획이다. 그 사이 실행 취소 등으로 바뀌면 이 끌기는 버린다.
type Drag = { pointerId: number; pointerType: string; tool: Tool; base: Stroke[]; last: Point; strokes: Stroke[] }

export function Canvas({ strokes, tool, color, width, eraserRadius, selectedId, onSelect, onCommit }: Props) {
  const drag = useRef<Drag | null>(null)
  const penSeen = useRef(false)
  const [draft, setDraft] = useState<Stroke[] | null>(null)
  const [eraserAt, setEraserAt] = useState<Point | null>(null)
  const shown = draft ?? strokes
  const selected = shown.find((stroke) => stroke.id === selectedId)

  function toPoint(event: { clientX: number; clientY: number; pressure: number; pointerType: string }, box: DOMRect): Point {
    return { x: event.clientX - box.left, y: event.clientY - box.top, pressure: pressureScale(event.pointerType, event.pressure) }
  }

  function end() {
    drag.current = null
    setDraft(null)
    setEraserAt(null)
  }

  function down(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === 'pen') penSeen.current = true
    // 손바닥이 먼저 닿은 뒤 펜이 오면 손가락 획을 버리고 펜을 따른다.
    const palm = drag.current?.pointerType === 'touch' && event.pointerType === 'pen'
    if (drag.current && !palm) {
      // 두 번째 손가락은 화면을 옮기려는 동작일 수 있으므로 진행 중인 손가락 획을 버린다.
      if (drag.current.pointerType === 'touch') end()
      return
    }
    if (!acceptsPointer(event, penSeen.current, tool === 'select')) return

    const point = toPoint(event, event.currentTarget.getBoundingClientRect())
    if (tool === 'select') {
      const hit = hitTest(strokes, point, 8)
      // 펜을 쓴 뒤의 손가락은 손바닥일 수 있어, 빈 곳을 눌러도 선택을 풀지 않는다.
      if (hit || !(penSeen.current && event.pointerType === 'touch')) onSelect(hit?.id ?? null)
      return
    }

    event.currentTarget.setPointerCapture(event.pointerId)
    const next = tool === 'pen'
      ? [...strokes, { id: nextId(strokes), label: nextLabel(strokes), color, width, points: [point] }]
      : erase(strokes, point, point, eraserRadius)
    drag.current = { pointerId: event.pointerId, pointerType: event.pointerType, tool, base: strokes, last: point, strokes: next }
    setDraft(next)
    if (tool === 'eraser') setEraserAt(point)
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    if (current.base !== strokes) return end()

    const box = event.currentTarget.getBoundingClientRect()
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? []
    for (const sample of samples.length ? samples : [event.nativeEvent]) {
      const point = toPoint(sample, box)
      if (current.tool === 'pen') {
        const stroke = current.strokes.at(-1)!
        current.strokes = [...current.strokes.slice(0, -1), { ...stroke, points: [...stroke.points, point] }]
      } else {
        current.strokes = erase(current.strokes, current.last, point, eraserRadius)
        setEraserAt(point)
      }
      current.last = point
    }
    setDraft(current.strokes)
  }

  function up(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    // 아무것도 지우지 않았으면 strokes와 같은 배열이라 실행 취소 단계가 늘지 않는다.
    if (current.base === strokes) onCommit(current.strokes)
    end()
  }

  return (
    <svg
      className="draw-canvas"
      data-tool={tool}
      role="img"
      aria-label={`캔버스, 획 ${strokes.length}개`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={(event) => { if (drag.current?.pointerId === event.pointerId) end() }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {shown.map((stroke) => <StrokeShape key={stroke.id} stroke={stroke} />)}
      {selected && <SelectionBox stroke={selected} />}
      {eraserAt && <circle className="draw-eraser" cx={eraserAt.x} cy={eraserAt.y} r={eraserRadius} />}
    </svg>
  )
}

// shortcut: 필압을 선분마다 다른 굵기로 그린다. 획이 많아 느려지면 획 하나를 path 하나로 바꾼다.
function StrokeShape({ stroke }: { stroke: Stroke }) {
  const [first, ...rest] = stroke.points
  return (
    <g style={{ stroke: stroke.color, fill: stroke.color }} strokeLinecap="round" data-stroke={stroke.id}>
      {rest.length === 0 && <circle cx={first.x} cy={first.y} r={segmentWidth(stroke, first) / 2} stroke="none" />}
      {rest.map((point, index) => {
        const from = stroke.points[index]
        return <line key={index} x1={from.x} y1={from.y} x2={point.x} y2={point.y} strokeWidth={segmentWidth(stroke, point)} />
      })}
    </g>
  )
}

function SelectionBox({ stroke }: { stroke: Stroke }) {
  const xs = stroke.points.map((point) => point.x)
  const ys = stroke.points.map((point) => point.y)
  const pad = stroke.width + 4
  const left = Math.min(...xs) - pad
  const top = Math.min(...ys) - pad
  return <rect className="draw-selection" x={left} y={top} width={Math.max(...xs) - left + pad} height={Math.max(...ys) - top + pad} />
}
