type Variables = Map<string, string>

export function resolveColor(variables: Variables, name: string, seen?: Set<string>): string
export function contrastRatio(variables: Variables, foreground: string, background: string): number
export function composite(variables: Variables, background: string, overlay: string): string
