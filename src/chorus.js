import { form } from './valley/people/proportions.js'
import { sleeveChart } from './valley/people/forearm.js'
import { lap, seatedFold } from './valley/people/lap.js'
import { poseVisible } from './poseBounds.js'
// Store many independently posed, skinned figures in one draw. Geometry
// lives in slots, reassigned only when outfits or visible LODs change.
// A pose occupies one row in an RGBA32F texture. The first 60 texels
// hold the 15 individual transforms, the remaining four hold the root.
import { drape } from './valley/people/drape.js'
import { upperLight } from './valley/people/field.js'
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  RGBAFormat,
  FloatType,
  DynamicDrawUsage,
} from 'three'

export const fingerCurl = `
// Treat the two distal phalanges as a circular arc. Palms, thumbs,
// wrist weights and shirt cuffs stay in the hand bind frame.
void graspItem(inout vec3 p,inout vec3 n,float node,float kind,float grip){
  if(kind!=17.||p.y>-.073||grip==.0)return;
  float side=sign(grip);
  if(grip>2.5){
    if(node!=11.&&node!=14.)return;
    side=node==11.?1.:-1.;
    grip=clamp(grip-3.,.0,1.);
  }else if(node!=(grip>.0?11.:14.))return;
  float start=.077;
  float lengthwise=max(.0,-p.y-start);
  float u=lengthwise/.044;
  float k=abs(grip)*(1.-smoothstep(.038,.068,p.x*side)*(1.-smoothstep(.077,.099,-p.y)));
  float c=cos(u),s=sin(u);
  float rad=clamp(.044-p.x*side+.247*lengthwise,.029,.064);
  vec2 curled=vec2(side*(.046-rad*c),-start-rad*s);
  p.xy=mix(p.xy,curled,k);
  n.xy=mix(n.xy,mat2(c,side*s,-side*s,c)*n.xy,k);
}`
export const ensembleShader = `
${upperLight}
${drape}
${fingerCurl}
${sleeveChart}
${form}
${lap}
attribute vec4 tint,alternate;
attribute float joint;
uniform highp sampler2D movement;
varying vec2 portraitUV;
varying vec3 outward,restPoint;
varying vec4 materialTint,variation;
vec4 fetchAt(int key,int col){return texelFetch(movement,ivec2(col,key),0);}
mat4 bone(int row,int i){
  int k=i*4;
  return mat4(fetchAt(row,k),fetchAt(row,k+1),fetchAt(row,k+2),fetchAt(row,k+3));
}
void main(){
  int slot=int(joint+.5)>>4;
  int j=int(joint+.5)&15;
  mat4 limb=bone(slot,j);
  vec4 centrePose=fetchAt(slot,60);
  vec3 v=position,jointNormal=normal;
  variation=fetchAt(slot,62);
  if(j==2) individual(v,jointNormal,variation);
  graspItem(v,jointNormal,float(j),tint.w,centrePose.w);
  vec3 p=(limb*vec4(v,1.)).xyz;
  vec3 n=mat3(limb)*jointNormal;
  if(tint.w>=15.){
    mat4 other=bone(slot,int(floor(alternate.w)));
    p=mix(p,(other*vec4(alternate.xyz,1.)).xyz,fract(alternate.w));
    n=mix(n,mat3(other)*normal,fract(alternate.w));
  }
  vec4 swatch=fetchAt(slot,63);
  if(swatch.a>.0&&looseHem(float(j),tint.w,position.y)){
     float slope=sitFold(p,fetchAt(slot,7).xyz,swatch.a);
     n.y+=.706*slope*n.z;
  }
  if(tint.w>9.&&tint.w<9.5){
    mat4 collar=bone(slot,0);
    float w=clamp((tint.w-9.)/.431,.0,1.);
    p=mix(p,(collar*vec4(position+vec3(.0,.56,.022),1.)).xyz,w);
    n=mix(n,mat3(collar)*normal,w);
  }
  if(j==2&&hanging(tint.w,v))drapeHair(p,n,v,normal,bone(slot,0),tint.w,vec4(.0));
  vec3 centre=centrePose.xyz;
  vec4 t=fetchAt(slot,61);
  mat3 rot=mat3(t.x,.0,-t.y,.0,t.z,.0,t.y,.0,t.x);
  restPoint=position;
  if(tint.w==17.||(tint.w>1.1&&tint.w<1.4))restPoint=forearmPoint(position,float(j));
  materialTint=tint;
  if(j==2&&tint.w>=8.&&tint.w<14.)materialTint.rgb*=keySide(rot*mat3(limb),alternate);
  if(j!=2&&((tint.w>=1.&&tint.w<1.44)||tint.w==17.))materialTint.rgb*=swatch.rgb;
  portraitUV=uv;
  outward=rot*n;
  vec3 delta=rot*p;
  float a=(centre.x-eye.x)/R;
  vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*delta.xy;
  vPos=bend(centre)+vec3(xy,delta.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
  depth=gl_Position.w+1.;
  placeDepth();
}`
export const sections = [
  [184, 1504, 6336],
  [48, 4864, 19200],
]
export function chorus(capacity = sections) {
  let vertices = 0,
    indices = 0
  const rows = []
  const banks = capacity.map(([n, size, limit]) => {
    const group = []
    for (let i = 0; i < n; i++) {
      const row = {
        slot: rows.length,
        start: vertices,
        size,
        limit,
        stamp: -1,
        ends: null,
        id: -1,
        on: -1,
        mask: 0,
      }
      group.push(row)
      rows.push(row)
      vertices += size
      indices += limit
    }
    return group
  })
  // Keep a second, lighter contour for middle-distance actors in the
  // very same array. It reads the same row of joint matrices as the
  // full outfit. No second palette, compaction step or crowd draw.
  if (banks[1])
    for (const r of banks[1]) {
      const [, size, limit] = capacity[0]
      r.contour = {
        slot: r.slot,
        start: vertices,
        size,
        limit: Math.min(limit, r.limit),
        id: -1,
        ends: null,
        proxy: true,
      }
      vertices += size
    }
  const g = new BufferGeometry()
  const attributes = [
    ['position', 3, Int16Array, true],
    ['normal', 3, Int8Array, true],
    ['uv', 2, Uint16Array, true],
    ['joint', 1, Uint16Array, false],
    ['tint', 4, Float32Array, false],
    ['alternate', 4, Float32Array, false],
  ]
  for (const [name, n, storage, norm] of attributes) {
    const a = new BufferAttribute(new storage(n * vertices), n, norm)
    g.setAttribute(name, a.setUsage(DynamicDrawUsage))
  }
  const out = new Uint32Array(indices)
  const idx = new BufferAttribute(out, 1)
  g.setIndex(idx.setUsage(DynamicDrawUsage))
  const data = new Float32Array(256 * rows.length)
  const palette = new DataTexture(data, 64, rows.length, RGBAFormat, FloatType)
  palette.needsUpdate = true
  let stamp = 1,
    changed = false,
    touched = 0
  const info = { copies: 0, contours: 0, total: 0, rejected: 0 }
  function install(row, source, id, head) {
    const start = row.start
    const a = source.attributes
    const b = head?.attributes
    const mask = source.userData.neck,
      face = head?.userData.neck
    const split = !!(head && face && mask)
    if (head && !split) return false
    const cut = split ? mask.vertices : a.position.count
    const indexCut = split ? mask.indices : source.index.count
    const vertices = split ? cut + b.position.count - face.vertices : cut
    const indexCount = split ? indexCut + head.index.count - face.indices : indexCut
    if (vertices > row.size || indexCount > row.limit || !a.alternate) return false
    for (let [name, , storage] of attributes) {
      if (name === 'joint') continue
      if (!(a[name]?.array instanceof storage) || (split && !(b[name]?.array instanceof storage)))
        return false
    }
    for (let [name, n] of attributes) {
      const dest = g.attributes[name]
      if (name === 'joint') {
        const offset = row.slot * 16
        for (let j = 0; j < cut; j++) dest.array[start + j] = offset + a.joint.array[j]
        for (let j = cut; j < vertices; j++)
          dest.array[start + j] = offset + b.joint.array[face.vertices + j - cut]
      } else if (split) {
        dest.array.set(a[name].array.subarray(0, cut * n), start * n)
        dest.array.set(b[name].array.subarray(face.vertices * n), (start + cut) * n)
      } else dest.array.set(a[name].array, start * n)
      dest.addUpdateRange(start * n, vertices * n)
      dest.needsUpdate = true
    }
    row.ends = new Uint32Array(indexCount)
    for (let j = 0; j < indexCut; j++) row.ends[j] = source.index.array[j] + start
    for (let j = indexCut; j < indexCount; j++)
      row.ends[j] = head.index.array[face.indices + j - indexCut] + start + cut - face.vertices
    row.id = id
    row.on = -1
    changed = true
    if (row.proxy) info.contours++
    else info.copies++
    return true
  }
  function assign(key, lod, actor, head, coat = null, face = null) {
    const group = banks[lod]
    let next = null
    for (const r of group) {
      if (r.stamp === stamp) continue
      if (r.id === key) {
        next = r
        break
      }
      if (!next || r.stamp < next.stamp) next = r
    }
    if (!next || (next.id !== key && !install(next, actor.geometry, key, head))) {
      info.rejected++
      return false
    }
    const proxy = next.contour
    if (proxy && proxy.id !== key) {
      proxy.ends = null
      proxy.id = -1
      if (coat) install(proxy, coat, key, face)
    }
    info.total++
    next.stamp = stamp
    next.subject = actor
    touched++
    return true
  }
  function upload(next, actor) {
    const slot = next.slot,
      offset = slot * 256
    for (let j = 0; j < 15; j++) actor.userData.joints[j].toArray(data, offset + j * 16)
    actor.position.toArray(data, offset + 240)
    data[offset + 243] = actor.userData.joints.grasp || 0
    const w = actor.scale.x
    data[offset + 244] = Math.cos(actor.rotation.y) * w
    data[offset + 245] = Math.sin(actor.rotation.y) * w
    data[offset + 246] = actor.scale.y
    actor.userData.variation.toArray(data, offset + 248)
    data[offset + 255] = seatedFold(actor.userData.joints)
    const wash = actor.userData.skinMix
    if (wash) wash.toArray(data, offset + 252)
    else data[offset + 252] = data[offset + 253] = data[offset + 254] = 1
  }
  function close() {
    if (touched) for (let row of rows) if (row.stamp === stamp) upload(row, row.subject)
    const current = touched
    if (touched) palette.needsUpdate = true
    touched = 0
    stamp++
    return current
  }
  function screen(eye, fast, planes, sphere, detail, light = null, streets = null, poseCull = false) {
    let mask = 0
    for (let r of rows) {
      r.mask = 0
      if (r.stamp !== stamp - 1) continue
      const actor = r.subject,
        p = actor.position
      const a = (p.x - eye.x) / 15000
      const y = p.y + 0.87
      sphere.center.set((15000 - y) * Math.sin(a), y - eye.y + (15000 - y) * (1 - Math.cos(a)), p.z - eye.z)
      sphere.radius = 1.483
      const d = sphere.center.lengthSq()
      if (!fast && d < 11664) {
        r.mask |= 2
        if (detail && d < 27 * 27) {
          // The fine light covers only an 18 m square. Keep a generous
          // silhouette including a reaching hand across its boundary.
          sphere.radius = 1.867
          if (!light || light.intersectsSphere(sphere)) r.mask |= 4
          sphere.radius = 1.483
        }
      }
      if (
        planes.intersectsSphere(sphere) &&
        !streets?.covered(sphere, 0.425) &&
        (!poseCull || !actor.userData.boundPose || poseVisible(actor, eye, planes))
      )
        r.mask |= 1
      mask |= r.mask
    }
    return mask
  }
  function select(bit, small = false) {
    let dirty = changed
    changed = false
    for (let r of rows) {
      const visible = (r.mask & bit) !== 0
      const preview = visible && small && (bit === 2 || r.subject.userData.glossContour)
      const draw = (preview && r.contour?.ends) || r.ends
      if (r.on !== visible || (visible && r.draw !== draw)) {
        r.on = visible
        r.draw = draw
        dirty = true
      }
    }
    if (!dirty) return
    let n = 0
    for (let r of rows) {
      if (!r.on) continue
      out.set(r.draw, n)
      n += r.draw.length
    }
    g.setDrawRange(0, n)
    idx.clearUpdateRanges()
    if (n > 0) {
      idx.addUpdateRange(0, n)
      idx.needsUpdate = true
    }
  }
  return { g, palette, info, rows, assign, screen, close, select }
}
