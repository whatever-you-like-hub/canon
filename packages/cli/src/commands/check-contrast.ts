import { promises as fs } from 'fs'
import { createRequire } from 'module'
import path from 'path'
import { composite, contrastRatio, resolveColor } from '../../../tokens/scripts/contrast.js'

type Declaration = { name: string; value: string; selectors: string[] }

// shortcut: 선택자 단위로만 읽는 작은 CSS 파서다. cascade를 더 따져야 하면 CSS 파서 의존성을 검토한다.
function declarationsIn(css: string): Declaration[] {
  const found: Declaration[] = []
  const selectors: string[] = []
  let text = ''
  const flush = () => {
    const match = text.trim().match(/^(--[\w-]+)\s*:\s*([\s\S]*)$/)
    if (match) found.push({ name: match[1], value: match[2].trim(), selectors: [...selectors] })
    text = ''
  }

  for (const [part] of css.matchAll(/\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]|[^{};"'/]+|[\s\S]/g)) {
    if (part.startsWith('/*') && part.length > 2) continue
    if (part === '{') {
      selectors.push(text.trim().replace(/\s+/g, ' '))
      text = ''
    } else if (part === '}') {
      flush()
      if (selectors.pop() === undefined) throw new Error('중괄호 짝이 맞지 않습니다')
    } else if (part === ';') {
      flush()
    } else {
      text += part
    }
  }

  if (selectors.length) throw new Error('중괄호 짝이 맞지 않습니다')
  return found
}

const isPlainRoot = ({ selectors }: Declaration) => selectors.length === 1 && selectors[0] === ':root'

// 기준은 packages/tokens/scripts/build.test.js의 대비 테스트와 같다.
function checkTheme(theme: string, variables: Map<string, string>, used: Set<string>) {
  const failed: string[] = []
  const unverified: string[] = []
  let checks = 0

  const check = (role: string, foreground: string, background: string, min: number, overlay?: string) => {
    checks += 1
    const pair = `${foreground}/${background}${overlay ? `+${overlay}` : ''}`
    try {
      for (const name of [foreground, background, overlay]) {
        if (!name) continue
        // 같은 set을 다시 넘기면 순환으로 보므로 이름마다 새 set에 모은다.
        const seen = new Set<string>()
        try {
          resolveColor(variables, name, seen)
        } finally {
          seen.forEach((visited) => used.add(visited))
        }
      }
      const values = new Map(variables)
      let foregroundName = foreground
      let backgroundName = background
      if (overlay) {
        // 채움 위의 overlay이므로, 채움이 어느 쪽 인자든 합성한 색으로 바꾼다.
        const fill = foreground.startsWith('--semantic-control-') ? foreground : background
        values.set('--composited-fill', composite(variables, fill, overlay))
        if (fill === foreground) foregroundName = '--composited-fill'
        else backgroundName = '--composited-fill'
      }
      const ratio = contrastRatio(values, foregroundName, backgroundName)
      if (ratio < min) failed.push(`${theme},${role},${pair},${(Math.floor(ratio * 100) / 100).toFixed(2)},${min}`)
    } catch (error) {
      unverified.push(`${theme},${role},${(error as Error).message}`)
    }
  }

  const surface = (name: string) => `--semantic-surface-${name}`
  const accent = '--semantic-control-accent'
  for (const state of ['default', 'hover', 'pressed']) {
    const overlay = state === 'default' ? undefined : `--semantic-overlay-${state}-inverse`
    check('control-accent', '--semantic-text-inverse', accent, 4.5, overlay)
    for (const canvas of ['default', 'tinted', 'overlay']) check('control-accent', accent, surface(canvas), 3, overlay)
  }
  for (const canvas of theme === 'dark' ? ['default', 'raised', 'overlay', 'tinted'] : ['default']) {
    check('text-link', '--semantic-text-link', surface(canvas), 4.5)
  }
  check('surface-accent', '--semantic-text-default', surface('accent'), 4.5)
  for (const canvas of ['default', 'tinted', 'overlay']) check('border-selected', '--semantic-border-selected', surface(canvas), 3)

  return { checks, failed, unverified }
}

export async function checkContrast(args: string[]) {
  if (!args.length) return stop('CSS 파일을 지정하세요. 예: canon check-contrast src/styles/brand.css')

  const require = createRequire(path.join(process.cwd(), 'package.json'))
  let canon: Declaration[]
  try {
    canon = declarationsIn(await fs.readFile(require.resolve('@canon/tokens/css'), 'utf8'))
  } catch {
    return stop('@canon/tokens의 CSS를 읽을 수 없습니다. pnpm add @canon/tokens@latest로 설치하세요.')
  }

  const app: Declaration[] = []
  const unverified: string[] = []
  const files = args.map((file) => path.resolve(file))
  for (const file of files) {
    try {
      const css = await fs.readFile(file, 'utf8')
      app.push(...declarationsIn(css))
      for (const [, imported] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import\s+(?:url\()?["'](\.[^"']+)["']/g)) {
        if (!files.includes(path.resolve(path.dirname(file), imported))) {
          unverified.push(`-,-,${path.basename(file)}가 가져오는 ${imported}는 읽지 않았습니다. 인자에 함께 지정하세요`)
        }
      }
    } catch (error) {
      return stop(`${path.relative(process.cwd(), file)}: ${(error as Error).message}`)
    }
  }
  if (!app.some((d) => d.name.startsWith('--brand-') && isPlainRoot(d))) {
    unverified.push('-,-,:root의 --brand-* 재정의를 찾지 못했습니다')
  }

  const light = new Map(canon.filter(isPlainRoot).map((d) => [d.name, d.value]))
  const canonNames = new Set(light.keys())
  const dark = new Map([
    ...light,
    ...canon.filter((d) => d.selectors.join() === '[data-theme="dark"]').map((d) => [d.name, d.value] as const),
  ])
  for (const d of app.filter(isPlainRoot)) {
    light.set(d.name, d.value)
    dark.set(d.name, d.value)
  }

  const used = new Set<string>()
  const results = [checkTheme('light', light, used), checkTheme('dark', dark, used)]
  const failed = results.flatMap((r) => r.failed)
  unverified.push(...results.flatMap((r) => r.unverified))

  // 검사에 쓰는 값을 다른 위치에서 바꾸면 cascade 결과를 알 수 없으므로 통과로 보지 않는다.
  const overridden = app.filter((d) => used.has(d.name) && (
    !isPlainRoot(d) || (canonNames.has(d.name) && !d.name.startsWith('--brand-'))
  ))
  for (const d of overridden) {
    unverified.push(`-,-,${d.name}를 '${d.selectors.join(' > ')}'에서 재정의해 적용 결과를 알 수 없습니다`)
  }

  const passed = !failed.length && !unverified.length
  console.log(`result: ${passed ? 'pass' : failed.length ? 'fail' : 'unverified'}`)
  console.log(`checks: ${results[0].checks + results[1].checks}`)
  if (failed.length) console.log(`failed[${failed.length}]{theme,role,pair,ratio,min}:\n  ${failed.join('\n  ')}`)
  if (unverified.length) {
    const unique = [...new Set(unverified)]
    console.log(`unverified[${unique.length}]{theme,role,reason}:\n  ${unique.join('\n  ')}`)
  }
  if (!passed) process.exitCode = 1
}

function stop(message: string) {
  console.log(`result: unverified\nerror: ${message}`)
  process.exitCode = 1
}
