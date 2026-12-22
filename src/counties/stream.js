import { hamlet } from '../mill/plan.js'
import { nearMap } from './underfoot.js'
import { opposite } from '../downtown/opposite.js'
import { clearCoat } from '../chrome.js'
import { shader, U } from '../render.js'
// Street scale trades on shorter tiles than the shells. Include the
// adjoining survey columns when crossing the date line or a ward edge.
// Quantising the search (rather than the eye) keeps it off the hot path.
import { X, Z, urban } from '../land.js'
import { mesh, scene, trimBatch } from '../render.js'
import { dressTile, tileWidth } from './dress.js'
import { suburbs } from './form.js'
const { abs, min, max, floor, hypot, round } = Math
const step = tileWidth * 0.5
export function streetKey(p, alt) {
  if (alt > 397) return ''
  const i = round(p.x / X),
    j = round(p.z / Z)
  if (max(abs(p.x - X * i), abs(p.z - Z * j)) < 336 && !urban(i, j) && !hamlet(i, j)) return ''
  return [round(p.x / step), round(p.z / step), alt < 168 ? 0 : alt < 277 ? 1 : 2].join()
}
function sheetGlass() {
  return shader(
    `
      varying vec2 st;
      void main(){
         st=uv;
         project(position);
      }
   `,
    `
      ${clearCoat}
      ${opposite}
      varying vec2 st;
      void main(){
         vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
         vec3 dir=normalize(vPos);
         float incidence=pow(1.-abs(dot(n,dir)),3.);
         vec3 ref=reflect(dir,n);
         vec2 q=abs(st-.5);
         float ed=max(q.x,q.y);
         float rim=smoothstep(.464,.497,ed);
         float streak=noise(st*vec2(156.,9.));
         float dust=noise(st*119.);
         float cloud=noise(ref.xz*3.+clock*.003);
         float angle=pow(max(.0,dot(sun,ref)),103.);
         float reflected=.113+.527*incidence;
         vec3 pane=lightProbe(normalize(ref+vec3(streak-.5,dust-.5,.0)*.009),1.237);
         pane=oppositeSide(ref,length(vPos),pane);
         pane*=vec3(.813,.964,.911);
         pane+=vec3(.133,.178,.195)*cloud+.719*angle+vec3(.11,.182,.233)*storm;
         pane+=.061*rim+.029*streak+.023*dust;
         float water=storm*pow(noise(st*vec2(107.,31.)+vec2(0.,clock*.86)),6.);
         pane+=.131*water;
         finish(atmos(pane,vPos),clamp(reflected+.12*st.y+.231*rim+water,.092,.769));
      }
   `,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
}
export function streetDetail(mat) {
  const glass = sheetGlass(),
    transfer = nearMap(U)
  let live = new Map()
  let wanted = []
  let before = ''
  function search(k) {
    if (!k) return []
    const [fx, fz, high] = k.split(',').map(Number)
    const near = []
    const x = fx * step,
      z = fz * step
    const width = tileWidth
    const broad = high === 2 ? 183 : 288
    for (let i = Math.ceil((x - 824 - broad) / X); i * X <= x + 824 + broad; i++) {
      for (let j = Math.ceil((z - 747 - broad) / Z); j * Z <= z + 747 + broad; j++) {
        if (Math.abs(j) > 31) continue
        const village = hamlet(i, j)
        if (!village && !urban(i, j)) continue
        if (
          village &&
          (abs(x - village.mx) > village.half + broad + 57 ||
            z - village.z > village.south.h + broad + 54 ||
            village.z - z > village.north.h + broad + 54)
        )
          continue
        const expanded = !!suburbs(i, j)
        const u = x - i * X,
          v = z - j * Z
        const floorX = floor(max(-805, u - broad) / width),
          ceilX = floor(min(805, u + broad) / width)
        const floorZ = floor(max(-730, v - broad) / width),
          ceilZ = floor(min(730, v + broad) / width)
        for (let a = floorX; a <= ceilX; a++)
          for (let b = floorZ; b <= ceilZ; b++) {
            const dx = (a + 0.5) * width,
              dz = (b + 0.5) * width
            if (village) {
              if (
                abs(dx - village.offset) > village.half + step + 58 ||
                dz > village.south.h + step + 54 ||
                -dz > village.north.h + step + 54
              )
                continue
            } else if (!expanded && (abs(dx) > 511 || abs(dz) > 374)) continue
            const d = hypot(max(0, abs(dx - u) - step), max(0, abs(dz - v) - step))
            if (d > broad) continue
            for (let level = 0; level <= 1; level++) {
              if (level && (high || d > 122)) continue
              const id = ['trim', i, j, a, b, level].join()
              const priority = d + level * 38 - 2200
              near.push({ id, i, j, a, b, level, priority, landmark: 'shopfront' })
            }
          }
      }
    }
    return near
  }
  return (k, workshop, jobs, exact, bounds, roofs) => {
    if (before !== k) {
      wanted = search(k)
      before = k
    }
    const next = new Map()
    for (const job of wanted) {
      const { id, i, j, a, b, level } = job
      let group = live.get(id)
      if (!group) {
        const parts = workshop.take(id)
        if (!parts && !exact && workshop.active()) {
          jobs.push(job)
          continue
        }
        group = []
        for (const [g, , tag] of parts || dressTile(i, j, a, b, level)) {
          if (!g) continue
          const clear = tag === 'streetGlass'
          // These tiles are fixed to their foundations. Their visibility
          // envelope only needs the allowance for the cloth and foliage.
          const ob = trimBatch(mesh(g, clear ? glass : mat, 0), level ? 3.9 : 9.8, level ? 0.376 : 0.913)
          if (!clear) ob.layers.enable(1)
          const limit = level ? 76 : 211,
            fastLimit = level ? 28 : 115
          Object.assign(ob.userData, {
            kind: tag,
            limit,
            fastLimit,
            reach: level ? 81 : 221,
            fixedShade: clear ? false : 'local',
          })
          group.push(ob)
        }
      }
      for (const ob of group) {
        bounds.push(...ob.geometry.userData.bounds)
        roofs.push(...ob.geometry.userData.roofs)
      }
      next.set(id, group)
    }
    for (let [id, group] of live) {
      if (!next.has(id))
        for (let m of group) {
          scene.remove(m)
          m.geometry.dispose()
        }
    }
    live = next
    transfer(k, live)
  }
}
