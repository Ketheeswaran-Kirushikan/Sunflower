// file:// blocks fetching JavaScript modules. Inline the one compiled entry
// while retaining ordinary relative image and font URLs for the local copy.
import { readFile, writeFile } from 'node:fs/promises'

const root = new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html',root),'utf8')
const entry = html.match(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/)
if (!entry) throw new Error('Could not locate the built application entry')
let js = await readFile(new URL(entry[1],root),'utf8')
// Local file pages cannot fetch audio buffers. Only this edition embeds them.
for (const track of ['./ambience/brook.mp3','./ambience/crickets.mp3','./ambience/steps.mp3','./ambience/turbine.mp3']) {
  if (!js.includes(track)) throw new Error('Missing soundtrack reference ' + track)
  const data = await readFile(new URL(track,root),'base64')
  js = js.replaceAll(track,'data:audio/mpeg;base64,' + data)
}
const local = html.replace(entry[0],()=>`<script type="module">${js}</script>`)
  .replace('rel="stylesheet" crossorigin','rel="stylesheet"')
await writeFile(new URL('Heliotrope.html',root),local)
