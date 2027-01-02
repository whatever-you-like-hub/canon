import { useLayoutEffect, useRef } from 'react'

// aria 동작에서는 React Aria가 input의 required를 빼고 넘길 prop도 없어, DOM에 직접 건다.
export function useNativeRequired<T extends HTMLElement>(required: boolean | undefined) {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    ref.current?.querySelectorAll('input').forEach((input) => {
      input.required = !!required
    })
  })

  return ref
}
