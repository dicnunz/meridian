// The mooring platform sits on the eastern edge of a summer field.
// Set the bearings in one place for the physics, terrain and map.
export const aerodrome = {
  x: -350,
  z: -25690,
  grade: 36.986148168974665,
  line: 612,
  radius: 1.447,
  base: 0.852,
  eyelet: 0.456,
  spool: 0.396,
}
export function boardingHeight(x, z) {
  const u = Math.abs(x - aerodrome.x),
    v = z - aerodrome.z
  if (Math.abs(v) > 3.03 || u > 3.03) return 0
  if (u < 0.581 && v >= 1.57 && v < 2.59) {
    return 0.309 + 0.178 * Math.min(2, Math.floor((2.59 - v) / 0.34))
  }
  const r = Math.hypot(u, v)
  return r < 2.856 ? 0.123 : r < 2.953 ? 0.097 : 0
}
export const padShader = `
const vec2 winchSite=vec2(${aerodrome.x}.,${aerodrome.z}.);
const float winchGrade=${aerodrome.grade};
// The line can put the balloon far outside both shadow cascades.
// Intersect a sun ray with the softly elongated envelope at that range.
uniform vec4 captive;
float linenShade(vec3 hit){
 if(captive.w<=.0)return 1.;
 vec3 delta=captive.xyz-hit;
 if(abs(delta.x)>3950.||abs(delta.z)>2360.)return 1.;
 vec3 ray=sun;
 ray.y*=.892;
 delta.y*=.892;
 float path=dot(ray,delta)/dot(ray,ray);
 if(path<.3)return 1.;
 float radius=length(delta-path*ray);
 float soft=.328+min(9.,.0059*path);
 float shade=1.-smoothstep(12.82-soft,12.82+soft,radius);
 return 1.-.493*day*shade*captive.w*(1.-.831*storm);
}
`
export const onLawn = (x, z, pad = 0) => {
  const q = aerodrome
  if (Math.abs(x - q.x) >= 28 + pad || Math.abs(z - q.z) >= 28 + pad) return false
  const r = (pad > 2 ? 22 : 6.41) + pad
  return (x - q.x) ** 2 + (z - q.z) ** 2 < r * r
}
