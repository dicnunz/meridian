// Each loop begins at the tear duct, follows the upper tarsal margin
// out to the corner and returns along the lower waterline. These are
// topology indices in the high-resolution head, before the UV seam.
const margin = [
  [
    2315, 2313, 2314, 2319, 2321, 2309, 2302, 2303, 2308, 2307, 2306, 2305, 2304, 2327, 2326, 2325, 2329,
    2316, 2324, 2323, 2322, 2320, 2318, 2317, 2328, 2312, 2311, 2310,
  ],
  [
    4493, 4491, 4492, 4497, 4499, 4487, 4480, 4481, 4486, 4485, 4484, 4483, 4482, 4505, 4504, 4503, 4507,
    4494, 4502, 4501, 4500, 4498, 4496, 4495, 4506, 4490, 4489, 4488,
  ],
]
const clamp = (v, a, b) => Math.max(a, Math.min(v, b))
export function orbit(B, side, iris) {
  const ring = margin[+(side > 0)]
  const p = B.pos
  const j = B.motion.begin
  const point = (k, axis) => p[(j + ring[k]) * 3 + axis]
  // Sample the actual shape on both edges. Searching the short list
  // tolerates the fold at either corner doubling back in X.
  const sample = (x, upper) => {
    let y = upper ? -1 : 1,
      z = 0
    for (let k = upper ? 0 : 13; k < (upper ? 13 : 28); ++k) {
      const next = (k + 1) % 28
      const a = point(k, 0) * side,
        b = point(next, 0) * side
      if ((x - a) * (x - b) > 0) continue
      const f = Math.abs(a - b) < 1e-7 ? 0 : clamp((x - a) / (b - a), 0, 1)
      const h = point(k, 1) * (1 - f) + point(next, 1) * f
      if (upper ? h > y : h < y) {
        y = h
        z = point(k, 2) * (1 - f) + point(next, 2) * f
      }
    }
    if (y === -1 || y === 1) {
      const end = x > 0.031 ? 13 : 0
      return [point(end, 1), point(end, 2) - 1.35 * Math.abs(x - point(end, 0) * side)]
    }
    return [y, z]
  }
  // An optically smooth cap spends the sphere's former vertex budget
  // on the area within the lid opening. The cap stays in the socket as
  // the upper lid slides over it. The iris has a smaller central dome.
  const a = sample(0.0315, true)[0],
    b = sample(0.0315, false)[0]
  const cy = clamp(0.472 * a + 0.528 * b + 0.000218, 0.1202, 0.1265)
  const focus = point(21, 2) * 0.696 + point(6, 2) * 0.304 + 0.00011
  const begin = B.pos.length / 3,
    rows = 14,
    columns = 20
  const uv = new Uint16Array(columns * rows * 2)
  const code = 8 + (cy - 0.12) * 64
  const distance = (v) => Math.round(65535 * clamp(v / 0.052 + 0.5, 0, 1))
  for (let i = 0; i < columns; ++i) {
    const u = (i / (columns - 1)) * 2 - 1,
      dx = u * 0.01636
    const x = side * 0.0315 + dx
    const [lower, lowZ] = sample(x * side, false),
      [upper, highZ] = sample(x * side, true)
    for (let k = 0; k < rows; ++k) {
      const y = lower - 0.00209 + ((upper - lower + 0.00418) * k) / (rows - 1)
      const dy = y - cy
      const r2 = dx * dx + dy * dy
      const apex =
        focus +
        Math.sqrt(Math.max(1e-8, 0.000276 - r2 - 0.00069 * dx * side)) -
        0.016613 +
        0.000531 * Math.exp(-r2 * 27132)
      // A soft contact constraint seats the cap inside both wet edges.
      const seat = (pos, limit) => pos - 0.5 * (pos - limit + Math.hypot(pos - limit, 0.00057))
      const z = seat(seat(apex, lowZ - 0.00071 + 0.94 * (y - lower)), highZ - 0.00042 + 0.94 * (upper - y))
      const n = B.vertex(x, y, z, iris, code)
      const at = (n - begin) * 2
      uv[at] = distance(y - lower)
      uv[at + 1] = distance(upper - y)
      if (i && k) B.index.push(n - rows - 1, n - 1, n, n - rows - 1, n, n - rows)
    }
  }
  B.motion.orbits ??= []
  B.motion.orbits.push({ begin, uv })
  // Negative offsets within material 9 carry the meniscus. Keep the
  // positive range free for the joint blend at the base of the neck.
  for (let k = 0; k < ring.length; k++) {
    const f = k < 2 || k > 25 ? 0.431 : k <= 13 ? 0.167 : 0.377
    B.tint[(ring[k] + j) * 4 + 3] = 9 - f
  }
}

// Exposure and iris position are measured on the moving head, never in
// screen space. The two channels supplied by the cap give the distances
// to the surrounding eyelids. The medium LOD carries a simple oval.
export const cornealLayer = `
uniform vec4 expression,fixation;
vec2 optical(vec2 q,vec2 st){
  float h=1.-smoothstep(.002,.014,abs(q.x));
  vec2 ledge=(st.x+st.y>.1)?(st-.5)*.052:vec2(.00436*h+q.y,.00441*h-q.y);
  float span=clamp(ledge.y+ledge.x,.0,.011);
  ledge.y-=min(.01088,span*1.16)*expression.x;
  return ledge;
}
vec2 eyeAxis(float side){
  return fixation.xy-vec2(side*.024*fixation.z,.0);
}
vec3 irisColor(vec3 iris,vec3 point,float d,vec2 st){
  float side=sign(point.x);
  vec2 q=point.xy-vec2(side*.0315,.1235);
  vec2 ledge=optical(q,st);
  vec2 ray=eyeAxis(side);
  vec2 pt=q-.0147*ray;
  // The pupil and stroma share a turning optical axis. The oblique
  // diameter contracts as the eye turns away from the viewer.
  pt+=.5*dot(pt,ray)*ray;
  float r=length(pt)/.00591;
  float aa=clamp(fwidth(r)*.619,.023,.542);
  float expose=(1.-smoothstep(2.7,7.,d))*(1.-smoothstep(.153,.41,aa));
  float pupil=.339+.192*(1.-day)+.095*fixation.w;
  float angle=atan(pt.y,pt.x+1.e-9);
  float u=(r-pupil)/max(.01,1.-pupil);
  float rays=sin(31.*angle+2.37*r+2.4*sin(11.*angle));
  float twig=sin(57.*angle+.78*rays+u*4.12);
  float fold=.5+.5*sin(12.*angle+1.29*twig);
  float filament=.941+.117*rays+.125*twig+.197*fold;
  float limbus=smoothstep(.748-aa*.38,.972,r);
  float ring=1.-smoothstep(.023,.168+aa,abs(u-.233+twig*.047));
  vec3 fibres=mix(iris,iris*vec3(1.148,1.094,1.073)+vec3(.032,.019,.007),.67*ring);
  fibres*=mix(1.,filament,expose)*(.73+.428*(1.-u))*(1.-.657*limbus);
  fibres+=vec3(.048,.033,.014)*ring;
  vec3 base=mix(vec3(.042,.035,.026),max(vec3(.009),fibres),smoothstep(pupil-aa,pupil+aa,r));
  // A pale, vascular margin under the corners of the lids.
  float pink=smoothstep(.0068,.0131,abs(q.x));
  float rim=1.-smoothstep(.00043,.0031,min(ledge.x,ledge.y));
  float vessel=sin(2361.*q.y+.93*sin(q.x*1308.)+sin(576.*q.x+1.641));
  float thread=(1.-smoothstep(.059,.404,abs(vessel)))*expose*pink;
  vec3 white=mix(vec3(.853,.831,.789),vec3(.689,.402,.346),clamp(.891*pink+.163*rim+.231*thread,.0,1.));
  vec3 rgb=mix(base,white,smoothstep(1.-aa,1.+aa,r));
  float lid=.536+.503*smoothstep(-.00052,.0046,ledge.y);
  float recess=.783+.217*smoothstep(-.00069,.0022,ledge.x);
  rgb*=lid*recess;
  return mix(vec3(.133,.055,.039),rgb,1.-smoothstep(.428,.919,expression.x));
}`
