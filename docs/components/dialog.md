---
navigation: component
---
# Dialog

## 선택

### 언제 쓰나

- 화면 위에 열어 집중이 필요한 작업을 처리할 때 씁니다.

## Basic usage

```tsx
import { Button, Dialog, DialogClose, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@canon/react'

<DialogTrigger>
  <Button>Open dialog</Button>
  <Dialog>
    <DialogTitle>Delete document?</DialogTitle>
    <DialogDescription>This action cannot be undone.</DialogDescription>
    <DialogFooter><DialogClose>Done</DialogClose></DialogFooter>
  </Dialog>
</DialogTrigger>
```

## 삭제 확인

목록의 각 행에서 삭제를 확인받는 예시입니다.

- `deleteDocument`는 삭제에 실패하면 reject합니다.
- 처리 중에는 창을 닫을 수 없으므로 `deleteDocument`에 시간 제한을 두고, 응답이 없으면 reject합니다.
- 처음 포커스는 가장 덜 파괴적인 동작인 취소에 둡니다.
- 처리 중에는 `closeOnEscape={!pending}`과 취소의 `disabled={pending}`으로 창을 닫지 못하게 합니다. 바깥 클릭은 기본값에서 창을 닫지 않습니다.
- 사용자의 연타는 삭제 버튼의 `pending`이 막으므로 별도 가드를 두지 않습니다. 코드가 한 작업 안에서 누르기를 여러 번 일으키면 `pending`이 반영되기 전이라 막히지 않습니다.
- 삭제에 성공하면 `flushSync`로 행과 창을 먼저 없앤 뒤 포커스를 옮깁니다. 창이 남아 있을 때 옮기면 포커스가 `body`로 빠집니다.
- 포커스는 다음 행, 마지막 행이었다면 이전 행, 남은 행이 없으면 목록 제목으로 갑니다.

```tsx
'use client'

import { useState } from 'react'
import { flushSync } from 'react-dom'
import {
  Banner,
  Button,
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@canon/react'

type Doc = { id: string; name: string }

function DeleteDocumentButton({ doc, deleteDocument, onDeleted }: {
  doc: Doc
  deleteDocument: (id: string) => Promise<void>
  onDeleted: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    setFailed(false)
  }

  async function handleDelete() {
    setPending(true)
    setFailed(false)

    try {
      await deleteDocument(doc.id)
    } catch {
      setFailed(true)
      setPending(false)
      return
    }

    setOpen(false)
    onDeleted(doc.id)
  }

  return (
    <DialogTrigger open={open} onOpenChange={handleOpenChange}>
      <Button id={`delete-${doc.id}`} aria-label={`${doc.name} 삭제`}>삭제</Button>
      <Dialog closeOnEscape={!pending}>
        <DialogTitle>문서를 삭제할까요?</DialogTitle>
        <DialogDescription>{doc.name} 문서는 삭제하면 되돌릴 수 없습니다.</DialogDescription>
        {failed && (
          <DialogBody>
            <Banner tone="negative" urgent>삭제하지 못했습니다. 다시 시도해 주세요.</Banner>
          </DialogBody>
        )}
        <DialogFooter>
          <Button autoFocus disabled={pending} onPress={() => handleOpenChange(false)}>취소</Button>
          <Button variant="destructive" pending={pending} pendingLabel="삭제하는 중" onPress={handleDelete}>삭제</Button>
        </DialogFooter>
      </Dialog>
    </DialogTrigger>
  )
}

export function DocumentList({ initialDocuments, deleteDocument }: {
  initialDocuments: Doc[]
  deleteDocument: (id: string) => Promise<void>
}) {
  const [documents, setDocuments] = useState(initialDocuments)

  function handleDeleted(id: string) {
    const index = documents.findIndex((doc) => doc.id === id)
    const remaining = documents.filter((doc) => doc.id !== id)
    const neighbor = remaining[index] ?? remaining[index - 1]

    // 행과 창을 먼저 화면에서 없앤다. 창이 남아 있을 때 옮긴 포커스는 유지되지 않는다.
    flushSync(() => setDocuments((current) => current.filter((doc) => doc.id !== id)))
    document.getElementById(neighbor ? `delete-${neighbor.id}` : 'document-list-title')?.focus()
  }

  return (
    <section>
      <h2 id="document-list-title" tabIndex={-1}>문서 {documents.length}개</h2>
      <ul>
        {documents.map((doc) => (
          <li key={doc.id}>
            {doc.name} <DeleteDocumentButton doc={doc} deleteDocument={deleteDocument} onDeleted={handleDeleted} />
          </li>
        ))}
      </ul>
    </section>
  )
}
```

## Props

[컴포넌트 목록](./README.md)에서 공개 props를 확인합니다.

- `DialogTrigger`의 두 번째 자식으로 렌더링합니다.
- 직접 자식으로 `DialogTitle`과 `DialogDescription`이 필요합니다.
- `closeOnInteractOutside`로 바깥을 눌렀을 때 닫을지 정합니다.
- Escape로 닫는 동작을 끌 때는 Dialog 안에 명확한 닫기 동작을 둡니다.
- `DialogBody`는 주요 내용을 담고 `DialogFooter`는 닫기와 제품 동작을 담습니다.
- `DialogClose`에 텍스트를 생략하면 아이콘과 함께 `aria-label`을 지정합니다.
