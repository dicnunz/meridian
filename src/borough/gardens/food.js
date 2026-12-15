import { BufferAttribute, BufferGeometry } from 'three'
import { library, harvestRecords, propNames } from '../../props.js'
import { marketModels } from '../../market.js'
import { shader } from '../../render.js'
import { packFair } from './packing.js'
import { repeat } from '../repeat.js'
import { unit } from '../roadside.js'
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
const scanVary = `
centroid varying vec3 fruitPoint,fruitNormal;
centroid varying vec2 fruitUV;
centroid varying vec3 season;
`
const fruitVertex =
  streetProjection +
  scanVary +
  `
attribute vec4 siting,stretch,detail;
void main(){
   float s=sin(siting.w),c=cos(siting.w);
   mat2 turn=mat2(c,-s,s,c);
   vec3 p=position*stretch.xyz;
   p.xz=turn*p.xz;
   fruitPoint=p+siting.xyz;
   if(!casting){
     fruitNormal=normal;
     fruitNormal.xz=turn*normal.xz;
     float h=position.y/max(.001,detail.z);
     season=vec3(h,detail.xy);
   }
   fruitUV=uv;
   streetscape(modelMatrix[3].xyz-eye+fruitPoint);
}
`
const lookup = `
uniform sampler2D bushels,things;
vec3 item(){
  #ifdef HARVEST
    vec4 c=texture2D(bushels,fruitUV);
  #else
    vec4 c=texture2D(things,fruitUV);
  #endif
  if(c.a<.372)discard;
  return c.rgb;
}
`
const fruitSurface = `
void main(){
   vec3 base=item();
   base+=.071*sqrt(max(base,vec3(0.)))+.094*vec3(1.,.961,.877)*smoothstep(.0,.219,dot(base,vec3(.43,.4,.23)));
   float d=length(vPos);
   vec3 I=vPos/max(d,.001);
   vec3 N=normalize(fruitNormal);
   if(dot(N,I)>.0)N=-N;
   float fill=.723+.356*smoothstep(.0,.55,season.x);
   float lighting=streetShade(fruitPoint,N,d);
   float dark=1.-smoothstep(.079,.811,day);
   vec3 colour=base*fill*vec3(.924+.14*season.y,1.,1.037-.091*season.y)*season.z;
   float rim=pow(1.-max(.0,dot(-I,N)),3.);
   vec3 R=reflect(I,N);
   float sunspot=pow(max(.0,dot(R,sun)),51.);
   vec3 c=lit(colour*(.639+.149*N.y+.618*max(.0,dot(N,sun))))*mix(.513,1.,lighting);
   c+=dark*vec3(.847,.616,.421)*colour*(.62+.32*N.y);
   c+=lampColour(districtLight(fruitPoint.xz),colour,.523)*fill;
   c+=day*lighting*vec3(.92,.821,.617)*(.161*sunspot+rim*.032+.023*max(0.,R.y));
   finish(atmos(c,vPos),1.);
}
`
function fruitShader(crop) {
  const base = (crop ? '#define HARVEST\n' : '') + scanVary + lookup
  return shader(fruitVertex, base + lux + fruitSurface, {
    mask: base + 'void main(){gl_FragColor=vec4(item(),1.);}',
  })
}
export function scanMesh(record, near) {
  const { positions, normal, uv, indices } = record
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(positions, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3, true))
  g.setAttribute('uv', new BufferAttribute(uv, 2, true))
  g.setIndex(
    new BufferAttribute(near ? indices.subarray(0, record.near) : indices.subarray(record.near), 1),
  )
  return g
}
function cropMass(b, k) {
  if (!k) {
    b.box(0, 0.327, 0, 0.641, 0.642, 0.69, 0xf2e5e4, 128)
    b.box(0, 0.747, 0, 0.561, 0.183, 0.511, 0xf8f8f8, 128)
    return
  }
  b.box(0, 0.19, 0, 0.64, 0.362, 0.639, 0x9f9f9f, 128)
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const y = 0.733 - 0.0191 * (i * i + j * j) + 0.072 * Math.sin(i * 71 + j * 51)
      const x = i * 0.129,
        z = j * 0.127
      const w = 0.083
      const color = (i + j) % 3 === 0 ? 0xe4e4e4 : 0xffffff
      const cap = [x, y + 0.209, z]
      for (let f of [-1, 1])
        for (let t of [-1, 1])
          b.quad(
            [x + f * w, y - 0.192, z + t * w],
            [x, y - 0.052, z + t * w],
            cap,
            [x + f * w, y - 0.052, z],
            color,
            128,
          )
    }
}
export function realProduce(plan, signs) {
  const common = library(),
    fresh = harvestRecords()
  const lookup = (name) => {
    const i = propNames.indexOf(name)
    return i < 0 ? fresh[marketModels.indexOf(name)] : common[i]
  }
  const { loose, bulky, heaps } = packFair(plan.booths, lookup)
  const supplies = fruitShader(false),
    market = fruitShader(true)
  const stock = new Map()
  const near = 6.17,
    quick = 3.067
  for (let set of [loose, bulky])
    for (let [name, rows] of Object.entries(set)) {
      const grouped = set === loose
      const k = lookup(name)
      if (!stock.has(k)) stock.set(k, [scanMesh(k, true), scanMesh(k, false)])
      const [rich, simple] = stock.get(k)
      const small = Math.max(...k.dims) < 0.157
      const heavy = k.near > 5600
      repeat(
        rows,
        [
          [rich, grouped ? 2.45 : heavy ? 3.011 : 4.786, grouped ? 0.784 : 1.737, 0, 0],
          [
            simple,
            grouped ? near : small ? 14.61 : 22.417,
            grouped ? quick : small ? 6.98 : 11.91,
            grouped ? near : 11.27,
            grouped ? quick : 5.666,
          ],
        ],
        propNames.includes(name) ? supplies : market,
        'produce-' + name,
        { span: 8, pad: 0.04 },
      )
    }
  repeat(
    heaps,
    unit(cropMass, [
      [1, 13.643, 6.112, 0, 0],
      [0, 59.762, 31.497, 0, 0],
    ]),
    signs.paint,
    'produce-baskets',
    { start: [near, quick, 0, 0], pad: 0.024, span: 13 },
  )
}
