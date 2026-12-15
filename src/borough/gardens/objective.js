import * as T from 'three'
import { corona, viewVertex } from './corona.js'
import { entries, focusRings, dimensions, plate, rad, moonPose } from './plateSurvey.js'
const { abs, max, pow } = Math
export function observatoryLens() {
  const scene = new T.Scene(),
    camera = new T.Camera()
  const uniforms = {}
  for (let name of ['heliograph', 'annulus', 'lunation', 'milkyway']) uniforms[name] = { value: null }
  for (let name of ['body', 'season', 'lens', 'offset']) uniforms[name] = { value: new T.Vector4() }
  uniforms.moonPose = { value: Array.from({ length: 4 }, () => new T.Vector4()) }
  uniforms.dim = { value: new T.Vector2() }
  const shader = new T.ShaderMaterial({
    uniforms,
    name: 'Prime focus',
    vertexShader: viewVertex,
    fragmentShader: corona,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  })
  const lens = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
  lens.frustumCulled = false
  scene.add(lens)
  let renderer, target
  function set(render, U) {
    renderer = render
    for (let name of ['heliograph', 'annulus', 'lunation', 'milkyway']) uniforms[name].value = U[name].value
  }
  function render(s, w, h, box) {
    const data = entries[s.id],
      u = uniforms
    const sensor = (box?.height ?? 1) * h,
      cx = box?.x ?? 0.5,
      cy = box?.y ?? 0.5
    const r = dimensions(s.id, s.angle) * s.zoom * sensor
    const blur = pow(max(0, abs(s.focus - focusRings[s.id]) - 2) / 48, 1.44) * 0.057
    if (s.special && (s.id === 2 || s.id === 4)) {
      for (let i = 0; i < (s.id === 2 ? 1 : 4); i++) u.moonPose.value[i].fromArray(moonPose(s, i))
    }
    u.body.value.set(s.id, data.scale, data.tilt * rad, s.angle * rad)
    u.season.value.set(s.spin, s.phase * rad, s.transit, s.cloud)
    u.lens.value.set(blur, pow(2, s.ev), Number(s.special), sensor)
    u.offset.value.set(cx + (s.x * sensor) / w, 1 - cy - (s.y * sensor) / h, w / r, h / r)
    u.dim.value.set(r, sensor / r)
    renderer.render(scene, camera)
  }
  function live(s, box) {
    renderer.setRenderTarget(null)
    const { width, height } = renderer.domElement
    render(s, width, height, box)
  }
  // A fixed sensor and a fresh render make prints independent of
  // pixel ratio, any adaptive resolution and the shape of the screen.
  function print(s, w = 2304, h = 1536) {
    if (!renderer) return
    const last = renderer.getRenderTarget()
    let data
    try {
      if (!target || target.width !== w || target.height !== h) {
        target?.dispose()
        target = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
      }
      renderer.setRenderTarget(target)
      render(s, w, h)
      data = new Uint8Array(w * h * 4)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, data)
    } finally {
      renderer.setRenderTarget(last)
      if (w > 900) {
        target?.dispose()
        target = null
      }
    }
    const paper = document.createElement('canvas')
    paper.width = w
    paper.height = h
    const g = paper.getContext('2d', { alpha: false })
    const image = g.createImageData(w, h)
    for (let i = 0; i < h; i++)
      image.data.set(data.subarray((h - 1 - i) * w * 4, (h - i) * w * 4), i * w * 4)
    g.putImageData(image, 0, 0)
    return paper
  }
  function miniature(id) {
    const s = plate(id, true)
    s.zoom = id === 5 ? 0.745 : 1.091
    s.phase = 43
    return print(s, 132, 132)
  }
  function dispose() {
    target?.dispose()
    shader.dispose()
    lens.geometry.dispose()
    renderer = null
  }
  return { set, live, print, miniature, dispose, ready: () => !!renderer }
}
