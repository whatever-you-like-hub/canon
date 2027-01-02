import { useLayoutEffect, useRef } from 'react'

// aria 동작에서는 React Aria가 input의 required를 빼고 넘길 prop도 없어, DOM에 직접 건다.
export function useNativeRequired<T extends HTMLElement>(required: boolean | undefined, ownInput: string) {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    // 설명 안에 사용처가 넣은 input은 건드리지 않는다.
    ref.current?.querySelectorAll<HTMLInputElement>(ownInput).forEach((input) => {
      input.required = !!required
    })
  })

  return ref
}
