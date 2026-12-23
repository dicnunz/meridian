// Partition one finished page. The script, models, spatial sound and
// maps are taken from that build. Never depend on the working tree's
// current art; a different game requires a fresh offline build.
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const digest = (source, encoding = 'hex') => createHash('sha256').update(source).digest(encoding)
const root = fileURLToPath(new URL('.', import.meta.url))
const capacity = 2097152
function exactWeb(input) {
  const marker = Buffer.from('<script>/*\n# Meridian credits')
  const start = input.indexOf(marker)
  const contentStart = input.indexOf('const files=', start)
  const programStart = input.indexOf(';const WORKSHOP_SOURCE=', contentStart)
  const end = input.lastIndexOf('</script>')
  assert(start > 0 && contentStart > start && programStart > contentStart && end > programStart)
  const source = input.subarray(contentStart + 6, programStart)
  const data = {}
  const divider = Buffer.from(';const ')
  let i = 0
  while (i < source.length) {
    const j = source.indexOf('=', i)
    const k = source.indexOf(divider, j)
    const key = source.toString('utf8', i, j)
    assert(/^[a-zA-Z][a-zA-Z0-9]*$/.test(key) && !(key in data))
    data[key] = JSON.parse(source.toString('utf8', j + 1, k < 0 ? source.length : k))
    i = (k < 0 ? source.length : k) + divider.length
  }
  const sourcePrefix = input.subarray(start + 8, contentStart)
  const script = input.subarray(programStart + 1, end)
  assert(sourcePrefix.toString('utf8', 0, 26).includes('credits'))
  for (const worker of ['WORKSHOP_SOURCE=', 'IGNITION_SOURCE=', 'SQUALL_SOURCE=', 'OUTDOOR_SOURCE='])
    assert(script.includes(worker))
  const names = Object.keys(data)
  const code = Buffer.concat([
    sourcePrefix,
    Buffer.from('window.openWaterworks=({' + names.join(',') + '})=>{\n'),
    script,
    Buffer.from('\n};\n'),
  ])
  const before = input.subarray(0, start)
  const after = input.subarray(end + 9)
  assert(before.includes('id="plate"') && before.includes('meridianArrival') && after.includes('</html>'))
  return { data, before, after, code }
}

export async function writeGame(offline, dir) {
  mkdirSync(dir, { recursive: true })
  assert(readdirSync(dir).length === 0, 'Use an empty staging directory')
  const input = readFileSync(offline)
  const { data, before, after, code } = exactWeb(input)
  const checks = {}
  let bytes = 0
  function send(path, value) {
    assert(path === basename(path))
    writeFileSync(join(dir, path), value, { flag: 'wx' })
    checks[path] = digest(value)
    bytes += value.length
  }
  const packets = []
  let part = Buffer.allocUnsafe(capacity),
    length = 0,
    last,
    objects = 0
  function flush() {
    if (!length) return
    const b = part.subarray(0, length)
    const sha = digest(b)
    const path = 'pack-' + sha.slice(0, 24) + '.bin'
    send(path, b)
    packets.push({ path, sha, n: length })
    last[3] = 1
    part = Buffer.allocUnsafe(capacity)
    last = null
    length = 0
  }
  function pack(v) {
    if (Array.isArray(v)) return v.map(pack)
    if (v && typeof v === 'object')
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]))
    if (typeof v !== 'string') return v
    const prefix = v.startsWith('data:') ? v.slice(0, v.indexOf(',') + 1) : ''
    const src = v.slice(prefix.length)
    const data = Buffer.from(src, 'base64')
    assert(data.length > 0 && src === data.toString('base64'))
    const blocks = []
    let i = 0
    while (i < data.length) {
      const m = Math.min(data.length - i, capacity - length)
      data.copy(part, length, i, i + m)
      last = [packets.length, length, m, 0]
      blocks.push(last)
      i += m
      length += m
      if (length === capacity) flush()
    }
    objects++
    return { pack: [prefix, data.length, blocks] }
  }
  const layout = pack(data)
  flush()
  const program = {
    path: 'engine-' + digest(code).slice(0, 24) + '.js',
    sri: 'sha256-' + digest(code, 'base64'),
    n: code.length,
  }
  send(program.path, code)
  const options = {
    entryPoints: [join(root, 'transfer.js')],
    write: false,
    bundle: true,
    format: 'iife',
    minify: true,
    target: 'es2020',
    define: { WATERWORKS: JSON.stringify({ layout, program, packets }) },
  }
  const browser = await build(options)
  const js = browser.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const html = Buffer.concat([before, Buffer.from('<script>' + js + '</script>'), after])
  send('index.html', html)
  for (let [path, sha] of Object.entries(checks)) assert.equal(digest(readFileSync(join(dir, path))), sha)
  const summary = {
    source: digest(input),
    index: checks['index.html'],
    payload: objects,
    parts: packets.length,
    program: program.path,
    bytes,
    script: program.n,
    encoded: html.length,
    original: input.length,
  }
  console.log(summary)
  return { summary, layout, program, packets, data, checks }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , src, dest, report] = process.argv
  assert(src && dest, 'node tools/valley/web/pack.js dist/index.html <empty-directory> [receipt.json]')
  const { summary, checks } = await writeGame(src, dest)
  if (report) writeFileSync(report, JSON.stringify({ summary, checks }, null, 2) + '\n')
}
