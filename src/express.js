// Electric intercity sets. All four lines use the same shell geometry.
// A continuous cross section runs over the roof and into each streamlined end.
const paint = 0xe2e5df,
  seal = 0x16222a,
  copper = 0xbe5128,
  tan = 0xe9a15b,
  sill = 0x43545c,
  alloy = 0x9eadaf,
  steel = 0x697578,
  warm = 0xffe2ab
const profile = [
  [0, 0.98, seal],
  [4.97, 0.98, seal],
  [5.42, 1.09, sill],
  [5.92, 1.33, sill],
  [6.48, 1.87, steel],
  [6.85, 2.27, steel],
  [7.06, 2.99, alloy],
  [7.14, 3.31, paint],
  [7.17, 3.48, copper],
  [7.19, 5.32, tan],
  [7.19, 5.54, paint],
  [7.21, 5.96, seal],
  [7.215, 6.23, sill, 80],
  [7.216, 8.24, sill, 80],
  [7.177, 9.32, sill, 80],
  [7.055, 10.07, seal],
  [6.89, 10.49, paint],
  [6.54, 11.08, paint],
  [6.08, 11.52, paint],
  [5.68, 11.78, paint],
  [5.08, 11.96, alloy],
  [4.22, 12.08, steel],
  [0, 12.08, steel],
]
const windscreen = 80,
  enamel = 79
const bodyLength = 37.77
export function setPoint(f, j, s, dir) {
  const [z, y] = profile[j]
  // Drop the canopy first, then wrap the flanks into a much smaller prow.
  const t = f * f * (3 - 2 * f)
  const cap = 1 - 0.637 * t
  const across = 1 - 0.114 * t - 0.236 * Math.pow(f, 2.31) - 0.461 * Math.pow(f, 9.71)
  const x = bodyLength * 0.5 + f * 17.38
  const height = cap * y + 0.985 * t + 0.662 * t * (1 - z / 7.22)
  return [dir * x, height, s * z * across]
}
export function rollingStock(B, index) {
  const end = index === 0 ? 1 : index === 8 ? -1 : 0
  const half = bodyLength * 0.5
  B.origin(-39 * index, 1049, 23)
  const sidePt = (s, j, k) => [k * half, profile[j][1], s * profile[j][0]]
  for (let s of [-1, 1]) {
    for (let j = 0; j < profile.length - 1; j++) {
      let [z, y, col, m = enamel] = profile[j],
        [v, h] = profile[j + 1]
      const angle = Math.atan2(h - y, v - z)
      const shade = 0.837 - 0.29 * Math.cos(angle) + 0.052 * s * Math.sin(angle)
      B.quad(
        sidePt(s, j, -1),
        sidePt(s, j, 1),
        sidePt(s, j + 1, 1),
        sidePt(s, j + 1, -1),
        col,
        m,
        bodyLength,
        Math.hypot(h - y, z - v),
        shade,
      )
      for (let d of [-1, 1]) {
        if (d === end) continue
        B.quad(
          sidePt(s, j, d),
          sidePt(s, j + 1, d),
          [d * half, h, 0],
          [d * half, y, 0],
          sill,
          15,
          6,
          h - y,
          0.731,
        )
      }
    }
    if (end) prow(B, end, s)
    B.box(0, 6.145, s * 7.245, 36.91, 0.077, 0.067, 0x9bced4, 7)
    B.box(0, 3.107, s * 7.161, 36.73, 0.086, 0.11, sill, 15)
    B.box(0, 11.965, s * 5.21, 36.68, 0.156, 0.18, seal)
    B.box(0, 12.041, s * 5.21, 36.67, 0.089, 0.174, alloy, 79)
    for (let i = -3; i <= 3; i++) {
      const x = i * 3.82
      B.box(x, 7.83, s * 7.231, 0.188, 3.428, 0.097, seal)
      B.beam([x, 9.54, s * 7.211], [x, 10.357, s * 7.023], 0.196, seal)
      B.box(x, 7.84, s * 7.292, 0.067, 3.284, 0.028, steel, 79)
      B.box(x, 9.898, s * 7.157, 3.66, 0.12, 0.047, 0x839693)
    }
    for (let a of [-1, 1]) {
      const x = a * 14.614
      B.box(x, 6.677, s * 7.226, 3.962, 7.58, 0.111, sill)
      B.box(x, 6.711, s * 7.269, 3.814, 7.463, 0.094, paint, enamel)
      B.box(x, 8.28, s * 7.317, 3.185, 3.301, 0.076, seal)
      B.box(x, 8.28, s * 7.351, 2.952, 3.126, 0.056, sill, windscreen)
      B.box(x, 6.711, s * 7.393, 0.053, 7.451, 0.046, sill)
      B.box(x, 3.101, s * 7.378, 4.034, 0.15, 0.199, sill)
      B.box(x, 3.178, s * 7.429, 3.921, 0.079, 0.141, warm, 7)
      B.box(x - 0.968, 5.764, s * 7.36, 0.229, 0.137, 0.12, 0xb68349, 7)
      B.box(x + a * 2.428, 8.264, s * 7.216, 0.715, 3.71, 0.116, seal)
      B.box(x + a * 2.428, 6.78, s * 7.283, 0.427, 0.148, 0.021, 0xfdda82, 7)
      B.box(x + a * 2.428, 7.11, s * 7.283, 0.427, 0.148, 0.021, 0x8bc7b7, 7)
      // Covered wheelsets and side access panels.
      B.box(a * 11.705, 1.37, s * 5.864, 8.77, 1.39, 0.876, seal)
      for (let b of [-1, 1]) {
        const sh = a * 11.705 + b * 2.947
        B.box(sh, 1.29, s * 6.29, 1.881, 1.16, 0.186, sill)
        B.box(sh, 1.28, s * 6.417, 1.139, 0.77, 0.172, steel, enamel)
        B.box(sh, 1.28, s * 6.508, 0.724, 0.373, 0.076, sill)
      }
      B.box(a * 5.37, 2.28, s * 6.853, 6.747, 0.427, 0.27, sill)
      for (let i = -3; i <= 3; i++) B.box(a * 5.37 + i * 0.916, 2.32, s * 7.01, 0.764, 0.24, 0.088, steel)
      B.box(a * 17.33, 4.34, s * 7.229, 0.062, 1.796, 0.02, 0x894435)
    }
    // A high contrast transfer in the band below the panoramic windows.
    const label = (u, v) => [s * u, 4.419 + v * 0.821, s * 7.225]
    B.quad(label(-3.29, -1), label(3.29, -1), label(3.29, 1), label(-3.29, 1), 0xffffff, 21)
    B.box(0, 1.246, s * 4.483, 36.7, 1.83, 1.23, seal)
    B.box(0, 2.417, s * 6.915, 2.716, 0.163, 0.16, warm, 7)
    // Recessed cooling plenums, intake fins and ceramic fairings.
    const x = s * 9.43
    B.box(x, 12.12, 0, 10.23, 0.206, 7.217, sill)
    B.box(x, 12.256, 0, 9.791, 0.233, 6.823, seal)
    for (let j = -9; j <= 9; j++) B.box(x + j * 0.505, 12.415, 0, 0.214, 0.217, 6.331, steel, enamel)
    B.box(x, 12.528, 0, 9.745, 0.077, 0.147, alloy, enamel)
    B.box(0, 12.169, s * 3.927, 34.67, 0.122, 0.167, alloy, enamel)
  }
  B.box(0, 12.226, 0, 6.618, 0.32, 7.24, alloy, enamel)
  B.box(0.33, 12.5, 0, 4.81, 0.457, 5.282, paint, enamel)
  B.box(-0.313, 12.86, 0, 1.21, 0.254, 1.405, sill)
  B.tube(-0.313, 12.881, 0, 0.474, 0.26, alloy, enamel, 12, 0.37)
  if (index > 0) {
    B.box(19.478, 5.77, 0, 1.558, 8.737, 10.293, seal)
    for (let j = -2; j <= 2; j++) {
      B.box(19.49 + j * 0.213, 6.44, 0, 0.137, 8.771, 11.781, sill)
    }
  }
}

function prow(B, end, s) {
  const prof = profile.length - 1
  const p = (f, j) => setPoint(f, j, s, end)
  for (let i = 0; i < 18; i++) {
    const a = i / 18,
      b = (i + 1) / 18
    for (let j = 0; j < prof; j++) {
      const [z, y, col, m = enamel] = profile[j],
        [v, h] = profile[j + 1]
      const angle = Math.atan2(h - y, v - z)
      const shade = 0.837 - 0.29 * Math.cos(angle) + 0.052 * s * Math.sin(angle)
      const dark = a < 0.277 && j >= 11 && j < 16
      const pane = a < 0.379 && j >= 17 && j <= 21
      const mask = a < 0.396 && j >= 15 && j <= 17
      const trim = a >= 0.808 && j >= 8 && j <= 11
      const colour = pane || dark ? sill : mask || trim ? seal : col
      const type = dark || pane ? windscreen : enamel
      B.quad(
        p(a, j),
        p(b, j),
        p(b, j + 1),
        p(a, j + 1),
        colour,
        type,
        0.966,
        Math.hypot(z - v, h - y),
        shade,
      )
      if (i === 17) {
        const l = p(1, j),
          r = p(1, j + 1)
        B.quad(l, r, [r[0], r[1], 0], [l[0], l[1], 0], j < 10 ? sill : paint, enamel, 1.7, 0.673)
      }
    }
    const line = (j, w, c, m = enamel) => B.beam(p(a, j), p(b, j), w, c, m)
    if (i < 7) {
      line(17, 0.236, paint)
      line(21, 0.126, seal)
      if (s === 1) line(22, 0.121, seal)
      if (i === 6 || i === 0 || i === 3)
        for (let j = 17; j < prof; j++) B.beam(p(a, j), p(a, j + 1), 0.194, seal)
    }
    if (i === 4 || i === 1) for (let j = 12; j < 16; j++) B.beam(p(a, j), p(a, j + 1), 0.22, seal)
    line(8, 0.083, seal)
    line(6, 0.177, sill)
    line(20, 0.106, alloy)
    if (i >= 10 && i <= 16) line(13, 0.203, end === 1 ? 0xb6dbfd : 0xce3331, 7)
    if (i >= 14 && i <= 17) line(9, 0.227, end === 1 ? 0xffefe3 : 0xfe3526, 7)
  }
  const tip = bodyLength * 0.5 + 17.36
  if (s > 0) B.box(end * tip, 2.861, 0, 0.097, 0.608, 2.37, seal)
  if (s > 0) B.box(end * tip, 2.578, 0, 0.21, 0.206, 2.5, sill)
  B.box(end * (tip + 0.041), 3.58, s * 0.771, 0.131, 0.277, 0.682, end === 1 ? warm : 0xf02812, 7)
  if (s > 0) B.box(end * (tip + 0.059), 1.881, 0, 0.133, 0.273, 2.641, seal)
}

export const trainFinish = `
 if(m==79.||m==80.){
   vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
   vec3 dir=normalize(vPos);
   vec3 ref=reflect(dir,n);
   vec3 sky=air(ref);
   float edge=pow(1.-clamp(abs(dot(n,dir)),0.,1.),3.);
   float cloud=noise(13.*ref.xz+.41*ref.y);
   float terrainPanes=noise(6.21*ref.xy);
   float glint=pow(max(.0,dot(ref,sun)),114.);
   vec3 earth=mix(vec3(.145,.247,.166),vec3(.561,.534,.308),terrainPanes);
   vec3 env=mix(earth,sky,smoothstep(-.18,.32,ref.y+.21*terrainPanes));
   env=mix(env,vec3(.89,.92,.983),smoothstep(.49,.84,cloud)*.61);
   if(m==79.){
      float grain=.947+.061*noise(st*vec2(.71,4.));
      c=mix(c*grain,env,.08+.31*edge)+.427*glint;
   }else{
      float rail=.5+.5*cos(ref.x*39.+9.*ref.y);
      float shade=pow(max(0.,n.y),.53);
      vec3 layer=mix(vec3(.066,.115,.126),vec3(.117,.198,.281),shade);
      c=mix(layer,env,(.363+.322*edge)*(.838+rail*.193))+.697*glint;
      emission+=vec3(.83,.56,.27)*(.311+.183*rail)*(1.-day);
   }
 }
`
