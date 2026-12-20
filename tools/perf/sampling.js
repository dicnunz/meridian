// Local CPU sampler for the instrumented simulator. DevTools line numbers
// refer to the inline HTML, so translate the start of the bundled script
// before resolving the minified names. No source map ships in the game.
import { SourceMap } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
export async function sampler(page, root, out) {
  if (!process.env.MERIDIAN_SAMPLE) return { start: async () => {}, save: async () => {} }
  const { line, column, map } = JSON.parse(readFileSync(root + '/symbols.json'))
  const symbols = new SourceMap(map)
  const session = await page.context().newCDPSession(page)
  await session.send('Profiler.enable')
  await session.send('Profiler.setSamplingInterval', { interval: 500 })
  async function start() {
    await session.send('Profiler.start')
  }
  async function save(name) {
    const { profile } = await session.send('Profiler.stop')
    const byId = new Map(profile.nodes.map((n) => [n.id, n]))
    for (const n of profile.nodes) {
      for (const id of n.children || []) byId.get(id).parent = n
      const f = n.callFrame
      const l = f.lineNumber - line
      const key =
        l >= 0 && f.url.startsWith('http://127.0.0.1:')
          ? symbols.findEntry(l, f.columnNumber - (l === 0 ? column : 0))
          : null
      const file = key?.originalSource
      n.loc = file
        ? file + ':' + (key.originalLine + 1) + ' ' + (key.name || f.functionName || '<inline>')
        : f.functionName || '<inline>'
      n.file = file || n.loc
    }
    const totals = new Map(),
      modules = new Map()
    function add(data, k, self, delta) {
      if (!data.has(k)) data.set(k, { name: k, self: 0, total: 0 })
      const rec = data.get(k)
      rec.total += delta
      if (self) rec.self += delta
    }
    for (let i = 0; i < profile.samples.length; i++) {
      let current = byId.get(profile.samples[i])
      if (!current) continue
      const delta = profile.timeDeltas[i] / 1000
      const seen = new Set(),
        files = new Set()
      let leaf = true
      while (current) {
        if (!seen.has(current.loc)) add(totals, current.loc, leaf, delta)
        if (!files.has(current.file)) add(modules, current.file, leaf, delta)
        seen.add(current.loc)
        files.add(current.file)
        current = current.parent
        leaf = false
      }
    }
    const list = (src) =>
      [...src.values()]
        .sort((a, b) => b.self - a.self)
        .map((t) => ({ ...t, total: +t.total.toFixed(2), self: +t.self.toFixed(2) }))
    const result = {
      elapsed: (profile.endTime - profile.startTime) / 1000,
      functions: list(totals),
      files: list(modules),
    }
    writeFileSync(out + '/' + name + '-cpu.json', JSON.stringify(result, null, 2))
  }
  return { start, save }
}
