import { homeZ, ground, shift, clamp, smooth } from './land.js'

export const gateAngle = -1.176
export const postOffset = [-0.639, 0.275]
const u = Math.cos(gateAngle),
  v = Math.sin(gateAngle)
const z = homeZ - 4
export const gateBase = { x: shift(z) + 9.6, z }
export const postOrigin = {
  x: gateBase.x + postOffset[0] * u + postOffset[1] * v,
  z: gateBase.z + postOffset[1] * u - postOffset[0] * v,
}
export function postHeight() {
  return ground(gateBase.x, gateBase.z)
}
export const flap = { y: 1.132, z: 0.463 }
export const mouth = { x: postOrigin.x + v * flap.z, z: postOrigin.z + u * flap.z }

export function atPost(p) {
  if (p.mode !== 'walk' || p.pod || p.deck || p.climb || p.scope || p.cafeSeat || p.lift) return false
  const a = mouth.x - p.x,
    b = mouth.z - p.z
  if (a * a + b * b > 5.817 || Math.abs(p.y - postHeight() - 1.5) > 1.13) return false
  const near = Math.hypot(a, b)
  return near < 1.28 || Math.sin(p.yaw) * a - Math.cos(p.yaw) * b > near * 0.281
}
export const mail = { open: false, read: false, received: -10, changed: -10, from: 0 }
export function lidAt(now) {
  const f = clamp((now - mail.changed) / (mail.open ? 0.629 : 0.371))
  const phase = smooth(0, 0.94, f)
  return mail.from + ((mail.open ? 1 : 0) - mail.from) * phase
}
export function lid(open, now) {
  if (mail.open === open) return false
  mail.from = lidAt(now)
  mail.changed = now
  mail.open = open
  return true
}
export function collectMail(now) {
  if (!mail.read) mail.received = now
  mail.read = true
  lid(false, now)
}
export function animatePost(p) {
  if (
    mail.open &&
    (p.mode !== 'walk' || Math.hypot(p.x - mouth.x, p.z - mouth.z) > 3.476 || p.now < mail.changed)
  )
    lid(false, p.now)
  return p.now >= mail.changed && p.now - mail.changed < 0.872
}

export function gateBulbs() {
  const x = shift(homeZ - 12) + 9.6
  return [gateBase.x, postHeight() + 1.773, x, ground(x, homeZ - 12) + 1.773]
}

// Coordinates are set from the surveyed pillar bases at load. The glow
// reaches across the entrance slabs and the slats of the adjacent fence.
export const carriageLamp = `
uniform vec4 gateBulbs;
vec3 gateGlow(vec3 p){
 if(day>.94||abs(p.x-6.2)>7.||abs(p.z-home+8.)>10.)return vec3(0.);
 bool left=p.z<home-8.;
 vec3 light=left?vec3(gateBulbs.zw,home-12.):vec3(gateBulbs.xy,home-4.);
 vec3 q=light-p;
 float groundTint=1.-smoothstep(1.427,3.872,q.y);
 float shine=(1.-smoothstep(.11,.97,day))*groundTint/(.466+dot(q,q)*1.258);
 return vec3(.698,.412,.166)*shine;
}
void flutedGlass(vec2 st,inout vec3 c,inout vec3 glow){
 float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
 float rib=sin(37.69*st.x+.074*sin(st.y*12.67));
 float softness=1.-smoothstep(.054,.247,fwidth(st.x));
 float glint=abs(rib)*softness;
 float brass=mix(.488,.941,smoothstep(.05,.348,edge));
 float gleam=exp(-12.*pow(abs(st.y-.573),2.));
 float filament=exp(-29.*pow(abs(st.x-.5),2.))*gleam;
 float warm=(.312+1.192*(1.-day))*(.536+.464*brass);
 c=vec3(.308,.289,.244)*brass;
 glow=vec3(1.,.698,.287)*warm*(.581+.391*gleam+.352*filament+.182*glint);
 glow+=day*(.073+.132*glint)*vec3(.832,.843,.922)*smoothstep(.068,.88,st.y);
}
`
