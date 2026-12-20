import { keels } from './cays/soundings.js'
import * as T from 'three'
import { renderer, U, lens, camera } from './render.js'
import { openVertex, openWater } from './lakeLight.js'
import { suspended } from './suspended.js'
import { fish } from './fish.js'
import { benthos } from './benthos.js'
import { beamOn } from './dive.js'

let current
function construct() {
  const scene = new T.Scene()
  const shadow = new T.WebGLRenderTarget(1344, 1344, {
    depthTexture: new T.DepthTexture(1344, 1344, T.UnsignedIntType),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const offset = new T.Vector3(),
    keyRay = new T.Vector3(),
    aim = new T.Vector3()
  const uniforms = {
    ...U,
    offset: { value: offset },
    keyRay: { value: keyRay },
    aim: { value: aim },
    lamp: { value: 0 },
    shade: { value: null },
    casting: { value: false },
  }
  const casters = []
  function mesh(g, v, f, cast = true) {
    const regular = new T.ShaderMaterial({
      uniforms,
      vertexShader: v,
      fragmentShader: f,
      side: T.DoubleSide,
    })
    const m = new T.Mesh(g, regular)
    m.frustumCulled = false
    scene.add(m)
    if (cast) {
      const depth = new T.ShaderMaterial({
        uniforms,
        vertexShader: v,
        fragmentShader: 'void main(){}',
        side: T.DoubleSide,
        colorWrite: false,
      })
      casters.push({ m, regular, depth })
    }
    return m
  }
  function group(model, v, f, count) {
    const g = new T.InstancedBufferGeometry()
    for (const [key, attribute] of Object.entries(model.attributes)) g.setAttribute(key, attribute)
    g.setIndex(model.getIndex())
    const lists = ['base', 'param', 'motion'].map((key) => {
      let a = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
      g.setAttribute(key, a)
      return a
    })
    const obj = mesh(g, v, f)
    let k = 0
    return {
      add(x, y, z, w, a, b, c, d, e = 0, r = 0, s = 0, t = 0) {
        if (k === count) return
        lists[0].setXYZW(k, x, y, z, w)
        lists[1].setXYZW(k, a, b, c, d)
        lists[2].setXYZW(k, e, r, s, t)
        k++
      },
      send() {
        obj.visible = k > 0
        g.instanceCount = k
        for (let a of lists) {
          a.clearUpdateRanges()
          if (k) {
            a.addUpdateRange(0, k * 4)
            a.needsUpdate = true
          }
        }
        k = 0
      },
    }
  }
  const relief = benthos(mesh, group, offset)
  const shoal = fish(group)
  const hulls = keels(group)
  const particles = suspended(scene, uniforms)
  const back = mesh(new T.PlaneGeometry(2, 2), openVertex, openWater, false)
  back.renderOrder = 5
  return (p, time, fast, balanced) => {
    U.volume.value = 0
    U.fast.value = fast
    lens.uniforms.spray.value.set(time, 0, 0)
    camera.layers.set(0)
    const sun = U.sun.value
    keyRay.set(0.75 * sun.x, Math.sqrt(1 - 0.5625 * (1 - sun.y * sun.y)), 0.75 * sun.z)
    camera.getWorldDirection(aim)
    uniforms.lamp.value = Number(beamOn(p, U.day.value))
    relief(p, fast)
    hulls(p, time, U.storm.value)
    shoal(p, time, fast)
    if (fast) renderer.setRenderTarget(null)
    else {
      particles(null)
      back.visible = false
      uniforms.shade.value = null
      uniforms.casting.value = true
      for (const a of casters) a.m.material = a.depth
      renderer.setRenderTarget(shadow)
      renderer.render(scene, camera)
      for (const a of casters) a.m.material = a.regular
      uniforms.casting.value = false
      uniforms.shade.value = shadow.depthTexture
      back.visible = true
      lens.capture(camera, balanced, false, false)
    }
    particles(p, renderer.domElement.height)
    renderer.render(scene, camera)
    if (!fast) lens.resolve()
  }
}
export function underwater(p, time, fast, balanced) {
  if (!current) current = construct()
  current(p, time, fast, balanced)
}
