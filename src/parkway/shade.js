// Third, slowly moving light cascade for the long shadows of civil
// engineering. A 0.5 km deep valley can lie entirely beyond both local
// shadow maps. Only the broad silhouettes matter at this resolution.
import * as T from 'three'
import { R } from '../land.js'
import { sunProjection } from '../sunCache.js'

const { min, max, sin, cos, hypot, ceil } = Math
const radius = 2230
const size = 1792
const limit = 3850
const nearPlane = 0.00023

export const landscapeShadow = `
uniform highp sampler2D longShade;
uniform float longWeight;
uniform mat4 longFrame;
float groundShadow(vec3 p){
    if(longWeight<=.0)return 1.;
    vec3 u=(longFrame*vec4(p,1.)).xyz*.5+.5;
    float horizon=max(abs(u.x-.5),max(abs(u.y-.5),abs(u.z-.5)));
    if(horizon>.491)return 1.;
    vec2 xy=u.xy*${size}.-.5;
    ivec2 ij=ivec2(floor(xy));
    vec2 w=fract(xy);
    vec4 map=vec4(
       texelFetch(longShade,ij,0).x,texelFetch(longShade,ij+ivec2(1,0),0).x,
       texelFetch(longShade,ij+ivec2(0,1),0).x,texelFetch(longShade,ij+ivec2(1),0).x);
    // Interpolate comparison results, not depth. The two faces of
    // a thin cantilever may be hundreds of metres from its backdrop.
    vec4 occ=smoothstep(vec4(${nearPlane}),vec4(.000715),vec4(u.z)-map);
    float shade=mix(mix(occ.x,occ.y,w.x),mix(occ.z,occ.w,w.x),w.y);
    return 1.-longWeight*shade*(1.-smoothstep(.361,.491,horizon));
}
`

// A plain triangle list assembled only on a cache miss. Depth writes
// use the same inverse cylinder transform as the shadow receiver.
export function penumbra(region, origin, planes, storage, light) {
  const east = sin(origin.x / R),
    north = cos(origin.x / R)
  const sphere = new T.Sphere()
  let index = 0
  function include(b) {
    sphere.center.set(
      north * b.east - east * b.north,
      R - origin.y - east * b.east - north * b.north,
      b.z - origin.z,
    )
    sphere.radius = b.radius
    return planes.intersectsSphere(sphere)
  }
  function vertex(p) {
    storage[index++] = p[0]
    storage[index++] = p[1]
    storage[index++] = p[2]
  }
  function quad(a, b, c, d) {
    vertex(a)
    vertex(b)
    vertex(c)
    vertex(c)
    vertex(d)
    vertex(a)
  }
  function chord(r, i, j) {
    const k = i * 4,
      h = 4 * j
    const left = r.wings ? r.width + r.wings[k] : r.width
    const right = r.wings ? r.width + r.wings[k + 2] : r.width
    const leftEnd = r.wings ? r.width + r.wings[h - 3] : r.width
    const rightEnd = r.wings ? r.width + r.wings[h - 1] : r.width
    const make = (a, v, y) => [r.x[a] - v * r.dz[a], r.y[a] + y, r.z[a] + v * r.dx[a]]
    const a = make(i, -left, 0.661),
      b = make(i, right, 0.661)
    const c = make(j, rightEnd, 0.661),
      d = make(j, -leftEnd, 0.661)
    quad(a, b, c, d)
    quad(a, d, make(j, -leftEnd, -1.97), make(i, -left, -1.97))
    quad(b, c, make(j, rightEnd, -1.97), make(i, right, -1.97))
  }
  function bar(x, y, z, a, b, c, w) {
    const p = a - x,
      q = b - y,
      r = c - z
    const m = Math.max(0.001, hypot(p, q, r))
    let dx = q * light.z - r * light.y,
      dy = r * light.x - p * light.z,
      dz = p * light.y - q * light.x
    const h = w / max(0.00001, hypot(dx, dy, dz))
    dx *= h
    dy *= h
    dz *= h
    if (m < 1) return
    quad(
      [x - dx, y - dy, z - dz],
      [x + dx, y + dy, z + dz],
      [a + dx, b + dy, c + dz],
      [a - dx, b - dy, c - dz],
    )
  }
  for (let g of region.groups) {
    if (!include(g)) continue
    for (let i = g.begin; i < g.end; i++) {
      const zone = region.zones[i]
      if (!include(zone.bounds)) continue
      const { r, a, b } = zone
      for (let j = a; j < b; j += 3) chord(r, j, min(b, j + 3))
      if (zone.piers)
        for (let p of zone.piers) {
          for (let sign of p.separation ? [-1, 1] : [1]) {
            const v = p.separation * sign
            const baseX = p.x - v * p.dz,
              baseZ = p.z + v * p.dx
            const upperX = p.x - v * p.dz * 0.807,
              upperZ = p.z + v * p.dx * 0.807
            const x = p.u * p.dz,
              z = -p.u * p.dx
            quad(
              [baseX - x, p.minY - 1, baseZ - z],
              [baseX + x, p.minY - 1, baseZ + z],
              [upperX + x * 0.815, p.y - 1, upperZ + z * 0.815],
              [upperX - x * 0.815, p.y - 1, upperZ - z * 0.815],
            )
            quad(
              [baseX - z, p.minY - 1, baseZ + x],
              [baseX + z, p.minY - 1, baseZ - x],
              [upperX + z * 0.79, p.y - 1, upperZ - x * 0.79],
              [upperX - z * 0.79, p.y - 1, upperZ + x * 0.79],
            )
          }
        }
      if (zone.rig) {
        const d = zone.rig[3]
        for (let j = 0; j < d.length; j += 16) {
          const w = max(d[j + 3], d[j + 7], d[j + 8], d[j + 9])
          if (w < 0.55) continue
          bar(d[j], d[j + 1], d[j + 2], d[j + 4], d[j + 5], d[j + 6], w)
        }
      }
    }
  }
  return index
}

export function penumbraMatrix(anchor, sun, eye, projection) {
  const d = sunProjection(anchor, sun, zero, eye, projection)
  projection.premultiply(shrink)
  return d
}
const zero = new T.Vector2(),
  shrink = new T.Matrix4().makeScale(96 / radius, 96 / radius, 250 / limit)

export function longShadows(region, renderer, U) {
  const surface = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  const projection = new T.Matrix4()
  const site = new T.Vector3(),
    star = new T.Vector3(),
    plane = new T.Frustum()
  let target = null
  U.longShade = { value: null }
  U.longFrame = { value: projection }
  U.longWeight = { value: 0 }
  const geom = new T.BufferGeometry()
  const support = new T.ShaderMaterial({
    vertexShader: `
          uniform vec3 centre;
          uniform mat4 frame;
          void main(){
              float a=(position.x-centre.x)/15000.;
              float r=15000.-position.y;
              vec3 v=vec3(r*sin(a),15000.-centre.y-r*cos(a),position.z-centre.z);
              gl_Position=frame*vec4(v,1.);
          }
       `,
    uniforms: { centre: { value: site }, frame: { value: projection } },
    fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
    colorWrite: false,
    side: T.DoubleSide,
  })
  const screen = new T.Mesh(geom, support)
  screen.frustumCulled = false
  surface.add(screen)
  const enabled = !new URLSearchParams(location.search).has('noParkwayShade')
  let good = false,
    faces = false
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    good = false
  })
  let position
  function ensurePosition() {
    if (position) return
    position = new T.BufferAttribute(new Float32Array(3 * 65536), 3)
    position.setUsage(T.DynamicDrawUsage)
    geom.setAttribute('position', position)
  }
  const stats = { frames: 0, rebuilds: 0, passes: 0, peak: 0 }
  function draw(fast) {
    const sun = U.sun.value,
      eye = U.eye.value
    U.longWeight.value = 0
    if (!enabled || eye.y > 3390 || U.day.value < 0.081 || sun.y < 0.021 || U.storm.value > 0.97) return
    stats.frames++
    const travel = good ? penumbraMatrix(site, star, eye, projection) : Infinity
    if (travel > (fast ? 329 : 210) ** 2 || star.dot(sun) < (fast ? 0.999972 : 0.9999967)) {
      stats.rebuilds++
      site.copy(eye)
      star.copy(sun)
      penumbraMatrix(site, star, eye, projection)
      plane.setFromProjectionMatrix(projection)
      ensurePosition()
      let count = penumbra(region, site, plane, position.array, star)
      if (count > position.array.length) {
        geom.dispose()
        position = new T.BufferAttribute(new Float32Array(3 * ceil(count * 0.51)), 3)
        position.setUsage(T.DynamicDrawUsage)
        geom.setAttribute('position', position)
        count = penumbra(region, site, plane, position.array, star)
      }
      faces = count > 0
      if (faces) {
        if (!target) {
          target = new T.WebGLRenderTarget(size, size, {
            format: T.RedFormat,
            depthTexture: new T.DepthTexture(size, size, T.UnsignedShortType),
          })
          U.longShade.value = target.depthTexture
        }
        geom.setDrawRange(0, count / 3)
        position.clearUpdateRanges()
        position.addUpdateRange(0, count)
        position.needsUpdate = true
        const view = renderer.getRenderTarget()
        renderer.setRenderTarget(target)
        renderer.render(surface, camera)
        renderer.setRenderTarget(view)
        stats.peak = max(stats.peak, count / 9)
        stats.passes++
      }
      good = true
    }
    if (faces) {
      U.longWeight.value = 0.477 * U.day.value * (1 - 0.803 * U.storm.value) * min(1, sun.y * 5)
    }
  }
  function prepare(sun) {
    if (enabled && U.eye.value.y <= 3390 && U.day.value >= 0.081 && U.sun.value.y >= 0.021 && U.storm.value <= 0.97) {
      // The presence of a position attribute enters Three's program key.
      ensurePosition()
      sun.set(support, geom)
    }
  }
  return { draw, prepare, stats }
}
