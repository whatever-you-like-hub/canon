import { cp } from 'node:fs/promises'
import * as esbuild from 'esbuild'

const options = {
  absWorkingDir: import.meta.dirname,
  entryPoints: ['src/main.tsx'],
  bundle: true,
  format: 'esm',
  jsx: 'automatic',
  outdir: 'dist',
  loader: { '.woff2': 'file' },
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: true,
  logLevel: 'info',
}

await cp(new URL('src/index.html', import.meta.url), new URL('dist/index.html', import.meta.url))

if (process.argv.includes('--serve')) {
  const context = await esbuild.context(options)
  await context.watch()
  // 같은 네트워크의 iPad에서 열 수 있게 모든 주소에서 받는다.
  await context.serve({ servedir: `${import.meta.dirname}/dist`, port: 4300 })
} else {
  await esbuild.build(options)
}
