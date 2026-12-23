// The head atlas gives both lips a shared, ordered edge with the
// inside of the mouth. Fit the bite to three landmarks on that edge.
// The central incisors sit behind the upper lip. The lower arch and
// tongue descend with the jaw, a few millimetres further back.
import { hash } from '../../land.js'
export function bite(B, id) {
  const base = B.motion.begin * 3
  const at = (i, k) => B.pos[base + i * 3 + k]
  const z = at(550, 2)
  const opening = (at(550, 1) + at(558, 1)) * 0.5
  const w = Math.abs(at(530, 0))
  const size = 0.917 + 0.042 * hash(id, 4, 983) + 0.061 * Math.min(1.6, w / 0.024)
  const curve = (z - at(530, 2)) / (w * w)
  const sides = 8
  const uv = []
  B.motion.layers.push({ begin: B.pos.length / 3, uv })
  function tooth(side, j, low) {
    const half = (low ? [0.00278, 0.00286, 0.00322] : [0.00407, 0.00332, 0.00354])[j] * size
    const x0 = side * size * (low ? [0.002846, 0.00861, 0.014821] : [0.004156, 0.011651, 0.018616])[j]
    const seed = hash(id, side * 9 + j, low ? 222 : 585)
    const root = z - 0.00779 - (low ? 0.00224 : 0) + 0.000316 * (seed - 0.5)
    const line =
      opening +
      (low ? -0.00161 : 0.00063) +
      0.00051 * (seed - 0.5) +
      (low ? -1 : 1) * [0, 0.000604, 0.000115][j]
    const sign = low ? -1 : 1
    const material = low ? 6.177 : 6.047
    const start = B.pos.length / 3
    // Turn a chamfer around the lit edge before returning into the gum.
    let row = 0
    for (const [offset, span, depth, tone] of [
      [-0.00008, 0.609, 0.44, 0.804],
      [0.000172, 0.941, 0.83, 1.04],
      [0.00149, 1, 0.969, 1.03],
      [0.00459, 0.972, 1, 0.776],
      [0.008, 0.824, 0.811, 0.377],
    ]) {
      for (let i = 0; i < sides; i++) {
        const a = ((i + 0.5) * Math.PI * 2) / sides
        const fair = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.561)
        const u = fair(Math.sin(a))
        const x = x0 + u * half * span * 1.061
        uv.push(Math.round(32767.5 * (u + 1)), Math.round((65535 * (offset + 0.00008)) / 0.00808))
        const y = line + sign * (offset + 0.000143 * (u * u + 0.374 * u * side))
        const front = root + 0.00283 * depth * fair(Math.cos(a)) - curve * x * x * 0.834
        const k = B.vertex(x, y, front, 0xf2e3c6, material, tone * (1 - 0.106 * j) * (0.923 + 0.096 * seed))
        if (!row) continue
        const q = k + (i === sides - 1 ? 1 - sides : 1)
        if (sign === 1) B.index.push(k - sides, q - sides, k, q - sides, q, k)
        else B.index.push(k - sides, k, q - sides, q - sides, k, q)
      }
      row++
    }
    for (let i = 1; i < sides - 1; i++) {
      if (sign === 1) B.index.push(start, start + i + 1, start + i)
      else B.index.push(start, start + i, start + i + 1)
    }
  }
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) for (let a = 0; a < 2; a++) tooth(side, i, a)
  B.ellipse(0, opening - 0.0076, z - 0.022, 0.0187, 0.0067, 0.0146, 0xa05053, 6.265, 14, 7)
}
export const enunciate = `
 else if(id==6.){
   if(code>6.1){
     p.y-=.00448*expression.z;
     p.z-=.00085*expression.z;
   }
   if(code>6.2)p.y+=.00148*sin(expression.y*3.147+expression.z*6.384);
 }
`
export const enamel = `
      else if(id==6.){
        float part=smoothstep(.038,.956,expression.z+.269*expression.y);
        float falloff=1.-.753*smoothstep(.0051,.021,abs(restPoint.x));
        float lower=step(6.1,materialTint.w);
        float enamel=1.-step(6.2,materialTint.w);
        float exposed=(.102+.938*part)*(.981-.218*lower);
        float visible=max(.027,exposed)*falloff;
        float u=2.*portraitUV.x-1.,v=portraitUV.y;
        // Ivory is warmer at the neck. Along the biting edge the
        // dentin falls away and the enamel transmits part of the light.
        float edge=smoothstep(.674,1.,abs(u));
        float shadow=smoothstep(.206,.688,v);
        float clear=1.-smoothstep(.015,.201,v);
        float glint=exp(-65.*pow(abs(u-.233+restPoint.x*6.4),2.));
        vec3 dentin=mix(vec3(1.067,1.051,1.096),vec3(.779,.642,.509),shadow);
        dentin*=1.-.307*edge-.269*shadow-.131*clear;
        dentin+=vec3(.024,.039,.081)*clear+vec3(.094,.096,.112)*glint*(1.-shadow);
        vec3 soft=vec3(.717,.438,.421)*(.682+.393*max(.0,n.y));
        c*=visible*mix(soft,dentin,enamel);
        gloss=.182*enamel*visible*(1.-.731*edge);
        directLight*=.413;
      }
`

// At the lip and eyelid seams the topology splits. Name the small
// disconnected islands once, independent of expression, proportions
// and pose. Their U coordinate is zero (no albedo) so V is available.
let lining
export function linings({ indices, count }) {
  if (lining) return lining
  const group = Int32Array.from({ length: count }, (_, i) => i)
  const root = (k) => {
    while (group[k] !== k) k = group[k] = group[group[k]]
    return k
  }
  for (let j = 0; j < indices.length; j += 3) {
    const a = root(indices[j])
    group[root(indices[j + 1])] = a
    group[root(indices[j + 2])] = a
  }
  const mouth = root(547),
    left = root(1182),
    right = root(3402)
  lining = Uint16Array.from({ length: count }, (_, i) => {
    const k = root(i)
    return k === mouth ? 65535 : k === left || k === right ? 32768 : 0
  })
  return lining
}
