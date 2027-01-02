import { readFile } from 'node:fs/promises'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'

import { SettingsScreen } from './SettingsScreen'

// shortcut: jsdom에 없는 CSS.escape를 고정 key 용으로 채운다. key가 사용자 입력이 되면 제대로 된 escape로 바꾼다.
globalThis.CSS ??= {} as typeof CSS
globalThis.CSS.escape ??= (value) => value

afterEach(cleanup)

function renderScreen(
  saveSettings = vi.fn(async () => {}),
  deleteDocument = vi.fn(async () => {}),
  documents = [{ id: 'a', name: '회의록' }],
) {
  render(
    <SettingsScreen
      initialSettings={{ name: 'Canon', weeklyDigest: false }}
      initialDocuments={documents}
      saveSettings={saveSettings}
      deleteDocument={deleteDocument}
    />,
  )
  return userEvent.setup()
}

test('keeps the entered values on a save failure and retries with the same button', async () => {
  const saveSettings = vi.fn(async () => {}).mockRejectedValueOnce(new Error('offline'))
  const user = renderScreen(saveSettings)
  const name = screen.getByRole('textbox', { name: '프로젝트 이름' }) as HTMLInputElement

  await user.clear(name)
  await user.type(name, '새 이름')
  await user.click(screen.getByRole('checkbox', { name: '주간 요약 메일 받기' }))
  screen.getByRole('button', { name: '저장' }).focus()
  await user.keyboard('{Enter}')

  expect((await screen.findByText(/저장하지 못했습니다/)).closest('[role="alert"]')).toBeTruthy()
  expect(name.value).toBe('새 이름')
  expect(screen.queryByText('설정을 저장했어요.')).toBeNull()

  await user.keyboard('{Enter}')

  expect(await screen.findByText('설정을 저장했어요.', { selector: '.canon-feedback-content' })).toBeTruthy()
  expect(screen.queryByText(/저장하지 못했습니다/)).toBeNull()
  expect(saveSettings).toHaveBeenLastCalledWith({ name: '새 이름', weeklyDigest: true })
})

test('cancels a delete with Escape and returns focus to the delete button', async () => {
  const deleteDocument = vi.fn(async () => {})
  const user = renderScreen(undefined, deleteDocument)
  const trigger = screen.getByRole('button', { name: '회의록 삭제' })

  trigger.focus()
  await user.keyboard('{Enter}')
  await screen.findByRole('dialog')
  await user.keyboard('{Escape}')

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(trigger))
  expect(deleteDocument).not.toHaveBeenCalled()
})

test('moves focus to the next delete button after a delete', async () => {
  const user = renderScreen(undefined, undefined, [{ id: 'a', name: '회의록' }, { id: 'b', name: '기획안' }])

  screen.getByRole('button', { name: '회의록 삭제' }).focus()
  await user.keyboard('{Enter}')
  await screen.findByRole('dialog')
  await user.click(screen.getByRole('button', { name: '삭제' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: '기획안 삭제' })))
})

test('the published docs show the code that runs here', async () => {
  const read = (file: string) => readFile(new URL(file, import.meta.url), 'utf8')

  expect(await read('../../../../docs/components/dialog.md')).toContain('```tsx\n' + await read('./DocumentList.tsx') + '```')
  expect(await read('../../../../docs/patterns/settings-screen.md')).toContain('```tsx\n' + await read('./SettingsScreen.tsx') + '```')
})
