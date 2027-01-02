const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { mkdtemp, mkdir, rm, symlink, writeFile } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const path = require('node:path')
const test = require('node:test')

const cli = path.resolve(__dirname, '../packages/cli/dist/index.js')
const importLine = "import { Button } from '@canon/react'\n"

async function checkButtons(t, body, head = importLine) {
  const consumer = await mkdtemp(path.join(tmpdir(), 'canon-buttons-'))
  t.after(() => rm(consumer, { recursive: true, force: true }))
  await mkdir(path.join(consumer, 'node_modules'))
  await mkdir(path.join(consumer, 'src'))
  await symlink(path.dirname(require.resolve('typescript/package.json')), path.join(consumer, 'node_modules/typescript'))
  await writeFile(path.join(consumer, 'package.json'), '{}\n')
  await writeFile(path.join(consumer, 'src/App.tsx'), `${head}export const App = () => (\n${body}\n)\n`)
  return spawnSync(process.execPath, [cli, 'check-buttons', 'src'], { cwd: consumer, encoding: 'utf8' })
}

const primary = '<Button variant="primary">저장</Button>'

for (const [label, body, head] of [
  ['two siblings', `<div>\n${primary}\n${primary}\n</div>`],
  ['a fragment', `<>\n${primary}\n${primary}\n</>`],
  ['a nested fragment', `<div>\n${primary}\n<>${primary}</>\n</div>`],
  ['a named Fragment', `<div>\n${primary}\n<Fragment>${primary}</Fragment>\n</div>`],
  ['a braced literal', `<div>\n<Button variant={'primary'}>A</Button>\n${primary}\n</div>`],
  ['an import alias', '<div>\n<B variant="primary" />\n<B variant="primary" />\n</div>', "import { Button as B } from '@canon/react'\n"],
  ['a namespace import', '<div>\n<C.Button variant="primary" />\n<C.Button variant="primary" />\n</div>', "import * as C from '@canon/react'\n"],
]) {
  test(`check-buttons fails on ${label}`, async (t) => {
    const result = await checkButtons(t, body, head)
    assert.equal(result.status, 1, result.stdout)
    assert.match(result.stdout, /^result: fail\nfiles: 1\nviolations\[1\]\{file,lines\}:\n  src\/App\.tsx,\d+ \d+\n/)
  })
}

// 아래에는 실제로 primary가 둘 보일 수 있는 경우도 있다. 판정 범위 밖이라 통과하는 것을 고정한다.
for (const [label, body, head] of [
  ['one primary with other variants', `<div>\n${primary}\n<Button>취소</Button>\n<Button variant="quiet">더보기</Button>\n</div>`],
  ['separate areas', `<div>\n<section>${primary}</section>\n<section>${primary}</section>\n</div>`],
  ['either side of a condition', `<div>{true ? ${primary} : ${primary}}</div>`],
  ['a conditional button', `<div>\n${primary}\n{true && ${primary}}\n</div>`],
  ['a later spread', `<div>\n${primary}\n<Button variant="primary" {...{}}>A</Button>\n</div>`],
  ['a variable variant', `<div>\n${primary}\n<Button variant={kind}>A</Button>\n</div>`],
  ['another library Button', `<div>\n${primary}\n${primary}\n</div>`, "import { Button } from './ui'\n"],
]) {
  test(`check-buttons passes ${label}`, async (t) => {
    const result = await checkButtons(t, body, head)
    assert.equal(result.stdout, 'result: pass\nfiles: 1\n')
    assert.equal(result.status, 0)
  })
}

test('check-buttons does not pass a file it cannot read', async (t) => {
  const consumer = await mkdtemp(path.join(tmpdir(), 'canon-buttons-'))
  t.after(() => rm(consumer, { recursive: true, force: true }))
  await mkdir(path.join(consumer, 'node_modules'))
  await symlink(path.dirname(require.resolve('typescript/package.json')), path.join(consumer, 'node_modules/typescript'))
  await writeFile(path.join(consumer, 'package.json'), '{}\n')
  await symlink('missing.tsx', path.join(consumer, 'broken.tsx'))
  const result = spawnSync(process.execPath, [cli, 'check-buttons', '.'], { cwd: consumer, encoding: 'utf8' })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /^result: unverified\nfiles: 1\n/)
})

test('check-buttons does not pass a file it cannot parse', async (t) => {
  const result = await checkButtons(t, '<div>')
  assert.equal(result.status, 1)
  assert.match(result.stdout, /^result: unverified/)
})
