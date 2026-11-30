// Produces an artifact-friendly fragment (no <html>/<head>/<body> wrappers) next to the
// single-file build, for publishing the prototype as a claude.ai artifact.
import { readFileSync, writeFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(here, '../../campus')
const html = readFileSync(path.join(out, 'index.html'), 'utf8')
const head = html.match(/<head>([\s\S]*?)<\/head>/i)?.[1] ?? ''
const body = html.match(/<body>([\s\S]*?)<\/body>/i)?.[1] ?? ''
const title = head.match(/<title>[\s\S]*?<\/title>/i)?.[0] ?? '<title>BPC Campus</title>'
const styles = [...head.matchAll(/<style[\s\S]*?<\/style>/gi)].map((m) => m[0]).join('\n')
const scripts = [...head.matchAll(/<script[\s\S]*?<\/script>/gi)].map((m) => m[0]).join('\n')
const fragment = `${title}\n<meta name="description" content="BPC CAMPUS — تصور أولي تفاعلي لتطبيق كليات بريدة">\n${styles}\n${body}\n${scripts}\n`
writeFileSync(path.join(out, 'artifact.html'), fragment)
const kb = (f) => Math.round(statSync(path.join(out, f)).size / 1024)
console.log(`campus/index.html ${kb('index.html')} KB · campus/artifact.html ${kb('artifact.html')} KB`)
