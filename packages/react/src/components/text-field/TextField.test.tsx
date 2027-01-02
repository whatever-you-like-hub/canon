import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import { TextField, type TextFieldProps } from '../../index'

afterEach(cleanup)

test('accepts text through a visibly labelled input', async () => {
  const user = userEvent.setup()
  render(<TextField label="Email" type="email" />)

  const input = screen.getByRole('textbox', { name: 'Email' })
  await user.type(input, 'lou@example.com')

  expect((input as HTMLInputElement).value).toBe('lou@example.com')
  expect(input.getAttribute('type')).toBe('email')
})

test('reports controlled edits without replacing product state', async () => {
  const user = userEvent.setup()
  const onValueChange = vi.fn()
  render(<TextField label="Name" value="Lou" onValueChange={onValueChange} />)

  const input = screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement
  await user.type(input, 'ise')

  expect(onValueChange).toHaveBeenCalled()
  expect(input.value).toBe('Lou')
})

test('submits native field attributes and its value', () => {
  render(
    <form data-testid="form">
      <TextField
        label="Email"
        name="email"
        type="email"
        defaultValue="lou@example.com"
        autoComplete="email"
        required
      />
    </form>,
  )

  const form = screen.getByTestId('form') as HTMLFormElement
  const input = screen.getByRole('textbox', { name: 'Email' }) as HTMLInputElement
  expect(input.required).toBe(true)
  expect(input.autocomplete).toBe('email')
  expect(new FormData(form).get('email')).toBe('lou@example.com')
})

test('forwards the explicit focus and native input allowlist', () => {
  const onFocus = vi.fn()
  const onBlur = vi.fn()
  render(
    <TextField
      label="Postal code"
      autoFocus
      onFocus={onFocus}
      onBlur={onBlur}
      inputMode="numeric"
      pattern="[0-9]*"
      minLength={5}
      maxLength={6}
    />,
  )

  const input = screen.getByRole('textbox', { name: 'Postal code' }) as HTMLInputElement
  expect(document.activeElement).toBe(input)
  expect(input.inputMode).toBe('numeric')
  expect(input.pattern).toBe('[0-9]*')
  expect(input.minLength).toBe(5)
  expect(input.maxLength).toBe(6)
  fireEvent.focus(input)
  fireEvent.blur(input)
  expect(onFocus).toHaveBeenCalled()
  expect(onBlur).toHaveBeenCalledOnce()
})

test('distinguishes disabled fields from read-only submitted values', async () => {
  const user = userEvent.setup()
  render(
    <form data-testid="form">
      <TextField label="Disabled" name="disabled" defaultValue="blocked" disabled />
      <TextField label="Read only" name="readonly" defaultValue="kept" readOnly />
    </form>,
  )

  const disabled = screen.getByRole('textbox', { name: 'Disabled' }) as HTMLInputElement
  const readOnly = screen.getByRole('textbox', { name: 'Read only' }) as HTMLInputElement
  await user.type(disabled, 'changed')
  await user.type(readOnly, 'changed')

  const data = new FormData(screen.getByTestId('form') as HTMLFormElement)
  expect(disabled.disabled).toBe(true)
  expect(readOnly.readOnly).toBe(true)
  expect(data.has('disabled')).toBe(false)
  expect(data.get('readonly')).toBe('kept')
})

test('associates description and validation error with the input', () => {
  render(
    <TextField
      label="Password"
      description="Use at least 12 characters."
      errorMessage="Password is too short."
      invalid
    />,
  )

  const input = screen.getByLabelText('Password')
  const describedBy = input.getAttribute('aria-describedby') ?? ''
  expect(describedBy).toContain(screen.getByText('Use at least 12 characters.').id)
  expect(describedBy).toContain(screen.getByText('Password is too short.').id)
})

test('exposes every documented size through the DOM contract', () => {
  for (const size of ['sm', 'md', 'lg', 'xl'] as const) {
    const { unmount } = render(<TextField label={size} size={size} />)
    expect(screen.getByLabelText(size).getAttribute('data-size')).toBe(size)
    unmount()
  }
})

test('rejects inaccessible or unsupported runtime input', () => {
  const ambiguous = { label: 'Name', value: 'Lou', defaultValue: 'Minhee', onValueChange: () => {} } as unknown as TextFieldProps
  const incomplete = { label: 'Name', value: 'Lou' } as unknown as TextFieldProps
  expect(() => render(<TextField label="" />)).toThrow('TextField requires a visible label')
  expect(() => render(<TextField label="Email" invalid />)).toThrow(
    'TextField requires errorMessage when invalid is true',
  )
  expect(() => render(<TextField label="Amount" type={'number' as never} />)).toThrow(
    'TextField does not support type="number"',
  )
  expect(() => render(<TextField {...ambiguous} />)).toThrow(
    'TextField cannot use value and defaultValue together',
  )
  expect(() => render(<TextField {...incomplete} />)).toThrow(
    'Controlled TextField requires onValueChange',
  )
})

// user-event의 Enter는 제약 검증을 건너뛰므로 requestSubmit()으로 브라우저의 제출 흐름을 따른다.
test('resubmits after editing an error set on submit', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()

  function SignUpForm() {
    const [name, setName] = useState('taken')
    const [error, setError] = useState('')
    return (
      <form
        data-testid="form"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
          setError(name === 'taken' ? 'Name is taken' : '')
        }}
      >
        <TextField label="Name" value={name} onValueChange={setName} invalid={!!error} errorMessage={error} />
      </form>
    )
  }

  render(<SignUpForm />)
  const form = screen.getByTestId('form') as HTMLFormElement

  act(() => form.requestSubmit())
  expect(screen.getByText('Name is taken')).toBeTruthy()
  expect(screen.getByRole('textbox').getAttribute('aria-invalid')).toBe('true')

  await user.type(screen.getByRole('textbox'), '2')
  act(() => form.requestSubmit())

  expect(onSubmit).toHaveBeenCalledTimes(2)
  expect(screen.queryByText('Name is taken')).toBeNull()
})

test.each([undefined, false, true])('keeps native required blocking submission when invalid is %s', (invalid) => {
  const onSubmit = vi.fn((event) => event.preventDefault())
  render(
    <form data-testid="form" onSubmit={onSubmit}>
      <TextField label="Name" required invalid={invalid} errorMessage="Name is taken" />
    </form>,
  )

  act(() => (screen.getByTestId('form') as HTMLFormElement).requestSubmit())

  expect((screen.getByRole('textbox') as HTMLInputElement).required).toBe(true)
  expect(onSubmit).not.toHaveBeenCalled()
})

// invalid를 true/false로 바꿔도 검증 방식이 바뀌지 않아야 이전 native 오류가 남지 않는다.
test('does not keep a stale native error after invalid toggles', () => {
  const field = (invalid: boolean, value: string) => (
    <form data-testid="form">
      <TextField label="Name" required value={value} onValueChange={() => {}} invalid={invalid} errorMessage="Name is taken" />
    </form>
  )
  const { rerender } = render(field(false, ''))

  act(() => void (screen.getByTestId('form') as HTMLFormElement).requestSubmit())
  rerender(field(true, ''))
  rerender(field(true, 'ok'))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'okay' } })
  rerender(field(false, 'ok'))

  expect(screen.getByRole('textbox').getAttribute('aria-invalid')).toBeNull()
})
