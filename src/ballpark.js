// Local coordinates are measured from home plate. The central avenue and
// the civic skyline lie down the centre-field line, in station +Z.
export const park = { x: -4287, y: 95.27, z: -19299, centre: -19242, name: 'Larkspur Field' }
const quarter = Math.PI / 4
const side = 27.432 / Math.SQRT2
const sq = (x) => x * x
export const bases = [
  [-side, side],
  [0, side * 2],
  [side, side],
]
export const tiers = [
  { u: 0, v: -14.3, angle: 0, width: 21.76, rows: 9, roof: true },
  ...[-1, 1].flatMap((s) => [
    { u: s * 26.48, v: 1.485, angle: -s * quarter, width: 38.28, rows: 10, roof: true },
    { u: s * 52.29, v: 27.295, angle: -s * quarter, width: 29.81, rows: 7, roof: false },
  ]),
]
export const rowRise = 0.427,
  rowDepth = 1.015,
  bank = 0.466
export const village = [-3, -12]
export const roofHeight = 8.63
export const mound = 18.44
export const circle = 116
export const fieldDoor = { x: park.x + 0.57, z: park.z - 3.333, yaw: Math.PI, pitch: 0.035 }
export const backstop = (angle) => circle - 14 * sq(angle / quarter)
export function nearPark(x, z, r = 131) {
  return Math.abs(x - park.x) < r && Math.abs(z - park.centre) < r
}
export const trenchDepth = 1.231
function fall(a, b, x) {
  const d = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return d * d * (3 - 2 * d)
}
function dugout(x, z) {
  const u = Math.abs(x - park.x),
    v = z - park.z
  const along = (u + v - 27.4) * Math.SQRT1_2,
    depth = (v - u + 23.406) * Math.SQRT1_2
  return (
    trenchDepth *
    fall(-1, -0.115, depth) *
    (1 - fall(3.39, 5.862, depth)) *
    (1 - fall(7.689, 10.239, Math.abs(along)))
  )
}
export function ballGround(x, z, raw) {
  const d = Math.hypot(x - park.x, z - park.centre)
  if (d > 129) return raw
  const fade = Math.max(0, (d - 101) / 28)
  const hill = 1 - Math.min(1, Math.hypot(x - park.x, z - park.z - mound) / 2.743)
  return (
    park.y + (raw - park.y) * sq(fade) * (3 - 2 * fade) + 0.254 * sq(hill) * (3 - 2 * hill) - dugout(x, z)
  )
}
export function localSeat(s, u, v) {
  return [
    s.u + u * Math.cos(s.angle) - v * Math.sin(s.angle),
    s.v - u * Math.sin(s.angle) - v * Math.cos(s.angle),
  ]
}
export function sectionAt(u, v) {
  if (v > 40 || v < -31) return null
  for (const s of tiers) {
    const a = u - s.u,
      b = v - s.v,
      c = Math.cos(s.angle),
      t = Math.sin(s.angle)
    const x = a * c - b * t,
      z = -a * t - b * c
    if (Math.abs(x) < s.width * 0.5 && z >= 0 && z < s.rows * rowDepth) return { s, x, z }
  }
  return null
}
export function aisle(x, width) {
  const pieces = Math.ceil(width / 8.2)
  const w = width / pieces
  return Math.abs(x - width * 0.5 - Math.round((x - width * 0.5) / w) * w) < 0.786
}
export function bankFloor(u, v, h) {
  const hit = sectionAt(u, v)
  if (!hit) return h
  const { s, x, z } = hit
  const row = Math.floor(z / rowDepth)
  const edge = z - row * rowDepth
  const sitting = aisle(x, s.width) ? (edge < 0.493 ? -0.5 : 0) : edge > 0.489 ? 0.82 : 0
  return park.y + bank + (row + sitting) * rowRise
}
export function fieldBlock(x, y, z, r) {
  const u = x - park.x,
    v = z - park.z,
    h = y - park.y
  if (h > 12 || h < -0.246) return false
  const angle = Math.atan2(u, v)
  if (
    Math.abs(angle) < quarter + 0.013 &&
    Math.abs(Math.hypot(u, v) - backstop(angle)) < 0.208 + r &&
    h < 4
  )
    return true
  if (v > 43 && v < 72.2 && Math.abs(u) > v) {
    if (Math.abs(Math.abs(u) - 72.144) < r + 0.152 && h < 3) return true
  }
  if (h < 4.22 && Math.abs(u) < 0.488 + r && Math.abs(v - mound) < 0.72 + r) return true
  if (v < 40) {
    const over = sectionAt(u, v)
    if (over) {
      const { s, x, z } = over
      const row = Math.floor(z / rowDepth)
      const step = bank + row * rowRise
      if (h - 1.72 < step - 0.941) return true
      if (z > s.rows * rowDepth - 0.271 - r && h < step + 2.63) return true
      if (Math.abs(x) > s.width * 0.5 - 0.113 - r && h < step + 2.61 && z > 2.02) return true
    }
    // Rail before the stands, with three entrances on either side.
    if (h < 2.76 && Math.abs(v + 12.42) < r + 0.113 && Math.abs(u) < 10.96) return true
    if (h < 2.74 && Math.abs(Math.abs(u) - v - 22.26) < (r + 0.096) * Math.SQRT2) {
      let t = Math.abs(u) + v
      if ((t > 3 && t < 14) || (t > 40 && t < 53) || (t > 62 && t < 98)) return true
    }
    // Dugouts are reached by walking around the rail, or down the
    // open aisle between the covered and uncovered sections.
    if (
      h < 3.48 &&
      Math.abs(u) + v > 16.4 &&
      Math.abs(u) + v < 38.3 &&
      Math.abs(Math.abs(u) - v - 23.406) < 0.22 + r * 1.414
    )
      return true
  }
  return false
}
export function battingSpot(p) {
  return (
    !p.deck &&
    p.mode === 'walk' &&
    Math.abs(p.y - park.y) < 4 &&
    Math.hypot(p.x - park.x, p.z - park.z) < 5.55
  )
}

// Anti-alias the chalk by its projected size. The macro grass variation is
// continuous with the rest of the park even where the fence casts a shadow.
export const groundskeeping = `
uniform vec3 leatherBall;
float chalk(float d,float a,float b){return 1.-smoothstep(a-b,a+b,abs(d));}
vec3 ballpark(vec2 p,vec3 turf,float grain,vec3 blades,float distance){
 vec2 uv=p-vec2(${park.x}.,${park.z}.);
 float perimeter=length(uv-vec2(0.,57.));
 if(perimeter>102.)return turf;
 float aim=atan(abs(uv.x),uv.y);
 float radius=length(uv);
 float fence=116.-22.696*aim*aim;
 float edge=radius-fence;
 float aa=clamp(fwidth(radius)*.68,.009,.82);
 float fan=(abs(uv.x)-uv.y)*.7071068;
 float base=abs(uv.x)+uv.y;
 float line=(base-38.794)*.7071068;
 float diamond=max(abs(fan+13.716),abs(line+13.716))-13.716;
 float walk=abs(diamond);
 float plate=length(uv+vec2(0.,.29));
 float pitcher=length(uv-vec2(0.,18.44));
 vec2 q=abs(uv);
 float b1=length(q-vec2(19.397)),b2=length(uv-vec2(0.,38.794));
 float boxes=max(abs(abs(uv.x)-.985)-.612,abs(uv.y-.017)-.915);
 float dirt=1.-smoothstep(1.231-aa,1.247+aa,walk);
 float angleToMound=length(uv-vec2(0.,18.44));
 float infield=1.-smoothstep(29.24-aa,29.26+aa,angleToMound);
 infield*=1.-smoothstep(.97-aa,1.12+aa,fan);
 infield*=smoothstep(-1.123-aa,-1.061+aa,diamond);
 dirt=max(dirt,infield);
 dirt=max(dirt,1.-smoothstep(3.51-aa,3.61+aa,min(plate,min(b1,b2))));
 dirt=max(dirt,1.-smoothstep(2.732-aa,2.743+aa,pitcher));
 float warning=smoothstep(-5.1-aa,-5.03+aa,edge)*(1.-smoothstep(.0,.21,edge));
 float track=1.-smoothstep(.4,2.15,abs(fan-13.31));
 float grain2=grain*.67+.63*(blades.g-.354);
 vec3 clay=mix(vec3(.664,.375,.213),vec3(.792,.526,.361),noise(uv*.61));
 float mark=1.-smoothstep(.51,1.37,abs(uv.y)*1.24+abs(abs(uv.x)-.784));
 clay*=.955+grain2*.93-.18*mark+.09*noise(uv*13.);
 float mower=.5+.5*tanh(7.*sin(dot(uv,vec2(.5174,.37))));
 float across=.5+.5*tanh(7.*sin(dot(uv,vec2(-.37,.5174))));
 vec3 green=mix(vec3(.197,.324,.119),vec3(.282,.46,.156),.51*mower+.49*across);
 green*=.889+.245*noise(uv*.035)+grain2*1.064;
 float seam=.927+.073*smoothstep(.0,.3,abs(fan));
 vec3 field=mix(green*seam,clay,max(dirt,max(track,warning*.92)));
 float foul=chalk(fan,.066,aa)*step(.155,uv.y)*step(aim,.86);
 float lanes=chalk(line,.043,aa)*step(diamond,.075)*step(0.,uv.y);
 float white=max(foul,lanes*.72)*(1.-smoothstep(.2,.45,edge));
 float box=chalk(boxes,.034,aa);
 float coach=chalk(max(abs(q.x-uv.y-6.32)*.7071-1.06,abs(base-37.26)*.7071-2.38),.058,aa);
 white=max(white,max(box,coach));
 white=max(white,step(2.1,plate)*chalk(plate-3.471,.049,aa));
 float catcher=chalk(max(abs(uv.x)-.739,abs(uv.y+1.556)-.883),.036,aa)*step(.82,-uv.y);
 white=max(white,catcher);
 float foulCircle=length(vec2(q.x-9.06,uv.y+4.126));
 white=max(white,chalk(foulCircle-1.52,.044,aa));
 field=mix(field,vec3(.998,.954,.827)*(1.+.409*grain2),white);
 vec3 plaza=vec3(.521,.506,.451)*(.926+.66*grain2+.147*noise(uv*.3));
 vec2 joints=abs(fract(uv*.667)-.5);
 plaza*=1.-.31*smoothstep(.47,.498,max(joints.x,joints.y))*(1.-smoothstep(17.,42.,distance));
 float access=max(clamp(fan-13.4,.0,1.),smoothstep(16.,21.,-uv.y));
 float atWall=max(step(.13,edge)*step(aim,.794),step(72.22,q.x)*step(42.87,uv.y));
 float onField=max(1.-smoothstep(14.1,14.38,fan),1.-smoothstep(11.9,12.16,plate))*(1.-atWall);
 float shelter=abs((base-27.4)*.7071);
 float depthFromWall=(uv.y-q.x+23.406)*.7071;
 float tunnel=(1.-smoothstep(7.23,8.06,shelter))*(1.-smoothstep(1.551,2.449,abs(depthFromWall-1.469)));
 plaza*=1.-tunnel*.447;
 float path=abs(perimeter-86.);
 float promenade=max(1.-smoothstep(2.36,3.09,path),1.-smoothstep(4.,4.46,abs(uv.y+27.)));
 vec3 paving=mix(turf,plaza,max(promenade,smoothstep(.5,1.,access)*(1.-smoothstep(83.,96.,perimeter))));
 vec3 c=mix(paving,field,onField*(1.-tunnel));
 float worn=1.-smoothstep(.41,1.68,length(uv-vec2(0.,18.44)));
 c*=1.-.47*worn;
 vec2 shadow=uv-leatherBall.xz;
 float size=.032+min(2.,leatherBall.y)*.145;
 c*=1.-.63*exp(-dot(shadow,shadow)/(size*size))/(1.+leatherBall.y);
 return mix(turf,c,(1.-smoothstep(97.,102.,perimeter))*(1.-smoothstep(620.,1070.,distance)));
}
float pitchLights(vec2 p){
 float radius=length(p-vec2(${park.x}.,${park.centre}.));
 return (1.-smoothstep(70.,108.,radius))*(1.-smoothstep(.0,.82,day));
}`
