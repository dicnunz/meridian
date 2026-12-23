import { crownSurface, crownVertex } from './valley/crownLight.js'
import { limbHeight } from './valley/leader.js'
import { twigLight, againstLight, treeRange } from './overstory.js'
import { treeStock } from './crown.js'
import * as T from 'three'
import { mesh, shader } from './render.js'
import { hash, ground } from './land.js'

// One set of stem vertices per form, instanced with a root location, a trunk
// scale and a rotation. The packed skeleton is also what the far atlas sees.
const slots = 224
const test = `
  uniform sampler2D boughs;
uniform bool motionFoliage;
  centroid varying vec2 st;
  varying float fade;
  flat varying float kind;
  vec4 leaves(){
    float tile=floor(kind+.5);
    vec2 cell=vec2(mod(tile,4.),1.-floor(tile*.25));
    vec4 packet=texture2D(boughs,(cell+st)*vec2(.25,.5),casting?.0:fast?(motionFoliage&&!mirroring?-.548:.0):-.49);
    if(packet.a<.232)discard;
    return packet;
  }`
export function closeMaterial() {
  return shader(twigLight + treeRange + limbHeight + crownVertex, test + againstLight + crownSurface, {
    alphaToCoverage: true,
    mask:
      test +
      `
      void main(){
        if(fade>.49)discard;
        if(kind>=.0&&leaves().a<.36)discard;
        gl_FragColor=vec4(1.);
      }`,
  })
}
export function saplings(collisions) {
  const mat = closeMaterial()
  const models = []
  let last = ''
  for (let trunk of treeStock()) {
    const g = new T.InstancedBufferGeometry()
    g.setIndex(trunk.index)
    for (let [key, attr] of Object.entries(trunk.attributes)) g.setAttribute(key, attr)
    for (let name of ['plant', 'adjust'])
      g.setAttribute(
        name,
        new T.InstancedBufferAttribute(new Float32Array(4 * slots), 4).setUsage(T.DynamicDrawUsage),
      )
    g.instanceCount = 0
    let plant = mesh(g, mat, 2)
    plant.layers.enable(1)
    plant.userData.kind = 'sapling'
    plant.userData.fixedShade = true
    plant.userData.always = true
    plant.visible = false
    models.push(plant)
  }
  return (p, chunks, fast) => {
    const high = p.y - ground(p.x, p.z) > 63
    const key = [Math.floor(p.x / 3), Math.floor(p.z / 3), chunks.size, high, fast].join()
    if (key === last) return
    last = key
    collisions.length = 0
    const range = fast ? 37 : 49
    for (let obj of models) {
      obj.geometry.instanceCount = 0
      obj.visible = false
    }
    if (high) return
    for (let tree of chunks.values()) {
      if (!tree) continue
      const data = tree.geometry.userData
      const [x, z] = data.center
      if (Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) > range + 94) continue
      for (let [a, h, b, w, type, bright, flip] of data.trees) {
        const distance = Math.hypot(p.x - a, p.z - b)
        if (distance > range) continue
        if (type % 4 !== 3 && distance < 16) collisions.push([a, h, b, w * 0.017])
        const obj = models[type],
          g = obj.geometry
        const k = g.instanceCount
        if (k >= slots) continue
        const angle = (hash(a * 8, b * 8, 1009) - 0.5) * 0.93
        g.attributes.plant.setXYZW(k, a, h, b, w)
        // Brightness occupies [0.72,1.32). Carry the botanical family
        // in the spare upper bands of the same per-instance float.
        g.attributes.adjust.setXYZW(k, Math.sin(angle), Math.cos(angle), flip, bright + 2 * (type % 4))
        obj.visible = true
        g.instanceCount++
      }
    }
    for (let { geometry: g } of models)
      if (g.instanceCount > 0) {
        for (let attr of [g.attributes.plant, g.attributes.adjust]) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, g.instanceCount * 4)
          attr.needsUpdate = true
        }
      }
  }
}
