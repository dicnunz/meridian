// A source sheet packed into an array by a worker is never registered
// as a 2D texture in the scene. A same-named sampler will silently read
// unit zero. Also check the lazy material path and duplicate file stems.
import { readdirSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { initialMap } from '../../src/texturePlan.js'
import { sourcePlates } from '../../src/works/scanLayers.js'

export function checkBindings() {
  const declarations = new Map(),
    registrations = new Set()
  const sampler = /uniform\s+(?:(?:high|medium|low)p\s+)?[iu]?sampler(?:2D|3D|Cube|2DArray)\s+([^;\n]+);/g
  for (const file of readdirSync('src', { recursive: true })) {
    if (!file.endsWith('.js')) continue
    const code = readFileSync('src/' + file, 'utf8')
    for (const match of code.matchAll(sampler))
      for (const token of match[1].split(',')) {
        const name = token.trim().split('[')[0]
        if (!declarations.has(name)) declarations.set(name, new Set())
        declarations.get(name).add(file)
      }
    for (const match of code.matchAll(/\buni\(\s*['"]([\w]+)['"]\s*,/g)) registrations.add(match[1])
  }
  const atlas = Object.keys(sourcePlates((k) => k))
  const maps = readdirSync('assets').filter((n) => /\.(?:jpg|png|webp)$/.test(n))
  const owners = new Map()
  const failures = []
  for (const name of maps) {
    const key = name.split('.')[0]
    if (owners.has(key)) failures.push([key, owners.get(key), name])
    owners.set(key, name)
    if (initialMap(name) || !declarations.has(key)) continue
    if (atlas.includes(name) || !registrations.has(key)) failures.push([name, ...declarations.get(key)])
  }
  for (const name of atlas) {
    assert(maps.includes(name), 'material array source missing: ' + name)
    assert(!initialMap(name), 'material array source also decoded at startup: ' + name)
  }
  assert.deepEqual(failures, [], 'one or more shaders alias a different texture')
  assert(initialMap('railworks.webp') && maps.includes('railworks.webp'))
  assert(declarations.get('railworks')?.has('civil/finish.js'))
  return { maps: maps.length, sheets: atlas.length, samplers: declarations.size }
}
