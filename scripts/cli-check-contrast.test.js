const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdtemp, mkdir, rm, symlink, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const test = require('node:test')

const root = path.resolve(__dirname, '..')
const cli = path.join(root, 'packages/cli/dist/index.js')

async function checkContrast(t, css, extraFiles = {}) {
  const consumer = await mkdtemp(path.join(tmpdir(), 'canon-contrast-'))
  t.after(() => rm(consumer, { recursive: true, force: true }))
  await mkdir(path.join(consumer, 'node_modules/@canon'), { recursive: true })
  await symlink(path.join(root, 'packages/tokens'), path.join(consumer, 'node_modules/@canon/tokens'))
  await writeFile(path.join(consumer, 'package.json'), '{}\n')
  for (const [name, content] of Object.entries({ 'brand.css': css, ...extraFiles })) {
    await writeFile(path.join(consumer, name), content)
  }
  return spawnSync(process.execPath, [cli, 'check-contrast', 'brand.css'], { cwd: consumer, encoding: 'utf8' })
}

const purple = `
  --brand-50: #f7f0fc;
  --brand-400: #e5d0f5;
  --brand-600: #7733a5;
  --brand-950: #321745;
  --brand-1000: #210d31;
`

test('a readable brand passes in light and dark', async (t) => {
  const result = await checkContrast(t, `@import '@canon/tokens/css';\n:root {${purple}}\n`)
  assert.equal(result.stdout, 'result: pass\nchecks: 37\n')
  assert.equal(result.status, 0)
})

test('brand shades that break contrast fail with the theme and pair', async (t) => {
  // 밝은 노랑을 light의 채움·링크·테두리에 쓰면 흰 배경에서 읽히지 않는다.
  const result = await checkContrast(t, ':root { --brand-600: #ffe866; --brand-950: #ffe866; --brand-1000: #ffe866; }')
  assert.equal(result.status, 1)
  assert.match(result.stdout, /^result: fail/)
  assert.match(result.stdout, /light,control-accent,--semantic-text-inverse\/--semantic-control-accent,1\.\d\d,4\.5/)
  assert.match(result.stdout, /light,text-link,.*,4\.5/)
  assert.match(result.stdout, /light,border-selected,.*,3$/m)
  // brand-950은 dark의 accent 표면이기도 해서 흰 글자가 읽히지 않는다.
  assert.match(result.stdout, /dark,surface-accent,.*,4\.5/)
  assert.doesNotMatch(result.stdout, /dark,(control-accent|text-link|border-selected),/)
})

test('a dark-only shade is checked against dark surfaces', async (t) => {
  const result = await checkContrast(t, `:root {${purple} --brand-400: #3b1a52; }`)
  assert.equal(result.status, 1)
  assert.match(result.stdout, /dark,text-link,/)
  assert.doesNotMatch(result.stdout, /^\s+light,/m)
})

for (const [label, css, reason, files] of [
  ['an unreadable color format', `:root {${purple} --brand-600: oklch(50% 0.2 300); }`, /Unsupported color/],
  ['a missing reference', `:root {${purple} --brand-600: var(--nowhere); }`, /Missing CSS variable --nowhere/],
  ['a file without brand overrides', ':root { --other: #000000; }', /재정의를 찾지 못했습니다/],
  ['a brand override outside :root', `:root {${purple}} .promo { --brand-600: #ffe866; }`, /--brand-600를 '\.promo'/],
  ['a layered override', `@layer base { :root {${purple}} }`, /재정의를 찾지 못했습니다/],
  ['a semantic override', `:root {${purple} --semantic-text-link: #777777; }`, /--semantic-text-link를/],
  ['an unread relative import', `@import './more.css';\n:root {${purple}}`, /\.\/more\.css는 인자에서/],
  ['an unquoted url import', `@import url(./more.css);\n:root {${purple}}`, /more\.css는 인자에서/],
  ['an import without ./', `@import "more.css";\n:root {${purple}}`, /more\.css는 인자에서/, { 'more.css': '' }],
  ['an escaped variable name', `:root {${purple} --br\\61nd-600: #ffe866; }`, /이스케이프/],
]) {
  test(`${label} is not reported as a pass`, async (t) => {
    const result = await checkContrast(t, css, files)
    assert.equal(result.status, 1)
    assert.doesNotMatch(result.stdout, /result: pass/)
    assert.match(result.stdout, reason)
  })
}
