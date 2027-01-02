import { promises as fs } from 'fs'
import { createRequire } from 'module'
import path from 'path'
import type * as TypeScript from 'typescript'

const SKIPPED = new Set(['node_modules', 'dist', 'build', 'out', 'coverage'])
const LIMIT = 20

async function sourceFiles(target: string): Promise<string[]> {
  if (!(await fs.stat(target)).isDirectory()) return [target]
  const entries = await fs.readdir(target, { withFileTypes: true })
  const found = await Promise.all(entries.map((entry) => {
    const child = path.join(target, entry.name)
    if (entry.isDirectory()) return SKIPPED.has(entry.name) || entry.name.startsWith('.') ? [] : sourceFiles(child)
    return /\.[jt]sx$/.test(entry.name) ? [child] : []
  }))
  return found.flat()
}

// "한 영역"은 같은 JSX 요소나 fragment의 직접 자식이다.
// shortcut: 한 파일의 적힌 구조만 본다. 조건·반복·래퍼·다른 요소 안의 버튼까지 보려면 렌더 결과를 검사해야 한다.
function findViolations(ts: typeof TypeScript, source: TypeScript.SourceFile) {
  const buttonNames = new Set<string>()
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || (statement.moduleSpecifier as TypeScript.StringLiteral).text !== '@canon/react') continue
    const bindings = statement.importClause?.namedBindings
    if (!bindings) continue
    if (ts.isNamespaceImport(bindings)) buttonNames.add(`${bindings.name.text}.Button`)
    else {
      for (const element of bindings.elements) {
        if ((element.propertyName ?? element.name).text === 'Button') buttonNames.add(element.name.text)
      }
    }
  }

  const isPrimaryButton = (node: TypeScript.JsxChild) => {
    const element = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : undefined
    if (!element || !buttonNames.has(element.tagName.getText(source))) return false

    let primary = false
    for (const attribute of element.attributes.properties) {
      // 뒤에 오는 spread는 variant를 바꿀 수 있어 판정하지 않는다.
      if (ts.isJsxSpreadAttribute(attribute)) primary = false
      else if (attribute.name.getText(source) === 'variant') {
        let value: TypeScript.Node | undefined = attribute.initializer
        if (value && ts.isJsxExpression(value)) value = value.expression
        primary = !!value && ts.isStringLiteralLike(value) && value.text === 'primary'
      }
    }
    return primary
  }

  type Area = TypeScript.JsxElement | TypeScript.JsxFragment
  // <>, <Fragment>, <React.Fragment>는 영역이 아니라 자식을 부모에 펼친다.
  const isFragment = (node: TypeScript.Node): node is Area => ts.isJsxFragment(node) ||
    (ts.isJsxElement(node) && /^(React\.)?Fragment$/.test(node.openingElement.tagName.getText(source)))
  const directChildren = (node: Area): TypeScript.JsxChild[] =>
    node.children.flatMap((child) => isFragment(child) ? directChildren(child) : [child])

  const violations: number[][] = []
  const visit = (node: TypeScript.Node) => {
    // 다른 요소 안의 fragment는 부모에서 이미 셌다.
    const isNestedFragment = isFragment(node) && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))
    if ((ts.isJsxElement(node) || ts.isJsxFragment(node)) && !isNestedFragment) {
      const lines = directChildren(node).filter(isPrimaryButton)
        .map((child) => source.getLineAndCharacterOfPosition(child.getStart(source)).line + 1)
      if (lines.length > 1) violations.push(lines)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return violations
}

export async function checkButtons(args: string[]) {
  const full = args.includes('--full')
  const targets = args.filter((arg) => arg !== '--full')
  if (!targets.length) return stop('검사할 폴더나 파일을 지정하세요. 예: canon check-buttons src')

  let ts: typeof TypeScript
  try {
    // CLI의 의존성이 아니라 소비 프로젝트에 설치된 TypeScript를 쓴다.
    ts = createRequire(path.join(process.cwd(), 'package.json'))('typescript')
    if (!ts.createSourceFile) throw new Error()
  } catch {
    return stop('프로젝트에서 TypeScript 5를 찾을 수 없습니다. pnpm add -D typescript@5로 설치하세요.')
  }

  let files: string[]
  try {
    files = (await Promise.all(targets.map((target) => sourceFiles(path.resolve(target))))).flat()
  } catch (error) {
    return stop((error as Error).message)
  }
  if (!files.length) return stop('검사할 .tsx, .jsx 파일이 없습니다.')

  const violations: string[] = []
  const unverified: string[] = []
  for (const file of files) {
    const name = path.relative(process.cwd(), file)
    let content: string
    try {
      content = await fs.readFile(file, 'utf8')
    } catch (error) {
      unverified.push(`${name},${(error as Error).message}`)
      continue
    }
    const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    if ((source as unknown as { parseDiagnostics: unknown[] }).parseDiagnostics.length) {
      unverified.push(`${name},문법 오류로 읽지 못함`)
      continue
    }
    for (const lines of findViolations(ts, source)) violations.push(`${name},${lines.join(' ')}`)
  }

  const passed = !violations.length && !unverified.length
  console.log(`result: ${violations.length ? 'fail' : unverified.length ? 'unverified' : 'pass'}`)
  console.log(`files: ${files.length}`)
  print('violations', 'file,lines', violations, full)
  print('unverified', 'file,reason', unverified, full)
  if (!passed) {
    if (violations.length) console.log('rule: variant="primary" Button은 한 영역에 하나만 둡니다')
    process.exitCode = 1
  }
}

function print(label: string, fields: string, rows: string[], full: boolean) {
  if (!rows.length) return
  const shown = full ? rows : rows.slice(0, LIMIT)
  console.log(`${label}[${rows.length}]{${fields}}:\n  ${shown.join('\n  ')}`)
  if (shown.length < rows.length) console.log(`  ... ${rows.length - shown.length}건 생략. --full로 전체 보기`)
}

function stop(message: string) {
  console.log(`result: unverified\nerror: ${message}`)
  process.exitCode = 1
}
