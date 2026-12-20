// The long gallery sits on the middle axis of Citrine. Positive
// local Z goes out to the road. The opposite gate faces the ferries.
import { quay, harbour } from './book.js'
const { PI } = Math
export const citrine = { x: -7, z: -49.5 }
export const roof = { rise: 6.591, shoulder: 8.713, inner: 10.482, outer: 20.756, edge: 5.377, bay: 8.761 }
const ridge = Math.cos(Math.PI * 0.368) * roof.inner
const pitch = (roof.shoulder - 0.316 - roof.edge - 0.097) / (roof.outer + 0.956 - roof.inner)
// Evaluate the curved monitor and the two tiled roofs from the same
// drawing for both sound occlusion and falling rain. Leave the central
// skylight open all the way to the mosaic.
export function inArcade(p) {
  if (p.y > quay + roof.shoulder + roof.rise) return false
  const x = Math.abs(p.x - harbour.x - citrine.x),
    z = Math.abs(p.z - harbour.z - citrine.z)
  const wing = x > roof.inner
  if (z > roof.bay * 2 + (wing ? 0.643 : 0.26) || x > roof.outer + 0.956 || x < ridge) return false
  const level = wing
    ? roof.shoulder - 0.316 - (x - roof.inner) * pitch
    : roof.shoulder + roof.rise * Math.sqrt(Math.max(0, 1 - (x / roof.inner) ** 2))
  return p.y < level + quay
}
export const dryArcade = `
  bool underMarket(vec3 p) {
    vec2 d=abs(p.xz-vec2(${(harbour.x + citrine.x).toFixed(3)},${(harbour.z + citrine.z).toFixed(3)}));
    if(d.x>${roof.outer + 0.956}||d.y>${roof.bay * 2 + 0.643}||d.x<${ridge})return false;
    if(d.x>${roof.inner})return p.y<${quay + roof.shoulder - 0.316}-(d.x-${roof.inner})*${pitch};
    return d.y<=${roof.bay * 2 + 0.26} && p.y<${quay + roof.shoulder}+${roof.rise}*sqrt(max(0.,1.-d.x*d.x/${roof.inner * roof.inner}));
  }`
export const fruit = [
  0xd56e29, 0xe39c2d, 0x9c2943, 0xa04224, 0x1d695e, 0x45824b, 0xa0352b, 0xdf892b, 0x28667b, 0xa32b4d,
  0xcf6743, 0x638237, 0xb42b27, 0x2d6454, 0xc36028, 0x436f9e,
]
export function tables({ pose, block, chair, tree, lamp, bollard }) {
  const court = pose(citrine.x, quay, citrine.z)
  const { inner, outer, bay, shoulder, edge } = roof
  const stands = [],
    posts = [],
    ribs = [],
    low = [],
    high = [],
    strings = [],
    ends = [],
    pots = []
  const place = (x, z, a = 0, c = 0xffffff, i = 0, y = 0) =>
    pose(court.x + x, quay + y, court.z + z, a, c, i)
  for (let j = -2; j <= 2; j++) {
    const z = j * bay
    const line = place(0, z, 0, 0xffffff, j + 2)
    ribs.push(line)
    if (j !== 2) strings.push(place(0, z + bay * 0.5, 0, 0xffffff, j + 2))
    for (let s of [-1, 1]) {
      const wall = place(s * inner, z, 0, 0xffffff, posts.length)
      posts.push(wall)
      high.push(wall)
      const corner = place(s * outer, z, 0, 0xffffff, posts.length)
      posts.push(corner)
      low.push(corner)
      block(wall.x, wall.z, 0.436, 0.436, shoulder, true)
      block(corner.x, corner.z, 0.398, 0.398, edge, true)
    }
  }
  for (let j = 0; j < 4; j++) {
    // Sixteen colour-keyed merchants. Uprights lie inside the counter
    // footprint. Visitors can cross the hall at the five pairs of gates.
    const z = bay * (j - 1.5)
    for (let k = 0; k < 4; k++) {
      const s = k < 2 ? -1 : 1
      const outer = k === 0 || k === 3
      const index = [0, 1, 7, 2, 9, 13, 11, 10, 4, 12, 8, 3, 14, 5, 6, 15][4 * j + k]
      const stand = place(s * (outer ? 17.127 : 6.674), z, -s * PI * 0.5, fruit[index], 48 + index)
      stand.number = index
      stand.outside = outer
      stand.row = j
      stands.push(stand)
      block(stand.x, stand.z, 1.997, 3.434, 3.674)
    }
  }
  // Four trees mark each forecourt. Neither ferry steps nor the public
  // benches stand on the promenade or the crosswalks.
  for (let s of [-1, 1]) {
    ends.push(place(0, 2 * bay * s, s > 0 ? 0 : PI))
    for (let j of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const x = (i ? 19.031 : 8.761) * j
        const p = place(x, s * 22.837, 0, 0x8a4c35, pots.length)
        pots.push(p)
        block(p.x, p.z, 1.315, 1.315, 0.826, true)
        tree(p.x, p.z, 7.2 + i * 1.03 + s * 0.459 + j * 0.581, i ? 0 : 3)
      }
      chair(court.x + j * 13.878, court.z + s * 22.817, s > 0 ? 0 : PI)
      lamp(court.x + j * 5.618, court.z + s * 21.244, s > 0 ? 0 : PI)
    }
  }
  for (let i = 0; i < 4; i++) {
    const p = place(-33.284, 6.124 + i * 5.074, -PI * 0.5)
    bollard(p.x, p.z, p.a, i)
    if (i === 1 || i === 2) lamp(p.x + 0.836, p.z + 2.74, PI * 0.5)
  }
  return { court, stands, posts, ribs, low, high, strings, ends, pots }
}

// The counters have opal lamps suspended from the valances. Aim the key
// at the nearest row. A rim from the back shelves outlines dark hair.
export const arcadeLight = `
  {
    vec3 row=local-vec3(${(harbour.x + citrine.x).toFixed(3)},${quay},${(harbour.z + citrine.z).toFixed(3)});
    if(abs(row.z)<23.&&abs(row.x)<24.&&row.y<4.){
      float space=1.-smoothstep(17.,23.,abs(row.z));
      float reach=1.-smoothstep(18.,24.,abs(row.x));
      float side=sign(row.x);
      float gap=min(abs(abs(row.x)-16.585),abs(abs(row.x)-6.09));
      float vendor=1.-smoothstep(.86,2.953,gap);
      vec3 high=normalize(vec3(-side,.563,.416));
      vec3 fill=normalize(vec3(side,.281,-.91));
      vec3 down=vec3(1.,.851,.673)*max(.0,.106+.894*dot(n,high));
      vec3 rim=vec3(.648,.774,.983)*max(.0,dot(n,fill));
      float flash=pow(max(.0,dot(normalize(high+view),n)),31.);
      float dusk=1.-day;
      vec3 lamp=c*(vec3(.176,.153,.126)*(.38+.131*n.y)+.86*down+.58*rim);
      lamp+=(.046+gloss*.625)*flash*vec3(1.,.881,.712)+.047*sheen*rim;
      float edge=space*reach;
      float fade=smoothstep(.016,1.041,row.y);
      colour+=edge*((.31+.65*vendor)*(.751+.29*dusk)*lamp*fade
                    +c*vec3(.927,.769,.543)*(.085+.428*dusk));
    }
  }`
