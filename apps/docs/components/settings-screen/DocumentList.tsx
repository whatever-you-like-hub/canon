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
