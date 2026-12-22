// One page of metal type for every arcade, from the same sampler used
// by house numbers and bill posters. The worker only needs the advances
// and the station name. The browser paints all 256 punches once.
export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&.'
const widths = [
  0.978, 0.871, 0.927, 0.951, 0.818, 0.772, 0.998, 0.968, 0.411, 0.634, 0.931, 0.741, 1.193, 0.968, 0.989,
  0.826, 0.995, 0.91, 0.826, 0.881, 0.931, 0.954, 1.337, 0.933, 0.949, 0.841, 0.756, 0.782, 0.702, 0.792,
  0.702, 0.476, 0.772, 0.743, 0.337, 0.429, 0.764, 0.351, 1.147, 0.773, 0.742, 0.783, 0.767, 0.521, 0.639,
  0.473, 0.756, 0.705, 1.032, 0.721, 0.717, 0.648, 0.757, 0.643, 0.734, 0.742, 0.722, 0.733, 0.742, 0.736,
  0.742, 0.741, 1.037, 0.339,
]
const fonts = [
  'bold 65px Georgia, "Times New Roman", serif',
  'bold 62px Arial, "Liberation Sans", sans-serif',
  'italic bold 65px Georgia, "Times New Roman",serif',
  'bold 63px Trebuchet MS, Verdana, "DejaVu Sans",sans-serif',
]
export function cast(g) {
  g.save()
  g.fillStyle = 'white'
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.letterSpacing = '0px'
  // Keep the optical baseline and descenders of the installed font.
  for (let f = 0; f < 4; f++) {
    g.font = fonts[f]
    const cap = g.measureText('H').actualBoundingBoxAscent
    for (let k = 0; k < 64; k++) {
      const index = f * 64 + k
      const a = alphabet[k]
      const m = g.measureText(a)
      const ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
      if (!(ink > 0 && cap > 0)) continue
      g.save()
      g.translate((index % 32) * 64 + 32, 512 + (index >> 5) * 64 + 47)
      const body = k === 63 ? 38 : 53
      g.scale(body / ink, 37 / cap)
      g.fillText(a, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * 0.5, 0)
      g.restore()
    }
  }
  g.restore()
}
const { max, min, cos, sin } = Math
const glyph = new Int16Array(128).fill(-1)
for (let k = 0; k < alphabet.length; k++) glyph[alphabet.charCodeAt(k)] = k
const advance = (id, gap) => (id < 0 ? 0.423 : widths[id] + gap)
export function transfer(B, p, text, y, wide, tall, offset, face, gap, paint, tag) {
  let natural = 0
  for (let i = 0; i < text.length; i++) natural += advance(glyph[text.charCodeAt(i)], gap)
  const scale = min(tall, wide / natural)
  const height = min(tall, scale * 1.293)
  const width = natural * scale
  let u = -width * 0.5
  for (let i = 0; i < text.length; i++) {
    const id = glyph[text.charCodeAt(i)]
    const length = advance(id, gap) * scale
    if (id >= 0) {
      const tile = face * 64 + id
      const x = u + gap * 0.5 * scale,
        z = u + length - gap * 0.5 * scale
      const lower = y - height * 0.906,
        upper = y + height * 0.77
      const last = B.st?.length || 0
      B.quad(p(x, lower, offset), p(z, lower, offset), p(z, upper, offset), p(x, upper, offset), paint, tag)
      if (B.st?.length > last) {
        const s = (tile % 32) / 32,
          t = 0.25 + (tile >> 5) / 32
        const a = s + 0.00073,
          b = s + 0.03052,
          c = t + 0.00073,
          d = t + 0.03052
        B.st[last] = B.st[last + 6] = a
        B.st[last + 2] = B.st[last + 4] = b
        B.st[last + 1] = B.st[last + 3] = d
        B.st[last + 5] = B.st[last + 7] = c
      }
    }
    u += length
  }
  return width
}
const inks = [0x2e383b, 0x273339, 0x253f3c, 0x773526, 0x5a2933, 0x2b3549, 0x494834, 0x293c43]
const cream = [0xebdfc6, 0xd9d9c7, 0xe5d2ad, 0xefddc7, 0xc9cdbb, 0xe1d0ac]
const trim = [0xcca658, 0xf0e4cc, 0xd6b98e, 0x324042]
function stack(card) {
  const style = (card.code >>> 5) % 9
  return (
    !card.original && (style === 0 || style === 3 || style === 4 || style === 8 || card.name.length >= 20)
  )
}
export function signSpan(card, w, h) {
  const length = stack(card)
    ? max(1.172 * card.brand.length, 0.743 * card.trade.length) * 0.263
    : card.name.length * 0.269
  return min(w - 0.753, max(h * 4.178, min(7.438, length + 0.816)))
}
// Composed lettering follows the same standard at the front
// entrance and on the side where a sign turns around a corner.
export function enamelBoard(B, card, x, y, z, w, h, yaw, colour, compact = false) {
  const { name, brand, trade, code } = card
  const a = cos(yaw),
    b = sin(yaw)
  const p = (u, v, d = 0) => [x + a * u + b * d, y + v, z + a * d - b * u]
  const box = (left, bot, right, top, d, paint, tag = 914) =>
    B.quad(p(left, bot, d), p(right, bot, d), p(right, top, d), p(left, top, d), paint, tag)
  const style = (code >>> 5) % 9
  const bright = style === 1 || style === 7
  const hue = bright ? cream[code % cream.length] : code & 8 ? colour : inks[(code >>> 8) & 7]
  const type = bright ? 3 : (code >>> 4) % 3
  const gold = trim[type]
  const inset = style === 4 || style === 5
  const capitals = style === 0 || style === 2 || style === 4 || style === 6 || style === 7
  const face = style === 0 || style === 5 ? 0 : style === 3 ? 2 : style === 6 || style === 7 ? 3 : 1
  const gap = style === 0 || style === 7 ? 0.147 : capitals ? 0.081 : 0.018
  const pair = !compact && h > 0.482 && stack(card)
  const l = w * 0.5,
    t = h * 0.5
  box(-l, -t, l, t, 0, hue)
  const stamp = 915 + type
  const title = pair ? brand : name
  const insetY = pair ? 0.139 * h : 0.017 * h
  const width = transfer(
    B,
    p,
    capitals ? title.toUpperCase() : title,
    insetY,
    0.89 * w,
    pair ? h * 0.334 : h * 0.479,
    0.009,
    face,
    gap,
    hue,
    stamp,
  )
  if (pair) {
    const family = trade.toUpperCase()
    const length = transfer(B, p, family, -0.241 * h, 0.874 * w, 0.172 * h, 0.011, 1, 0.177, hue, stamp)
    if (length < w * 0.611) {
      const reach = min(w * 0.382, max(width * 0.461, length * 0.571 + 0.143))
      if (reach > length * 0.5 + 0.109) {
        box(-reach, -h * 0.25, -length * 0.5 - 0.077, -h * 0.231, 0.014, gold)
        box(length * 0.5 + 0.077, -h * 0.25, reach, -h * 0.231, 0.014, gold)
      }
    }
  }
  if (compact) return
  const edge = min(0.068, t * 0.13),
    rule = h * (style === 2 ? 0.029 : 0.016)
  if (style !== 6 && style !== 8) {
    for (let i of [-1, 1]) {
      const top = i * (t - edge)
      box(-l + edge, top - rule * 0.5, l - edge, top + rule * 0.5, 0.017, gold)
      if (style !== 1 && style !== 3) {
        const side = i * (l - edge)
        box(side - rule * 0.5, -t + edge, side + rule * 0.5, t - edge, 0.016, gold)
      }
      if (inset) {
        const y = i * (t - edge - 2.51 * rule)
        box(-l + edge + 0.027, y - rule * 0.391, l - edge - 0.027, y + rule * 0.391, 0.017, gold)
      }
    }
  }
  if (pair && width < w * 0.641 && code & 4) {
    const span = w * 0.5 - width * 0.5
    const r = min(0.063, span * 0.211, h * 0.084)
    for (const side of [-1, 1]) {
      const s = side * (l - span * 0.492)
      const y = t * 0.193
      B.quad(p(s - r, y, 0.021), p(s, y - r, 0.021), p(s + r, y, 0.021), p(s, y + r, 0.021), gold, 914)
      for (const sign of [-1, 1]) {
        const x = s + sign * r * 1.916
        box(x - r * 0.361, y - r * 0.117, x + r * 0.361, y + r * 0.117, 0.021, gold)
      }
    }
  }
  if (width < 0.694 * w && !pair && style !== 1) {
    const r = min(0.076, h * 0.087)
    for (let k of [-1, 1]) {
      const x = k * (l - 0.163 * w * 0.5)
      B.quad(p(x - r, 0, 0.021), p(x, -r, 0.021), p(x + r, 0, 0.021), p(x, r, 0.021), gold, 914)
    }
  }
}
export const paintedLetters = `
if(m>=914.&&m<919.){
  float dust=noise((place.xz+vec2(.0,place.y))*81.);
  float coat=.944+.106*dust+.032*sin(place.y*13.);
  c*=coat;
  glow+=c*(1.-day)*.063;
  if(m>914.){
    float ink=texture2D(plateType,uv).r;
    float foot=texture2D(plateType,uv+vec2(-.000689,-.000742)).r;
    // Only the actual impression stands proud of the enamel. The
    // rest of the sort must not stamp a rectangular lip into SSAO.
    if(max(ink,.71*foot)<.071)discard;
    vec3 paint=m==918.?vec3(.104,.165,.177):m==917.?vec3(1.,.884,.721):m==916.?vec3(.976,.962,.884):vec3(.934,.741,.414);
    float fade=1.-smoothstep(38.,89.,length(vPos));
    float ridge=clamp(abs(ink-foot)*1.277,.0,1.)*fade;
    c=mix(c*(1.-.30*ridge),paint*(coat+.107*ridge),ink);
    float light=(1.-day)*(.347+.016*dust);
    glow+=c*light*(m<918.?1.673:.214)*ink;
  }
}
`
