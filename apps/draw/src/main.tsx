import '@canon/tokens/css'
import '@canon/react/styles.css'
import './app.css'

import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Radio, RadioGroup } from 'react-aria-components'
import {
  Button, EmptyState, Heading, SegmentedControl, SegmentedControlOption, SelectableCard, SelectableCardGroup, Slider, Text, Toolbar,
} from '@canon/react'
import { Canvas, type Tool } from './Canvas'
import { commit, emptyHistory, redo, seal, undo, type Stroke } from './model'

// 잉크 색은 사용자가 고르는 콘텐츠 값이라 semantic 역할이 없어 primitive 팔레트를 쓴다.
const COLORS = [
  { name: '먹', value: 'var(--semantic-text-default)' },
  { name: '빨강', value: 'var(--color-red-600)' },
  { name: '주황', value: 'var(--color-orange-500)' },
  { name: '초록', value: 'var(--color-green-600)' },
  { name: '파랑', value: 'var(--color-blue-600)' },
  { name: '보라', value: 'var(--color-purple-600)' },
]
const colorName = (value: string) => COLORS.find((color) => color.value === value)?.name ?? value

/** Canon에 색 선택 부품이 없어 이 앱에만 둔다. */
function Swatches({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <RadioGroup className="draw-swatches" aria-label={label} orientation="horizontal" value={value} onChange={onChange}>
      {COLORS.map((color) => (
        <Radio key={color.value} className="draw-swatch" value={color.value} aria-label={color.name}>
          <span style={{ background: color.value }} />
        </Radio>
      ))}
    </RadioGroup>
  )
}

function App() {
  const [history, setHistory] = useState(emptyHistory)
  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState(COLORS[0].value)
  const [width, setWidth] = useState(4)
  const [eraserRadius, setEraserRadius] = useState(12)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const strokes = history.present
  const selected = strokes.find((stroke) => stroke.id === selectedId)

  function changeTool(next: Tool) {
    setTool(next)
    if (next !== 'select') setSelectedId(null)
  }

  function save(next: Stroke[], key?: string) {
    setHistory((current) => commit(current, next, key))
  }

  function changeSelected(change: Partial<Stroke>, key?: string) {
    save(strokes.map((stroke) => (stroke.id === selectedId ? { ...stroke, ...change } : stroke)), key)
  }

  function removeSelected() {
    save(strokes.filter((stroke) => stroke.id !== selectedId))
    setSelectedId(null)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // 한글 입력 상태에서도 단축키가 듣도록 글자 키는 물리 키로 읽는다.
      const key = event.code.startsWith('Key') ? event.code.slice(3).toLowerCase() : event.key.toLowerCase()
      if ((event.metaKey || event.ctrlKey) && key === 'z') {
        event.preventDefault()
        setHistory(event.shiftKey ? redo : undo)
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (key === 'p') changeTool('pen')
      else if (key === 'e') changeTool('eraser')
      else if (key === 'v') changeTool('select')
      else if (key === 'escape') setSelectedId(null)
      else if ((key === 'delete' || key === 'backspace') && selected) {
        // 색 견본이나 슬라이더를 조절하던 중의 Backspace가 획을 지우지 않게 한다.
        // 일부 브라우저는 입력에서 Backspace를 뒤로 가기로 처리해 그림이 사라지므로 기본 동작도 막는다.
        event.preventDefault()
        if (!(event.target as Element).closest('.draw-swatches, input[type="range"]')) removeSelected()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <main className="draw-app">
      <header className="draw-bar">
        <Heading level={1} size={20}>Canon Draw</Heading>
        <SegmentedControl aria-label="도구" size="lg" value={tool} onValueChange={(value) => changeTool(value as Tool)}>
          <SegmentedControlOption value="pen">펜</SegmentedControlOption>
          <SegmentedControlOption value="eraser">지우개</SegmentedControlOption>
          <SegmentedControlOption value="select">선택</SegmentedControlOption>
        </SegmentedControl>
        <Toolbar aria-label="편집">
          <Button disabled={!history.past.length} onPress={() => setHistory(undo)}>실행 취소</Button>
          <Button disabled={!history.future.length} onPress={() => setHistory(redo)}>다시 실행</Button>
        </Toolbar>
      </header>

      <aside className="draw-panel" aria-labelledby="layers-title">
        <Heading level={2} size={20} id="layers-title">레이어</Heading>
        {strokes.length === 0 ? (
          <EmptyState level={3} title="획이 없습니다" description="펜으로 캔버스에 그려 보세요." />
        ) : (
          <SelectableCardGroup
            aria-label="레이어"
            selectionMode="single"
            value={selected ? String(selected.id) : null}
            onValueChange={(value) => {
              setTool('select')
              setSelectedId(Number(value))
            }}
          >
            {strokes.toReversed().map((stroke) => (
              <SelectableCard key={stroke.id} value={String(stroke.id)} description={colorName(stroke.color)}>
                {`획 ${stroke.label}`}
              </SelectableCard>
            ))}
          </SelectableCardGroup>
        )}
      </aside>

      <Canvas
        strokes={strokes}
        tool={tool}
        color={color}
        width={width}
        eraserRadius={eraserRadius}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onCommit={save}
      />

      <aside className="draw-panel" aria-labelledby="properties-title">
        <Heading level={2} size={20} id="properties-title">속성</Heading>
        {selected && (
          <>
            <Text size={14} weight="semibold">{`획 ${selected.label}`}</Text>
            <Swatches label="선택한 획의 색" value={selected.color} onChange={(value) => changeSelected({ color: value })} />
            <div onPointerUp={() => setHistory(seal)} onKeyUp={() => setHistory(seal)}>
              <Slider label="선택한 획의 굵기" minValue={1} maxValue={32} value={selected.width} onValueChange={(value) => changeSelected({ width: value }, `width:${selected.id}`)} />
            </div>
            <Button variant="destructive" onPress={removeSelected}>획 삭제</Button>
          </>
        )}
        {!selected && tool === 'pen' && (
          <>
            <Swatches label="펜 색" value={color} onChange={setColor} />
            <Slider label="펜 굵기" minValue={1} maxValue={32} value={width} onValueChange={setWidth} />
          </>
        )}
        {!selected && tool === 'eraser' && (
          <Slider label="지우개 크기" minValue={4} maxValue={48} value={eraserRadius} onValueChange={setEraserRadius} />
        )}
        {!selected && tool === 'select' && <Text size={14} color="low">캔버스의 획이나 레이어의 선택 버튼을 누르세요.</Text>}
      </aside>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
