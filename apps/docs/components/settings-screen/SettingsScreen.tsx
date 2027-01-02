'use client'

import { type FormEvent, useState } from 'react'
import { Banner, Button, Checkbox, FormLayout, TextField, ToastProvider, useToast } from '@canon/react'

import { DocumentList } from './DocumentList'

type Settings = { name: string; weeklyDigest: boolean }
type Doc = { id: string; name: string }

function SettingsForm({ initialSettings, saveSettings }: {
  initialSettings: Settings
  saveSettings: (settings: Settings) => Promise<void>
}) {
  const showToast = useToast()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // 처리 중에 입력란에서 Enter를 눌러도 두 번 저장하지 않는다.
    if (pending) return

    const data = new FormData(event.currentTarget)
    setPending(true)
    setFailed(false)

    try {
      await saveSettings({ name: String(data.get('name')), weeklyDigest: data.has('weeklyDigest') })
    } catch {
      // 폼을 초기화하지 않으므로 입력한 값이 남는다.
      setFailed(true)
      return
    } finally {
      setPending(false)
    }

    showToast({ children: '설정을 저장했어요.', tone: 'positive', dismissLabel: '저장 알림 닫기' })
  }

  return (
    <form aria-labelledby="settings-title" onSubmit={handleSubmit}>
      <h2 id="settings-title">프로젝트 설정</h2>
      <FormLayout actions={<Button type="submit" variant="primary" pending={pending} pendingLabel="저장하는 중">저장</Button>}>
        <TextField label="프로젝트 이름" name="name" defaultValue={initialSettings.name} required />
        <Checkbox name="weeklyDigest" defaultChecked={initialSettings.weeklyDigest}>주간 요약 메일 받기</Checkbox>
        {failed && <Banner tone="negative" urgent>저장하지 못했습니다. 다시 저장해 주세요.</Banner>}
      </FormLayout>
    </form>
  )
}

export function SettingsScreen({ initialSettings, initialDocuments, saveSettings, deleteDocument }: {
  initialSettings: Settings
  initialDocuments: Doc[]
  saveSettings: (settings: Settings) => Promise<void>
  deleteDocument: (id: string) => Promise<void>
}) {
  return (
    <ToastProvider>
      <SettingsForm initialSettings={initialSettings} saveSettings={saveSettings} />
      <DocumentList initialDocuments={initialDocuments} deleteDocument={deleteDocument} />
    </ToastProvider>
  )
}
