---
verified: 2027-01-02
navigation: getting-started
navigationOrder: 5
---
# Settings screen example

설정을 저장하고 문서를 삭제하는 화면 하나다. 아래 Playground에서 그대로 실행한다.

- 저장 실패와 성공은 [Save feedback guide](./save-failure.md)를 따른다.
- 목록과 삭제 확인은 [Dialog](../components/dialog.md)의 「삭제 확인」 예시를 그대로 쓴다.

## 파일

- `DocumentList.tsx`: [Dialog](../components/dialog.md)의 「삭제 확인」 코드 블록 전체를 붙여 넣는다.
- `SettingsScreen.tsx`: 아래 코드다.

전역 CSS에서 `@canon/tokens/css`와 `@canon/react/styles.css`를 불러온다.

```tsx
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
```

`saveSettings`와 `deleteDocument`는 실패하면 reject한다. 응답이 없을 때도 reject하도록 시간 제한을 둔다.

## Next.js App Router

두 파일의 첫 줄 `'use client'`는 Next.js가 브라우저에서 실행할 코드를 표시한다.
서버 컴포넌트는 함수를 넘길 수 없으므로 `saveSettings`와 `deleteDocument`를 만드는 파일에도 `'use client'`를 넣는다.
아래 첫 번째 코드가 그 파일인 `SettingsDemo.tsx`다.
두 번째 코드인 `page.tsx`는 `SettingsDemo.tsx`를 렌더링한다.
아래 예는 실패 표시를 볼 수 있게 저장이 항상 실패한다.

```tsx
'use client'

import { SettingsScreen } from './SettingsScreen'

export function SettingsDemo() {
  return (
    <SettingsScreen
      initialSettings={{ name: 'Canon', weeklyDigest: false }}
      initialDocuments={[{ id: 'minutes', name: '회의록' }]}
      saveSettings={async () => { throw new Error('save failed') }}
      deleteDocument={async () => {}}
    />
  )
}
```

```tsx
import { SettingsDemo } from './SettingsDemo'

export default function Page() {
  return <SettingsDemo />
}
```

## 키보드로 확인

Playground의 저장은 홀수 번째에 실패한다.

1. 프로젝트 이름을 고치고 Enter를 누른다. 실패 Banner가 나오고 고친 이름이 남는다.
2. 다시 Enter를 누른다. Banner가 사라지고 저장 Toast가 나온다.
3. 삭제 버튼에서 Enter를 누른다. 확인 창이 열리고 포커스가 취소에 있다.
4. Escape를 누른다. 창이 닫히고 포커스가 그 삭제 버튼으로 돌아온다.

## Playground
