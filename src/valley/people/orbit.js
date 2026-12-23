// Each loop begins at the tear duct, follows the upper tarsal margin
// out to the corner and returns along the lower waterline. These are
// topology indices in the high-resolution head, before the UV seam.
export const margin = [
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
  const { proxy } = B.motion
  const indexes = margin[+(side > 0)]
  const ring = proxy ? indexes.map((i) => proxy[i]) : indexes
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
    rows = proxy ? 6 : 14,
    columns = proxy ? 10 : 20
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
  B.motion.orbits.push({ begin, uv, sample })
  // 8.569–8.833 carries the meniscus, 8.955–9 the jaw undercoat.
  // Positive offsets blend the joint at the base of the neck.
  for (let k = 0; k < ring.length; k++) {
    const f = k < 2 || k > 25 ? 0.431 : k <= 13 ? 0.167 : 0.377
    B.tint[(ring[k] + j) * 4 + 3] = 9 - f
  }
}

// Exposure and iris position are measured on the moving head, never in
// screen space. The two channels supplied by the cap give the distances
// to the surrounding eyelids. Only the standalone vehicle heads use a simple oval.
export const cornealLayer = `
uniform vec4 expression,fixation;
vec2 optical(vec2 q,vec2 st){
  float h=1.-smoothstep(.002,.014,abs(q.x));
  vec2 ledge=(st.x+st.y>.1)?(st-.5)*.052:vec2(.00436*h+q.y,.00441*h-q.y);
  float span=clamp(ledge.y+ledge.x,.0,.011);
  float middle=max(0.,1.-q.x*q.x*5740.);
  ledge.x-=middle*(.0005*expression.x+.0007*expression.y);
  ledge.y-=min(.01088,span+.00147-.00067*middle)*expression.x;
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
  float radius=.00598+.000184*fixation.w;
  float r=length(pt)/radius;
  float aa=clamp(fwidth(r)*.619,.023,.542);
  float expose=(1.-smoothstep(2.7,7.,d))*(1.-smoothstep(.153,.41,aa));
  float pupil=.339+.192*(1.-day)+.095*fixation.w;
  float angle=atan(pt.y,pt.x+1.e-9);
  float u=(r-pupil)/max(.01,1.-pupil);
  // The collarette is a broken, scalloped line. Separate thin radial
  // spokes from the longer outer furrows so they fade independently.
  float seed=2.61*fixation.w+2.3*iris.x+.23*side;
  float rays=sin(31.*angle+2.37*r+2.4*sin(11.*angle+seed)+seed);
  float twig=sin(57.*angle+.78*rays+u*4.12-seed);
  float fold=.5+.5*sin(12.*angle+1.29*twig+seed);
  float filament=.896+.117*rays+.139*twig+.206*fold;
  float limbus=smoothstep(.786-aa*.39,.998,r);
  float ring=1.-smoothstep(.023,.183+aa,abs(u-.233+twig*.047+(fold-.5)*.142));
  vec3 fibres=mix(iris,iris*vec3(1.148,1.094,1.073)+vec3(.032,.019,.007),.67*ring);
  #if !defined(STREET_CAST) && !defined(ECONOMY)
  float zoom=1.-smoothstep(.021,.088,aa);
  float lace=sin(angle*92.+twig*1.39+3.87*fold+u*2.31)+.621*cos(angle*143.-1.9*rays-5.617*u);
  float margin=smoothstep(.417,.831,u)*(1.-limbus);
  float furrow=sin(57.24*u+1.684*fold+.415*twig+.561*sin(angle*8.));
  float grain=noise(vec2(cos(angle),sin(angle))*19.76+u*1.51+seed);
  float breaks=smoothstep(.633,.956,grain)*(1.-.84*margin);
  filament+=zoom*(.136*lace+.231*(grain-.439)+.089*margin*furrow-.441*breaks);
  fibres+=vec3(.113,.050,.011)*zoom*breaks*ring;
  #endif
  fibres*=mix(1.,filament,expose)*(.842+.417*(1.-u))*(1.-.631*limbus);
  fibres+=vec3(.053,.027,.009)*ring;
  float border=smoothstep(pupil-aa,pupil+aa,r);
  vec3 base=mix(vec3(.029,.021,.016),max(vec3(.009),fibres),border);
  base*=1.-.49*border*(1.-smoothstep(pupil+.011,pupil+.086+aa,r));
  // A pale, vascular margin under the corners of the lids.
  float pink=smoothstep(.0071,.01394,abs(q.x));
  float rim=1.-smoothstep(.00043,.0031,min(ledge.x,ledge.y));
  float vessel=sin(2711.*q.y+.84*sin(q.x*1308.)+sin(576.*q.x+1.641)+seed);
  float thread=(1.-smoothstep(.077,.353,abs(vessel)))*expose*pink;
  vec3 white=mix(vec3(.782,.765,.731),vec3(.701,.464,.385),clamp(.771*pink+.141*rim+.281*thread,.0,1.));
  float shadow=smoothstep(.72,1.31,r)*(1.-smoothstep(1.24,1.92,r));
  white*=1.-.081*shadow;
  vec3 rgb=mix(base,white,smoothstep(.976-aa,1.017+aa,r));
  float lid=.413+.536*smoothstep(-.00052,.0046,ledge.y);
  float recess=.736+.264*smoothstep(-.00069,.0022,ledge.x);
  rgb*=lid*recess;
  return mix(vec3(.133,.055,.039),rgb,1.-smoothstep(.428,.919,expression.x));
}`

// Strips in the two lash meshes follow the same order on both
// sides. Keep their comb and curl, plant the roots in the tissue
// between the meibomian glands and the outer edge of each lid.
const strips = [
  [
    [21, 24, 20, 19, 18, 1, 0, 2, 3, 4, 5, 6, 7],
    [30, 27, 31, 32, 33, 52, 53, 49, 48, 47, 46, 45, 44],
    [8, 43, 29, 22, 54, 61, 62, 60, 59, 58, 57, 56, 55],
    [111, 110, 100, 101, 112, 104, 106, 107, 102, 103, 108, 109, 105],
    [63, 66, 65, 64, 67, 74, 75, 73, 72, 71, 70, 69, 68],
  ],
  [
    [23, 17, 51, 16, 15, 14, 13, 12, 11, 10, 50, 9],
    [28, 34, 25, 35, 36, 37, 38, 39, 40, 41, 26, 42],
    [78, 79, 76, 80, 81, 82, 83, 84, 85, 86, 77, 87],
    [119, 118, 113, 114, 116, 115, 117, 124, 123, 120, 121, 122],
    [90, 91, 88, 92, 93, 94, 95, 96, 97, 98, 89, 99],
  ],
]
export const outside = [
  [
    66, 63, 102, 60, 57, 54, 1, 0, 6, 9, 12, 15, 18, 21, 24, 27, 1599, 30, 33, 36, 41, 44, 47, 50, 1601, 53,
    72, 69,
  ],
  [
    2396, 2393, 2432, 2390, 2387, 2384, 2331, 2330, 2336, 2339, 2342, 2345, 2348, 2351, 2354, 2357, 3801,
    2360, 2363, 2366, 2371, 2374, 2377, 2380, 3803, 2383, 2402, 2399,
  ],
]
const sockets = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  [27, 26, 25, 23, 22, 21, 20, 19, 18, 17, 16, 15],
]
export function cilia(B, start, scale) {
  const map = (B.motion.lashes = [])
  const p = B.pos
  for (let side = 0; side < 2; side++)
    for (let k = 0; k < 2; k++) {
      const rows = strips[k]
      for (let [column, t] of sockets[k].entries()) {
        const a = B.motion.begin + margin[side][t],
          b = B.motion.begin + outside[side][t]
        const base = start + 125 * (1 - side)
        const root = (base + rows[0][column]) * 3
        const f = k ? 0.791 : 0.827
        // Keep the bulbs just inside the surface as it deforms.
        const entry = (l) => p[3 * a + l] * (1 - f) + p[3 * b + l] * f
        const x = entry(0),
          y = entry(1) + (k ? -0.00022 : 0.000136),
          z = entry(2) - 0.000137
        const length = k ? 0.728 : scale
        for (let j = 4; j >= 0; j--) {
          const n = base + rows[j][column]
          const dx = (p[3 * n] - p[root]) * length
          const dy = (p[3 * n + 1] - p[root + 1]) * length
          const dz = (p[3 * n + 2] - p[root + 2]) * length
          p[3 * n] = x + dx
          p[3 * n + 1] = y + dy
          p[3 * n + 2] = z + dz
          // The surface follows the animated lid. Give each lash a
          // continuous root-to-tip coordinate on that swept surface.
          // The atlas coordinates remain available to shadow casters.
          const along = k
            ? [0.01, 0.052, 0.127, 0.248, 0.377, 0.519, 0.658, 0.782, 0.866, 0.928, 0.973, 0.999]
            : [0.01, 0.053, 0.127, 0.241, 0.382, 0.513, 0.642, 0.752, 0.831, 0.903, 0.943, 0.975, 0.999]
          B.tint[n * 4 + 3] = 13 + (j + k * 5 + 0.05 + 0.9 * along[column]) / 32
          map.push({ n, a, b, f, amount: k ? 0 : j / 4 })
        }
      }
    }
}
// The authored blink closes a reference face. On a particular face
// the upper tarsal edge should just meet the rising lower lid. An
// extra millimetre provides an overlap when squinting.
export function closeLids(g, shape) {
  const {
    position: p,
    lidDelta: blink,
    smileDelta: smile,
    browDelta: brow,
    partDelta: speech,
  } = g.attributes
  const lid = blink.array,
    cheek = smile.array
  for (let i = shape.begin; i < shape.begin + shape.coord.length / 2; i++) {
    const x = Math.abs(p.getX(i)),
      y = p.getY(i),
      z = p.getZ(i)
    if (x < 0.016 || x > 0.049 || y < 0.107 || y > 0.139 || z < 0.084) continue
    const eye = shape.orbits[+(p.getX(i) > 0)]
    const f = clamp(1 - ((x - 0.0315) / 0.0132) ** 2, 0, 1)
    const bottom = eye.sample(x, false)[0]
    const h = y - bottom
    if (h < 0.00104 && h > -0.009 && lid[i * 3 + 1] >= -1) {
      const influence = f * clamp(1 + Math.min(h, 0) / 0.009, 0, 1) * clamp((z - 0.086) * 118, 0, 1)
      lid[i * 3 + 1] += Math.round(5 * influence)
      cheek[i * 3 + 1] += Math.round(7 * influence)
    } else if (lid[3 * i + 1] < -11) {
      const at = eye.sample(Math.abs(p.getX(i) + 0.0001 * lid[3 * i]), false)[0]
      const floor = at - 0.00171 + 0.00091 * f
      const d = Math.min(-1, Math.floor(1e4 * (floor - y)))
      lid[i * 3 + 1] = Math.max(lid[i * 3 + 1], d)
    }
  }
  if (!shape.lashes) return
  for (let { n, a, b, f, amount } of shape.lashes) {
    for (let channel of [blink, smile, brow, speech]) {
      const attr = channel.array
      for (let i = 0; i < 3; ++i)
        attr[3 * n + i] = Math.round(attr[3 * a + i] * (1 - f) + attr[3 * b + i] * f)
    }
    // Rotate the curl downwards along with the upper lid.
    const m = amount * clamp(-lid[3 * n + 1] / 86, 0, 1)
    lid[3 * n + 1] = Math.max(-127, lid[3 * n + 1] - Math.round(m * 23))
    lid[3 * n + 2] += Math.round(m * 8)
  }
}
