// Build a self-contained, in-memory practice match from the actual game UI.
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const destination = process.argv[2]
if (!destination) throw new Error('Provide the output HTML path.')
const output = await build({
  configFile: false, plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write:false, minify:true, target:'es2022',
    lib:{entry:resolve('src/lantern/practice.tsx'),formats:['iife'],name:'Practice'},
  },
})
const files = [output].flat().flatMap(r => r.output)
const code = files.find(x => x.type==='chunk')
const css = files.find(x => x.fileName.endsWith('.css'))
if (!code || !css || code.imports.length || code.dynamicImports.length ||
    Object.keys(code.modules).some(id=>id.endsWith('/src/db.ts')||id.includes('supabase'))) {
  throw new Error('Expected a standalone game without real review data or cloud services.')
}
const license = await readFile('node_modules/react/LICENSE','utf8')
await writeFile(destination, `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lantern Pass · Practice battle</title>
<style>body{margin:0;background:#0a202b} ${css.source}
.lp-app{min-height:0;border-radius:16px}.lp-shell{padding-top:4px}.lp-app .lp-river{height:clamp(200px,55vw,248px)}
</style></head><body><div id="root"></div><script>/* ${license} */
${code.code.replace(/<\/script/gi,'<\\/script')}</script></body></html>`)
