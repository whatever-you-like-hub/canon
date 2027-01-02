import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { Checkbox, ComboBox, NumberField, RadioGroup, RadioOption, Select, SelectItem, TextArea } from './index'

afterEach(cleanup)

interface FieldState {
  invalid?: boolean
  required?: boolean
  filled?: boolean
}

const error = 'Server error'
const fields: Array<[string, (state: FieldState) => ReactNode]> = [
  ['TextArea', ({ filled, ...state }) => <TextArea label="Field" errorMessage={error} defaultValue={filled ? 'a' : ''} {...state} />],
  ['NumberField', ({ filled, ...state }) => <NumberField label="Field" errorMessage={error} defaultValue={filled ? 1 : null} {...state} />],
  ['Select', ({ filled, ...state }) => (
    <Select label="Field" name="field" errorMessage={error} defaultValue={filled ? 'a' : null} {...state}>
      <SelectItem id="a">A</SelectItem>
    </Select>
  )],
  ['ComboBox', ({ filled, ...state }) => (
    <ComboBox label="Field" name="field" emptyMessage="None" errorMessage={error} defaultValue={filled ? 'a' : null} {...state}>
      <SelectItem id="a">A</SelectItem>
    </ComboBox>
  )],
  ['Checkbox', ({ filled, ...state }) => <Checkbox errorMessage={error} defaultChecked={filled} {...state}>Field</Checkbox>],
  ['RadioGroup', ({ filled, ...state }) => (
    <RadioGroup label="Field" errorMessage={error} defaultValue={filled ? 'a' : undefined} {...state}>
      <RadioOption value="a">A</RadioOption>
      <RadioOption value="b">B</RadioOption>
    </RadioGroup>
  )],
]

// user-event의 Enter는 제약 검증을 건너뛰므로 requestSubmit()으로 브라우저의 제출 흐름을 따른다.
const submit = () => act(() => (screen.getByTestId('form') as HTMLFormElement).requestSubmit())

describe.each(fields)('%s', (_name, field) => {
  test('submits again after an error set on submit', () => {
    const onSubmit = vi.fn()
    function Form() {
      const [invalid, setInvalid] = useState(false)
      return (
        <form data-testid="form" onSubmit={(event) => { event.preventDefault(); onSubmit(); setInvalid(true) }}>
          {field({ invalid, required: true, filled: true })}
        </form>
      )
    }
    render(<Form />)

    submit()
    expect(screen.getByText(error)).toBeTruthy()
    submit()

    expect(onSubmit).toHaveBeenCalledTimes(2)
  })

  test.each([undefined, false, true])('keeps native required blocking submission when invalid is %s', (invalid) => {
    const onSubmit = vi.fn((event) => event.preventDefault())
    const form = (filled: boolean) => (
      <form key={String(filled)} data-testid="form" onSubmit={onSubmit}>{field({ invalid, required: true, filled })}</form>
    )
    const { rerender } = render(form(false))

    submit()
    expect(onSubmit).not.toHaveBeenCalled()

    // 채운 필수 필드는 통과한다. invalid가 undefined나 false일 때뿐 아니라 true여도 같다.
    rerender(form(true))
    submit()
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})

test('Select shows focus on its trigger when an empty required value blocks submission', () => {
  render(
    <form data-testid="form">
      <Select label="Field" required invalid={false}>
        <SelectItem id="a">A</SelectItem>
      </Select>
    </form>,
  )

  fireEvent.pointerDown(document.body, { pointerType: 'mouse' })
  submit()

  const trigger = screen.getByRole('button', { name: /Field/ })
  expect(document.activeElement).toBe(trigger)
  expect(trigger.getAttribute('data-focus-visible')).toBe('true')
})

test('Select still blocks a required value that matches no item', () => {
  const onSubmit = vi.fn((event) => event.preventDefault())
  render(
    <form data-testid="form" onSubmit={onSubmit}>
      <Select label="Field" required invalid={false} value="gone" onValueChange={() => {}}>
        <SelectItem id="a">A</SelectItem>
      </Select>
    </form>,
  )

  submit()

  expect(onSubmit).not.toHaveBeenCalled()
})

test.each([undefined, false])('leaves inputs inside a description alone when invalid is %s', (invalid) => {
  const other = (name: string) => <input data-testid={name} required />
  render(
    <>
      <Checkbox invalid={invalid} description={other('checkbox')}>Field</Checkbox>
      <RadioGroup label="Field" invalid={invalid} description={other('group')}>
        <RadioOption value="a" description={other('option')}>A</RadioOption>
      </RadioGroup>
    </>,
  )

  for (const name of ['checkbox', 'group', 'option']) {
    expect((screen.getByTestId(name) as HTMLInputElement).required).toBe(true)
  }
})
