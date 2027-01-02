---
verified: 2026-11-15
navigation: getting-started
navigationOrder: 1
---
# Getting started with Canon

Canon은 개인과 작은 팀이 쓰는 디자인 시스템입니다. React 컴포넌트와 디자인 토큰으로 화면의 기본 스타일을 구성합니다.

## Design guidelines

색은 쓰임에 맞는 토큰을 고릅니다. 본문에는 `text/default`, 콘텐츠를 담는 면에는 `surface/default`를 사용합니다. 글자 스타일도 제목과 본문처럼 용도에 맞춰 선택합니다.

## Use in your project

Canon 패키지는 아직 npm에 배포하지 않았습니다. 배포 전에는 `npm install @canon/react`가 실패합니다.
지금은 레포에서 패키지 파일(tarball)을 만들어 설치합니다.
아래 순서는 2027-01-02에 빈 Vite 프로젝트에서 Node.js 24, pnpm 10, npm 11로 확인했습니다.

```sh
git clone https://github.com/whatever-you-like-hub/canon.git
cd canon
pnpm install
pnpm --filter './packages/*' build
(cd packages/tokens && pnpm pack --pack-destination ../../../packs)
(cd packages/react && pnpm pack --pack-destination ../../../packs)
cd ..
npm create vite@latest my-app -- --template react-ts --no-interactive
cd my-app
echo 'legacy-peer-deps=true' > .npmrc
npm install
npm install ../packs/*.tgz
```

`.npmrc`의 `legacy-peer-deps=true`는 npm의 peer 버전 검사를 끕니다.
배포 전의 `@canon/react`는 아직 매기지 않은 `@canon/tokens` 3.0.0을 요구하므로 이 설정이 없으면 설치가 멈춥니다.

`src/canon.d.ts`를 만듭니다. 이 선언이 없으면 `npm run build`의 타입 검사가 토큰 CSS import에서 실패합니다.

```ts
declare module '@canon/tokens/css'
```

`src/main.tsx`를 다음으로 바꿉니다.

```tsx
import '@canon/tokens/css'
import '@canon/react/styles.css'
import { createRoot } from 'react-dom/client'

import App from './App'

createRoot(document.getElementById('root')!).render(<App />)
```

`src/App.tsx`를 다음으로 바꿉니다. 저장은 홀수 번째에 실패해 실패와 재시도를 볼 수 있습니다.

```tsx
import { SettingsScreen } from './SettingsScreen'

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 600))
let saveCount = 0

async function saveSettings() {
  await wait()
  saveCount += 1
  if (saveCount % 2 === 1) throw new Error('save failed')
}

export default function App() {
  return (
    <main>
      <SettingsScreen
        initialSettings={{ name: 'Canon', weeklyDigest: false }}
        initialDocuments={[{ id: 'minutes', name: '회의록' }, { id: 'plan', name: '기획안' }]}
        saveSettings={saveSettings}
        deleteDocument={wait}
      />
    </main>
  )
}
```

[Settings screen example](./guides/settings-screen.md)의 `DocumentList.tsx`와 `SettingsScreen.tsx`를 `src/`에 만들고 `npm run dev`로 실행합니다.

## Using with React

프로젝트의 전역 CSS에서 토큰과 컴포넌트 스타일을 불러옵니다.

```css
@import '@canon/tokens/css';
@import '@canon/react/styles.css';
```

`Button`으로 동작을 실행할 수 있습니다.

```jsx
import { Button } from '@canon/react'

export function SaveButton({ onSave }) {
  return <Button variant="primary" onPress={onSave}>저장</Button>
}
```

## Local verification

Canon을 수정하려면 Node.js와 pnpm이 필요합니다. 레포 루트에서 의존성을 설치한 뒤 빌드합니다.

```sh
pnpm install
pnpm build
pnpm dev
```

개발 서버는 `pnpm dev`로 실행합니다. 문서를 수정하면 `pnpm test:docs`로 링크와 문서 빌드를 확인합니다.
