// index.html에 packages/tokens의 CSS 변수를 넣는다. `--check`는 다시 쓰지 않고 어긋나면 실패한다.
// 먼저 `pnpm --filter @canon/tokens build`를 실행한다.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const pageUrl = new URL('./index.html', import.meta.url)
const tokensUrl = new URL('../../packages/tokens/dist/css/variables.css', import.meta.url)
const region = /(\/\* canon-tokens:start \*\/\n)[\s\S]*?(\/\* canon-tokens:end \*\/)/

const page = readFileSync(pageUrl, 'utf8')
assert.match(page, region, 'index.html에 canon-tokens 표시가 없다')
const tokens = readFileSync(tokensUrl, 'utf8')
const synced = page.replace(region, (_, start, end) => start + tokens + end)

if (process.argv.includes('--check')) {
  assert.ok(synced === page, '토큰이 어긋났다. node apps/symbol/sync-tokens.mjs를 실행한다')
  const declared = new Set([...page.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]))
  // 두 번째 인자로 기본값을 둔 var()는 선언이 없어도 된다.
  const missing = [...page.matchAll(/var\((--[\w-]+)\)/g)].map((match) => match[1]).filter((name) => !declared.has(name))
  assert.deepEqual([...new Set(missing)], [], '선언되지 않은 CSS 변수가 있다')
} else {
  writeFileSync(pageUrl, synced)
}
