import { useContext, type ReactElement, type ReactNode } from 'react'
import { CaretDown as CaretDownIcon, Check as CheckIcon } from '@phosphor-icons/react'
import {
  Button,
  FieldError,
  Label,
  ListBox,
  ListBoxItem,
  Popover as AriaPopover,
  Select as AriaSelect,
  type SelectProps as AriaSelectProps,
  SelectValue,
  SelectStateContext,
  setInteractionModality,
  Text,
} from 'react-aria-components'

export type SelectSize = 'sm' | 'md' | 'lg' | 'xl'

interface SelectBaseProps {
  children: ReactElement<SelectItemProps> | ReactElement<SelectItemProps>[]
  label: ReactNode
  description?: ReactNode
  errorMessage?: ReactNode
  placeholder?: string
  size?: SelectSize
  disabled?: boolean
  required?: boolean
  invalid?: boolean
  name?: string
  form?: string
  autoFocus?: AriaSelectProps<object>['autoFocus']
  onFocus?: AriaSelectProps<object>['onFocus']
  onBlur?: AriaSelectProps<object>['onBlur']
}

type SelectControlledProps = {
  value: string | null
  defaultValue?: never
  onValueChange: (value: string | null) => void
}

type SelectUncontrolledProps = {
  value?: never
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
}

export type SelectProps = SelectBaseProps & (SelectControlledProps | SelectUncontrolledProps)

/**
 * <!-- canon:selection source=docs/components/select.md -->
 * ### 언제 쓰나
 * - 정해진 목록에서 하나를 고를 때 씁니다.
 *
 * ### 쓰지 않는 경우
 * - 검색어를 입력해 선택지를 좁힐 때는 {@link ComboBox}를 씁니다.
 * <!-- /canon:selection -->
 *
 * 정해진 목록에서 하나를 고르는 form field다.
 *
 * ### 제약
 * - Canon에는 read-only Select가 없다.
 * - `label`은 보이며 필수다(throw). `placeholder`로 대신하지 않는다.
 * - `invalid`에는 비어 있지 않은 `errorMessage`가 필요하다(throw).
 * - `value`와 `defaultValue`는 함께 쓸 수 없다(throw). controlled `value`에는 `onValueChange`가 필요하다(throw).
 * - `onValueChange`는 선택한 {@link SelectItem}의 `id` 또는 `null`을 전달한다. `name`이 있으면 그 `id`가 form value다.
 * - `size`의 기본값은 `md`다.
 * - `invalid`는 오류를 표시할 뿐 form 제출을 막지 않는다. `required` 같은 native 검증은 제출을 막는다.
 *
 * ### 예시
 * ```tsx
 * <Select label="Fruit" name="fruit" defaultValue="apple">
 *   <SelectItem id="apple">Apple</SelectItem>
 *   <SelectItem id="banana">Banana</SelectItem>
 * </Select>
 * ```
 */
export function Select({
  children,
  label,
  description,
  errorMessage,
  placeholder,
  size = 'md',
  disabled,
  required,
  invalid,
  value,
  defaultValue,
  onValueChange,
  name,
  form,
  autoFocus,
  onFocus,
  onBlur,
}: SelectProps) {
  if (label == null || label === false || (typeof label === 'string' && !label.trim())) {
    throw new Error('Select requires a visible label')
  }
  if (invalid && (errorMessage == null || errorMessage === false || (typeof errorMessage === 'string' && !errorMessage.trim()))) {
    throw new Error('Select requires errorMessage when invalid is true')
  }
  if (value !== undefined && defaultValue !== undefined) {
    throw new Error('Select cannot use value and defaultValue together')
  }
  if (value !== undefined && typeof onValueChange !== 'function') {
    throw new Error('Controlled Select requires onValueChange')
  }

  return (
    <AriaSelect
      className="canon-select"
      data-size={size}
      isDisabled={disabled}
      isRequired={required}
      isInvalid={invalid}
      // native는 invalid를 custom validity로 걸어 다음 제출을 막으므로, 앱이 준 오류는 표시만 한다.
      validationBehavior={invalid === undefined ? 'native' : 'aria'}
      placeholder={placeholder}
      value={value}
      defaultValue={defaultValue}
      onChange={(nextValue) => onValueChange?.(nextValue as string | null)}
      name={name}
      form={form}
      autoFocus={autoFocus}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <Label className="canon-select-label">{label}</Label>
      <Button className="canon-select-trigger" data-size={size}>
        <SelectValue className="canon-select-value" />
        <CaretDownIcon className="canon-select-caret" aria-hidden />
      </Button>
      {description && <Text className="canon-select-description" slot="description">{description}</Text>}
      <FieldError className="canon-select-error">{errorMessage}</FieldError>
      {invalid !== undefined && required && <RequiredSelection form={form} disabled={disabled} />}
      <AriaPopover className="canon-select-popover">
        <ListBox className="canon-select-listbox">{children}</ListBox>
      </AriaPopover>
    </AriaSelect>
  )
}

// aria 동작에서는 React Aria의 숨은 select에서 required가 빠지므로, 선택이 비면 제출을 막는 input을 따로 둔다.
function RequiredSelection({ form, disabled }: { form?: string; disabled?: boolean }) {
  const state = useContext(SelectStateContext)

  return (
    <input
      className="canon-visually-hidden"
      aria-hidden
      tabIndex={-1}
      required
      // 목록에 없는 값은 선택으로 치지 않는다.
      value={state?.selectedItem ? 'selected' : ''}
      onChange={() => {}}
      form={form}
      disabled={disabled}
      onInvalid={(event) => {
        event.preventDefault()
        const input = event.currentTarget
        const firstInvalid = Array.from(input.form?.elements ?? []).find(
          (element) => (element as HTMLInputElement).validity?.valid === false,
        )
        if (firstInvalid === input) {
          // 마우스로 제출해도 React Aria의 다른 필드처럼 focus ring을 보인다.
          setInteractionModality('keyboard')
          input.closest('.canon-select')?.querySelector('button')?.focus()
        }
      }}
    />
  )
}

export interface SelectItemProps {
  id: string
  children: ReactNode
  textValue?: string
  disabled?: boolean
}

/**
 * {@link Select} 안의 선택지 하나다.
 *
 * ### 제약
 * - `id`는 선택 key이며 비어 있지 않은 문자열이어야 한다(throw). form에 저장해도 되는 안정적인 값을 목록 안에서 고유하게 쓴다.
 * - 텍스트가 아닌 `children`에는 검색과 보조 기술용 `textValue`가 필요하다(throw).
 * - 고를 수 없는 선택지에는 `disabled`를 준다.
 */
export function SelectItem({ id, children, textValue, disabled }: SelectItemProps) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new Error('SelectItem requires a non-empty string id')
  }
  const resolvedTextValue = textValue ?? (typeof children === 'string' ? children : undefined)
  if (!resolvedTextValue?.trim()) {
    throw new Error('SelectItem requires text children or a non-empty textValue')
  }

  return (
    <ListBoxItem
      id={id}
      className="canon-select-item"
      isDisabled={disabled}
      textValue={resolvedTextValue}
    >
      {({ isSelected }) => (
        <>
          <span className="canon-select-item-label">{children}</span>
          {isSelected && <CheckIcon className="canon-select-item-check" aria-hidden />}
        </>
      )}
    </ListBoxItem>
  )
}
