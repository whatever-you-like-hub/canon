const siteUrl = 'https://whatever-you-like-hub.github.io/canon'

export function getLlmsText(documents) {
  const toLinkLine = ({ title, route }) => `- [${title}](${siteUrl}${route === '/' ? '' : route}/)`
  const startRoutes = ['/docs', '/docs/patterns/settings-screen', '/docs/patterns/save-failure', '/docs/components/dialog']

  return [
    '# Canon',
    '',
    '> 개인과 작은 팀이 쓰는 디자인 시스템입니다. React 컴포넌트와 디자인 토큰을 제공합니다.',
    '',
    '패키지는 아직 npm에 배포하지 않았습니다. `npm install @canon/react`를 실행하지 말고 Getting started의 「Use in your project」를 따릅니다.',
    '',
    '## Start here',
    '',
    ...startRoutes.map((route) => toLinkLine(documents.find((document) => document.route === route))),
    '',
    '## All documents',
    '',
    ...documents.filter((document) => !startRoutes.includes(document.route)).map(toLinkLine),
    '',
  ].join('\n')
}
