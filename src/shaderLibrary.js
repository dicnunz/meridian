// Assemble the shared GLSL preamble once, then copy only the functions
// referenced by each surface and their dependencies. Keep all declarations,
// constants, precision directives and conditional guards in their original
// order. Drivers still compile and optimise the assembled source themselves.
const functions =
  /^[ \t]*(?:(?:lowp|mediump|highp)\s+)?(?:void|float|int|uint|bool|[ibu]?vec[234]|mat[234](?:x[234])?)\s+(\w+)\s*\([^;{}#]*\)\s*\{/gm
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g, ' ')
const ids = /[a-zA-Z_]\w*/g
export function shaderLibrary(text) {
  const code = strip(text)
  const family = new Map(),
    pieces = []
  let start = 0,
    def
  while ((def = functions.exec(code))) {
    const name = def[1]
    const open = functions.lastIndex
    let depth = 1,
      i = open
    for (; i < code.length && depth; i++) {
      if (code[i] === '{') depth++
      else if (code[i] === '}') depth--
    }
    // A conditional with two alternative function heads is outside
    // this subset. Leave the complete source available in that case.
    if (depth) {
      functions.lastIndex = 0
      return (body) => text + body
    }
    const block = code.slice(def.index, i)
    if ((block.match(/^\s*#\s*if/gm)?.length || 0) !== (block.match(/^\s*#\s*endif/gm)?.length || 0)) {
      functions.lastIndex = 0
      return (body) => text + body
    }
    pieces.push({ code: code.slice(start, def.index), name: null })
    const part = { code: block, name }
    pieces.push(part)
    if (!family.has(name)) family.set(name, [])
    family.get(name).push(part)
    start = i
    functions.lastIndex = i
  }
  pieces.push({ code: code.slice(start), name: null })
  function include(source, names) {
    let token
    ids.lastIndex = 0
    while ((token = ids.exec(source))) if (family.has(token[0])) names.add(token[0])
  }
  const common = new Set(['main'])
  for (const p of pieces) {
    p.deps = new Set()
    include(p.code, p.name ? p.deps : common)
  }
  const cached = new Map()
  return (body) => {
    const used = new Set(common)
    include(body, used)
    // Set iteration also visits new entries. Overloads are a family.
    for (const id of used) for (const f of family.get(id) || []) for (const d of f.deps) used.add(d)
    let key = ''
    for (const name of family.keys()) key += used.has(name) ? '1' : '0'
    if (!cached.has(key)) {
      let source = ''
      for (const part of pieces) if (!part.name || used.has(part.name)) source += part.code
      cached.set(key, source)
    }
    return cached.get(key) + body
  }
}
