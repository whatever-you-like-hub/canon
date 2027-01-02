'use client'

import { useRef } from 'react'

import { SettingsScreen } from './settings-screen/SettingsScreen'

const wait = () => new Promise((resolve) => setTimeout(resolve, 600))

export function SettingsScreenPlayground() {
  const saveCount = useRef(0)

  async function saveSettings() {
    await wait()
    saveCount.current += 1
    // 실패와 재시도를 모두 볼 수 있게 홀수 번째 저장은 실패한다.
    if (saveCount.current % 2 === 1) throw new Error('playground save failure')
  }

  return (
    <section className="playground" aria-label="Playground">
      <div className="playground-preview">
        <div className="playground-preview-stage playground-settings-stage">
          <SettingsScreen
            initialSettings={{ name: 'Canon', weeklyDigest: false }}
            initialDocuments={[{ id: 'minutes', name: '회의록' }, { id: 'plan', name: '기획안' }]}
            saveSettings={saveSettings}
            deleteDocument={wait}
          />
        </div>
      </div>
    </section>
  )
}
