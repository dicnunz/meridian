import * as T from 'three'
import { detailObject } from './macro.js'
import { bound } from './ticket.js'
import { drawAtlas } from './lettering.js'
import { jackets } from './titles.js'
import { fittingMirror } from './mirror.js'
import { macroFragment, macroVertex } from './varnish.js'
const { min, max, hypot, sin, cos, PI } = Math
const clamp = (v, a, b) => min(b, max(a, v))
function depth(size) {
  const target = new T.WebGLRenderTarget(size, size, {
    depthTexture: new T.DepthTexture(size, size),
    depthBuffer: true,
    stencilBuffer: false,
  })
  target.texture.minFilter = target.texture.magFilter = T.NearestFilter
  target.texture.generateMipmaps = false
  return target
}
const overhead = new Set([
  'cake',
  'hamper',
  'checkShirt',
  'shirt',
  'roll',
  'loaf',
  'rye',
  'milkLoaf',
  'baguette',
  'straw',
  'fedora',
  'bowl',
  'cup',
  'blackCup',
  'tart',
  'spool',
  'bundle',
])
export function angleOf(kind) {
  if (bound(kind)) return [0.322, 0.039]
  if (kind === 'contactPrint' || kind === 'newspaper') return [-0.011, 1.426]
  if (overhead.has(kind)) return [0.379, 0.628]
  if (['poster', 'easel', 'landscape', 'film', 'beans', 'textile'].includes(kind)) return [0.138, 0.082]
  if (['mantel', 'alarm'].includes(kind)) return [0.273, 0.139]
  if (['sewingMachine', 'espresso', 'rangefinder', 'reflex', 'tripod'].includes(kind))
    return [-0.468, 0.238]
  return [0.453, 0.214]
}
// A separate, reusable context avoids resetting the game's render
// pipeline, lens exposure, target and camera while the dial is open.
// It produces frames only on manipulation, not on the world clock.
export function carousel(canvas, hands, U) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  renderer.setClearColor(0x000000, 0)
  const eye = new T.PerspectiveCamera(23.2, 1, 2, 9)
  eye.position.set(0, 0, 5.6)
  const size = 1.116
  const lamp = new T.OrthographicCamera(-size, size, size, -size, 0.2, 7)
  const shadow = depth(1024),
    front = depth(320)
  const turntable = new T.Scene()
  const joint = new T.Group()
  turntable.add(joint)
  const printer = new T.CanvasTexture(document.createElement('canvas'))
  printer.anisotropy = min(renderer.capabilities.getMaxAnisotropy(), 4)
  let lastImprint = ''
  const uniforms = {
    proofsA: { value: new T.Vector4() },
    proofsB: { value: new T.Vector4() },
    sheetGrid: { value: 2 },
    printer: { value: printer },
    gardenHands: { value: hands },
    lampSpace: { value: new T.Matrix4() },
    spin: { value: new T.Matrix3() },
    lampDepth: { value: shadow.depthTexture },
    eyeDepth: { value: front.depthTexture },
    sequence: { value: 0 },
    lampDir: { value: new T.Vector3() },
    edgeDir: { value: new T.Vector3() },
    pixels: { value: new T.Vector2() },
    frustum: { value: new T.Vector2() },
    clip: { value: new T.Vector2(eye.near, eye.far) },
    switched: { value: 1 },
    ceramic: { value: new T.Vector4(1, 1, 1, 0) },
  }
  const material = new T.ShaderMaterial({
    defines: { MACRO_PRESS: 1 },
    uniforms,
    vertexShader: macroVertex,
    fragmentShader: macroFragment,
    side: T.DoubleSide,
  })
  const silent = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  let mirror,
    current,
    subject,
    aspect = 1,
    base = 1
  const view = { yaw: 0, pitch: 0, zoom: 1, light: 0 }
  function relight(az) {
    view.light = az
    const a = az - 0.76,
      b = az + 2.23
    uniforms.lampDir.value.set(sin(a), 0.997, cos(a)).normalize()
    uniforms.edgeDir.value.set(sin(b), 0.54, cos(b)).normalize()
    lamp.position.copy(uniforms.lampDir.value).multiplyScalar(3.47)
    lamp.lookAt(0, 0, 0)
    lamp.updateMatrixWorld(true)
    uniforms.lampSpace.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
  }
  function release() {
    if (!subject) return
    joint.remove(subject)
    subject.geometry.dispose()
    subject = null
  }
  function normal() {
    const [yaw, pitch] = current.outfit ? [-0.307, 0.019] : angleOf(current.kind)
    Object.assign(view, { yaw, pitch, zoom: current.outfit ? (current.hat ? 2.306 : 1.625) : 1 })
    relight(0)
  }
  function imprint(variant) {
    const data = subject.geometry.getAttribute('tint').array
    const plates = new Set()
    for (let i = 0; i < data.length; i += 16) {
      if (data[i + 3] !== 122) continue
      const ink = data[i] + (Math.floor(variant) % max(1, data[i + 1]))
      plates.add(data[i + 2] === 14 ? 64 + (ink >> 1) : ink)
    }
    const proofs = [...plates]
    const signature = proofs.join(',')
    if (!proofs.length || signature === lastImprint) return
    const grid = proofs.length > 4 ? 3 : proofs.length > 1 ? 2 : 1
    const sheet = drawAtlas({ jackets, scale: grid === 3 ? 2 : 4, grid, proofs })
    if (printer.image.width !== sheet.width) printer.dispose()
    printer.image = sheet
    printer.needsUpdate = true
    lastImprint = signature
    while (proofs.length < 8) proofs.push(-1)
    uniforms.proofsA.value.fromArray(proofs, 0)
    uniforms.proofsB.value.fromArray(proofs, 4)
    uniforms.sheetGrid.value = grid
  }
  function present(article) {
    release()
    if (article.outfit) {
      const changing = current?.outfit && article.retain
      mirror ??= fittingMirror(U, uniforms)
      subject = mirror.mount(article.outfit)
      joint.scale.setScalar(1)
      base = 1.046
      joint.add(subject)
      current = article
      if (!changing) normal()
      return
    }
    const item = detailObject(article)
    subject = new T.Mesh(item.geometry, material)
    subject.position.y = -item.height * 0.5
    base = 1.002
    joint.scale.setScalar(1 / item.radius)
    joint.add(subject)
    current = article
    imprint(article.variant)
    uniforms.sequence.value = article.variant
    uniforms.switched.value = article.on === false ? 0 : 1
    const colour = article.tint
    uniforms.ceramic.value.set(colour?.[0] ?? 1, colour?.[1] ?? 1, colour?.[2] ?? 1, colour ? 1 : 0)
    normal()
  }
  function resize(w = canvas.clientWidth, h = canvas.clientHeight, dpr = globalThis.devicePixelRatio || 1) {
    const scale = min(2.117, max(1.191, dpr), sqrtLimit(w, h, 1210000))
    w = max(2, Math.round(w * scale))
    h = max(2, Math.round(h * scale))
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false)
    uniforms.pixels.value.set(w, h)
    aspect = eye.aspect = w / h
    const k = min(1, 766 / max(w, h))
    front.setSize(max(2, Math.floor(w * k)), max(2, Math.floor(h * k)))
  }
  function show(life = 1.25) {
    if (!subject || renderer.getContext().isContextLost()) return
    const dressing = current.outfit
    if (dressing) mirror.pose(life)
    eye.position.y = dressing ? max(0, 0.957 * (1 - 1 / view.zoom)) * cos(view.pitch) : 0
    eye.zoom = view.zoom * min(1, aspect) * base * (1 + clamp((aspect - 1) * 0.46, 0, 0.082))
    eye.updateProjectionMatrix()
    uniforms.frustum.value.set(1 / eye.projectionMatrix.elements[0], 1 / eye.projectionMatrix.elements[5])
    joint.rotation.set(view.pitch, view.yaw, 0, 'XYZ')
    joint.updateMatrixWorld(true)
    uniforms.spin.value.setFromMatrix4(joint.matrixWorld).multiplyScalar(1 / joint.scale.x)
    turntable.overrideMaterial = dressing ? mirror.silhouette : silent
    renderer.setRenderTarget(shadow)
    renderer.render(turntable, lamp)
    renderer.setRenderTarget(front)
    renderer.render(turntable, eye)
    turntable.overrideMaterial = null
    renderer.setRenderTarget(null)
    renderer.render(turntable, eye)
  }
  function sqrtLimit(w, h, m) {
    return Math.sqrt(m / max(1, w * h))
  }
  function set(v) {
    if (v.yaw != null) view.yaw = v.yaw % (2 * PI)
    if (v.pitch != null) view.pitch = v.pitch % (2 * PI)
    if (v.zoom != null) view.zoom = clamp(v.zoom, 0.771, 3.07)
    if (v.light != null) relight(v.light % (2 * PI))
    if (v.on != null) uniforms.switched.value = v.on ? 1 : 0
    if ('tint' in v) {
      const c = v.tint
      uniforms.ceramic.value.set(c?.[0] ?? 1, c?.[1] ?? 1, c?.[2] ?? 1, c ? 1 : 0)
    }
    if (v.variant != null && uniforms.sequence.value !== v.variant) {
      imprint(v.variant)
      uniforms.sequence.value = v.variant
    }
  }
  return {
    present,
    show,
    resize,
    release,
    normal,
    set,
    view,
    renderer,
    dispose() {
      release()
      printer.dispose()
      material.dispose()
      silent.dispose()
      mirror?.dispose()
      shadow.dispose()
      front.dispose()
      renderer.dispose()
    },
  }
}
