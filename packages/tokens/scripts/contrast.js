// 토큰 테스트와 `canon check-contrast`(CLI 빌드에 포함)가 같은 계산을 쓴다.

export const resolveColor = (variables, name, seen = new Set()) => {
  if (seen.has(name)) throw new Error(`Circular CSS variable reference at ${name}`)
  seen.add(name)
  const value = variables.get(name)
  if (!value) throw new Error(`Missing CSS variable ${name}`)
  const reference = value.match(/^var\(\s*(--[\w-]+)\s*\)$/)?.[1]
  return reference ? resolveColor(variables, reference, seen) : value
}

const channelsOf = (variables, name) => {
  const value = resolveColor(variables, name)
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1]
  if (!hex) throw new Error(`Unsupported color ${name}: ${value}`)
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
  return [0, 2, 4].map((offset) => Number.parseInt(full.slice(offset, offset + 2), 16))
}

const relativeLuminance = (rgb) => {
  const [red, green, blue] = rgb.map((value) => value / 255).map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export const contrastRatio = (variables, foreground, background) => {
  const foregroundLuminance = relativeLuminance(channelsOf(variables, foreground))
  const backgroundLuminance = relativeLuminance(channelsOf(variables, background))
  return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
}

/** 반투명 overlay를 배경 위에 합성한 색을 #rrggbb로 돌려준다. */
export const composite = (variables, background, overlay) => {
  const base = channelsOf(variables, background)
  const rgba = resolveColor(variables, overlay).match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/)
  if (!rgba) throw new Error(`Unsupported overlay ${overlay}`)
  const alpha = Number(rgba[4])
  return '#' + base.map((value, i) =>
    Math.round(Number(rgba[i + 1]) * alpha + value * (1 - alpha)).toString(16).padStart(2, '0'),
  ).join('')
}
