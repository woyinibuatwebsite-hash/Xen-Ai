// Optional offline export. Serving index.html does not require Node.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildSync } from 'esbuild'
const file = (name) => fileURLToPath(new URL(name, import.meta.url))
const read = (name, enc = 'utf8') => fs.readFileSync(file(name), enc)
const { outputFiles } = buildSync({
  entryPoints: [file('src/main.js')],
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
})
const css = read('style.css').replace(
  /url\(["']?(assets\/[\w.-]+)["']?\)/g,
  (_, p) =>
    'url(data:' + (p.endsWith('woff2') ? 'font/woff2' : 'image/webp') + ';base64,' + read(p, 'base64') + ')'
)
const js = outputFiles[0].text
  .replace(/assets\/(?:arcade|district|fleet)\.webp/g, (p) => 'data:image/webp;base64,' + read(p, 'base64'))
  .replace(/<\/script/gi, '<\\/script')
const licenses = ['three', 'anton', 'manrope'].map((k) => read('licenses/' + k + '.txt')).join('\n')
const page = read('index.html')
  .replace(/<link rel="preload"[^>]+>/g, '')
  .replace(/<base [^>]+>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/<script type="module"[^>]*>[\s\S]*?<\/script>/, () => '<script>' + js + '</script>')
  .replace(
    '</body>',
    () =>
      '<template id="licenses">' +
      licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>'
  )
if (page.includes('src/main.js') || page.includes('url(assets/') || page.includes('href="style.css"'))
  throw Error('Periksa referensi aset yang belum tertanam.')
fs.writeFileSync(file('../Mainkan-Drive.html'), page)
console.log('Mainkan-Drive.html siap')
