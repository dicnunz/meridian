import assert from 'node:assert/strict'
import {
  bindScene,
  visiblePrograms,
  incomingPrograms,
  framePresented,
  shadowPrograms,
  gatherEye,
} from '../../src/firstLight.js'
import { omitEmpty } from '../../src/emptyBatches.js'
import { Mesh, Scene, BufferGeometry, InstancedBufferGeometry, ShaderMaterial, PerspectiveCamera } from 'three'

const scene = new Scene()
const fixture = (mask, visible, fixed, count, caster = true) => {
  const mat = new ShaderMaterial()
  const g = count === null ? new BufferGeometry() : new InstancedBufferGeometry()
  if (count !== null) g.instanceCount = count
  if (caster) mat.caster = new ShaderMaterial()
  const o = new Mesh(g, mat)
  o.layers.mask = mask
  o.visible = visible
  if (fixed) o.userData.fixedShade = fixed
  o.userData.complete = mat
  scene.add(o)
  return mat
}
const a = fixture(7, true, 'local', 1)
const b = fixture(11, true, 'local', null)
fixture(15, false, 'global', 1)
fixture(1, true, false, 0)
const c = fixture(2, true, false, 3, false)
const d = fixture(0, true, 'global', 16)
const compact = visiblePrograms(scene, true)
const full = visiblePrograms(scene, false)
assert.deepEqual([...compact.view.keys()], [a, b])
assert.deepEqual([...full.view.keys()], [a, b])
assert.deepEqual([...compact.sun.keys()], [b.caster, d.caster])
assert.deepEqual([...full.sun.keys()], [a.caster, b.caster, c])

// The eye culler can hide an entire batch for a single projection.
// Keep those casters. A mirror may in turn discover a different facade.
const tree = scene.children[0]
const saved = shadowPrograms(scene, false)
tree.visible = false
const after = visiblePrograms(scene, false, saved)
assert.deepEqual([...after.view.keys()], [b])
assert.deepEqual([...after.sun.keys()], [a.caster, b.caster, c])
tree.visible = true
tree.geometry.instanceCount = 0
assert.deepEqual([...gatherEye(scene, new Map()).keys()], [b])
tree.userData.primeTransient = true
const lit = incomingPrograms(scene)
const camera = new PerspectiveCamera()
omitEmpty(scene, { value: true })
scene.onBeforeRender(null, scene, camera, null)
assert.equal(tree.visible, false)
assert.deepEqual([...visiblePrograms(scene, false, saved, null, lit).view.keys()], [a, b])
assert.deepEqual([...incomingPrograms(scene).keys()], [])
scene.onAfterRender(null, scene, camera)
assert.equal(tree.visible, true)
tree.geometry.instanceCount = 1
const mirror = gatherEye(scene, saved)
assert.equal(mirror.get(a), tree.geometry)
assert.equal(mirror.get(a.caster), tree.geometry)

// Index preparation must not reset the ranges selected by the
// streamers, even when a WebGL restore interrupts the submission.
const stash = new Set()
gatherEye(scene, new Map(), stash)
assert.equal(stash.size, 2)
tree.geometry.setDrawRange(21, 36)
const screen = {}
const renderer = {
  sortObjects: true,
  current: screen,
  getRenderTarget() {
    return this.current
  },
  setRenderTarget(t) {
    this.current = t
  },
  render(group) {
    assert.equal(group.children.length, 2)
    assert.equal(tree.geometry.drawRange.count, 0)
    assert.equal(this.sortObjects, false)
    throw Error('interrupted')
  },
}
assert.throws(() => bindScene(renderer, {}, stash), /interrupted/)
assert.equal(renderer.current, screen)
assert.equal(renderer.sortObjects, true)
assert.deepEqual(tree.geometry.drawRange, { start: 21, count: 36 })
let n = 0
const prev = globalThis.requestAnimationFrame
globalThis.requestAnimationFrame = (fn) => queueMicrotask(() => fn(n++))
try {
  for (const mode of ['normal', 'lost', 'unsupported', 'reset', 'failed']) {
    const token = {}
    let polls = 0,
      freed = 0,
      flushed = 0
    const gl = {
      SYNC_GPU_COMMANDS_COMPLETE: 1,
      TIMEOUT_EXPIRED: 2,
      isContextLost() {
        return mode === 'lost' || (mode === 'reset' && polls > 1)
      },
      fenceSync(command, flags) {
        assert.equal(command, 1)
        assert.equal(flags, 0)
        return mode === 'unsupported' ? null : token
      },
      flush() {
        flushed++
      },
      clientWaitSync(sync, flags, time) {
        assert.equal(sync, token)
        assert.equal(flags, 0)
        assert.equal(time, 0)
        polls++
        return mode === 'failed' ? 3 : polls < 9 ? 2 : 0
      },
      deleteSync(sync) {
        assert.equal(sync, token)
        freed++
      },
    }
    await framePresented({ getContext: () => gl })
    const skipped = mode === 'lost' || mode === 'unsupported'
    assert.equal(polls, skipped ? 0 : mode === 'normal' ? 9 : mode === 'failed' ? 1 : 2)
    assert.equal(flushed, +!skipped)
    assert.equal(freed, +(!skipped && mode !== 'reset'))
  }
} finally {
  if (prev) globalThis.requestAnimationFrame = prev
  else delete globalThis.requestAnimationFrame
}
console.log('First view selection, fence status, unavailable fences and context loss', n)
