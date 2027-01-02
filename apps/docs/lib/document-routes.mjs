// Pages에 배포된 기존 주소는 각 패턴 문서를 그대로 보여 준다.
export const legacyPatternRoutes = new Map([
  ['/docs/guides', '/docs/patterns'],
  ['/docs/guides/overlays', '/docs/patterns/overlays'],
  ['/docs/guides/save-failure', '/docs/patterns/save-failure'],
  ['/docs/guides/settings-screen', '/docs/patterns/settings-screen'],
])

export function canonicalDocumentRoute(route) {
  return legacyPatternRoutes.get(route) ?? route
}
