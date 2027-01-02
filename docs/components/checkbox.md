---
navigation: component
---
# Checkbox

## 선택

### 언제 쓰나

- 항목을 하나씩 선택하거나 해제할 때 씁니다.

## Basic usage

```tsx
import { Checkbox } from '@canon/react'

<Checkbox name="terms" value="accepted" required>Accept the terms</Checkbox>
```

## Props

[컴포넌트 목록](./README.md)에서 공개 props를 확인합니다.

- `children`은 보이는 label이며 비어 있지 않은 텍스트여야 합니다.
- `invalid`에는 사용자가 해결할 수 있는 `errorMessage`가 필요합니다.
- `checked`와 `defaultChecked`는 함께 쓸 수 없습니다. `readOnly`가 아닌 controlled `checked`에는 `onCheckedChange`가 필요합니다.
- form 안에서 선택되면 `name=value`를 제출합니다. `value`를 생략하면 native 기본값 `on`입니다.
- `indeterminate`는 세 번째 form value가 아닙니다. `onCheckedChange`가 전달한 값으로 하위 항목을 갱신하고 `indeterminate`를 해제합니다.
- `invalid`는 오류를 표시할 뿐 form 제출을 막지 않습니다. 제출하면 안 되는 값은 `onSubmit`에서 다시 확인합니다. `required` 같은 브라우저 검증은 계속 제출을 막습니다.
