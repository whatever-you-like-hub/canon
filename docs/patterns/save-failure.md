---
verified: 2027-01-02
navigation: getting-started
navigationOrder: 4
---
# Save feedback guide

이 가이드는 저장 버튼으로 제출하는 폼에서 저장 결과를 어떻게 알릴지 답한다.
아래 「Rule」은 Canon 소유자가 2027-01-02에 승인한 규칙이다.

## Rule

| 결과 | 알리는 곳 | 입력한 값 | 다시 시도 |
| --- | --- | --- | --- |
| 저장 실패 | 폼 안의 `tone="negative"` [Banner](../components/banner.md) | 그대로 둔다 | 같은 저장 버튼을 다시 누른다 |
| 저장 성공 | [ToastProvider](../components/toast-provider.md)의 Toast | 그대로 둔다 | 해당 없음 |

- Toast는 성공에만 쓴다. 저장 실패는 Toast로 알리지 않는다.
- 실패해도 폼을 초기화하거나 서버 값으로 되돌리지 않는다.
- 별도의 다시 시도 버튼을 만들지 않는다.
- 필드 배치는 [FormLayout](../components/form-layout.md)을 따른다.

## Implementation notes

아래는 규칙을 구현할 때 이 가이드의 예제가 따르는 방법이며 승인된 규칙의 일부는 아니다.

- Banner에 `urgent`를 지정해 `alert`로 알린다.
- 다시 시도하는 동안 Banner를 지우고, 또 실패하면 다시 보여 준다.
- 처리 중에는 저장 버튼에 `pending`과 `pendingLabel`을 지정한다.
- Banner는 저장 버튼 바로 위에 둔다.

## Example

[Settings screen example](./settings-screen.md)이 이 규칙을 실행하는 화면이다.

## Unconfirmed

- [Component selection guide](./README.md)의 「Sources」가 요구하는 근거 중 Figma와 제품 사용 맥락은 확인하지 못했다. 이 규칙의 근거는 소유자 승인이다.
- Canon Figma에서 이 구성을 확인하지 않았다.
- Canon 제품에서 관측한 사용 사례는 없다.
- 필드 하나의 값이 잘못되어 저장에 실패하는 경우는 정하지 않았다. 입력의 오류 표시는 [Field](../components/field.md)와 각 입력 컴포넌트 문서에서 확인한다.
- 저장 버튼 없이 바로 적용하는 설정([Switch](../components/switch.md))의 실패 표시는 정하지 않았다.
- Banner의 위치와 실패 문구는 정하지 않았다.

## Sources

- Canon 소유자 승인 (2027-01-02)
- `@canon/react`의 [Banner](../../packages/react/src/components/banner/Banner.tsx), Toast, [Button](../../packages/react/src/components/button/Button.tsx) 구현
- W3C, [Understanding SC 3.3.1 Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html): 자동으로 찾은 입력 오류는 글로 설명한다 (2027-01-02 확인)
- W3C, [Understanding SC 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html): 상태 메시지는 포커스를 옮기지 않고 보조 기술에 전달되어야 한다 (2027-01-02 확인)
