import { cast, paintedLetters } from './downtown/composing.js'
import { pressSheets, pressImage } from './counties/press.js'
import { paintType, tradingSign } from './counties/trade.js'
import * as T from 'three'
import { lanes } from './residence.js'

// Thirty-two numbers and fourteen street names combine in a single
// channel. The geometry carries the same address as the map and sofa.
export function plateType() {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 2048
  // Both layers are read back in their entirety and packed on the CPU.
  const g = c.getContext('2d', { willReadFrequently: true })
  g.fillStyle = 'black'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = 'white'
  g.textAlign = 'center'
  function set(text, x, y, w, h) {
    const m = g.measureText(text)
    const ht = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    g.save()
    g.translate(x, y)
    g.scale(Math.min(h / ht, w / m.width), h / ht)
    g.fillText(text, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) * 0.5)
    g.restore()
  }
  // Half-height type for signs below arm's length. Reserve rows
  // eight to fifteen for the four storefront alphabets.
  g.save()
  g.scale(1, 0.5)
  g.font = 'bold 130px Georgia, serif'
  g.letterSpacing = '2px'
  for (let n = 0; n < 32; n++)
    set(String(n + 1), 128 + 256 * (n % 8), 64 + 128 * Math.floor(n / 8), 195, 104)
  g.font = 'bold 61px Arial, sans-serif'
  g.letterSpacing = '6px'
  for (let i = 0; i < lanes.length; i++) {
    const name = lanes[i].toUpperCase() + ' LANE'
    set(name, 256 + 512 * (i % 4), 576 + 128 * Math.floor(i / 4), 446, 80)
  }
  g.letterSpacing = '1px'
  g.font = 'bold 118px Arial, sans-serif'
  for (let [j, label] of ['STOP', 'POST', 'NEWS', '18'].entries()) {
    set(label, 1152 + j * 256, 960, 222, 90)
  }
  g.restore()
  cast(g)
  paintType(g)
  const rgba = g.getImageData(0, 0, c.width, c.height).data
  pressSheets(g)
  const painting = g.getImageData(0, 0, c.width, c.height).data
  const field = new Uint8Array(rgba.buffer)
  for (let i = 0; i < field.length; i += 4) {
    field[i + 1] = painting[i]
    field[i + 2] = painting[i + 1]
    field[i + 3] = painting[i + 2]
  }
  const t = new T.DataTexture(field, c.width, c.height, T.RGBAFormat)
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

const bronze = 0x856448,
  brass = 0xb99154,
  iron = 0x34403c
export const signX = -1.592,
  signY = 1.677
export function atDoor(B) {
  const u = signX,
    y = signY,
    w = 0.308,
    h = 0.189
  B.box(u, y, 4.532, 0.642, 0.406, 0.055, iron, 14)
  B.box(u, y, 4.563, 0.633, 0.396, 0.023, bronze, 14)
  B.quad(
    [u - w, y - h, 4.577],
    [u + w, y - h, 4.577],
    [u + w, y + h, 4.577],
    [u - w, y + h, 4.577],
    0xffffff,
    220,
  )
  // Curved gooseneck and a folded metal shade above the enamel plate.
  B.box(u, 2.373, 4.539, 0.152, 0.239, 0.086, iron, 14)
  B.box(u, 2.373, 4.592, 0.116, 0.157, 0.061, bronze, 14)
  let prev = [u, 2.384, 4.612]
  for (let i = 1; i <= 8; i++) {
    const t = Math.PI * (i / 8 - 0.5)
    const p = [u, 2.393 + 0.157 * Math.cos(t), 4.761 + 0.153 * Math.sin(t)]
    B.beam(prev, p, 0.029, i === 8 ? brass : bronze, 14)
    prev = p
  }
  B.tube(u, 2.331, 4.914, 0.059, 0.094, iron, 14, 10, 0.038)
  B.tube(u, 2.247, 4.914, 0.156, 0.095, iron, 14, 16, 0.047)
  B.tube(u, 2.239, 4.914, 0.161, 0.014, brass, 14, 16, 0.159)
  B.tube(u, 2.142, 4.914, 0.039, 0.102, 0xfff7da, 221, 12, 0.081)
  B.tube(u, 2.127, 4.914, 0.037, 0.023, bronze, 14, 12, 0.043)
  for (let i = 0; i < 4; i++) {
    const s = Math.sin(i * Math.PI * 0.5),
      c = Math.cos(i * Math.PI * 0.5)
    B.beam([u + s * 0.04, 2.135, 4.914 + c * 0.04], [u + s * 0.089, 2.246, 4.914 + c * 0.089], 0.008, iron)
  }
}

// Cottages share one draw call per row. Each vertex in the high-detail
// row has a position relative to its own front door in 2 mm increments.
// A signed address code carries both the house number and orientation.
export function labelCottage(B, start, h) {
  if (!B.doorways) B.doorways = []
  B.doorways.push({ start, end: B.p.length, h })
}
export function buildRow(B) {
  const g = B.build()
  if (!g || !B.doorways) return g
  const out = new Int16Array((B.p.length / 3) * 4)
  for (const { start, end, h } of B.doorways) {
    const key = h.side * (h.number + 32 * h.lane)
    let j = (start / 3) * 4
    for (let k = start; k < end; k += 3) {
      out[j++] = Math.round((B.p[k + 2] - h.z) * h.side * 500)
      out[j++] = Math.round((B.p[k + 1] - h.floor + 0.06) * 500)
      out[j++] = Math.round((h.x - B.p[k]) * h.side * 500)
      out[j++] = key
    }
  }
  g.setAttribute('threshold', new T.Int16BufferAttribute(out, 4))
  return g
}

export const porchLamps = `
varying vec4 entryFrame;
uniform sampler2D plateType;
${tradingSign}
vec3 enamel(vec2 uv,float key){
  float a=floor(abs(key)+.5)-1.;
  float number=mod(a,32.);
  float street=floor(a/32.);
  vec2 n=(uv-vec2(.5,.618))*vec2(1.571,-1.957);
  vec2 text=(uv-vec2(.5,.216))*vec2(1.118,-4.358);
  vec2 numberCell=vec2(mod(number,8.),floor(number/8.));
  vec2 laneCell=vec2(mod(street,4.),floor(street/4.)+4.);
  vec2 nt=(numberCell+.5+clamp(n,-.496,.496))/8.;
  vec2 tt=(laneCell+.5+clamp(text,-.496,.496))/vec2(4.,8.);
  vec2 grain=uv*vec2(1.,.616);
  vec2 edge=abs(uv-.5);
  float rim=min(.5-edge.x,(.5-edge.y)*.616);
  float lettering=texture2D(plateType,vec2(nt.x,.25*nt.y)).r*smoothstep(.0,.067,.5-max(abs(n.x),abs(n.y)));
  float name=texture2D(plateType,vec2(tt.x,.25*tt.y)).r*smoothstep(.0,.058,.5-max(abs(text.x),abs(text.y)));
  float pixel=clamp(fwidth(rim),.00042,.08);
  float line=1.-smoothstep(.002,.003+pixel,abs(rim-.028));
  float pip=length((edge-vec2(.439,.406))*vec2(1.,.616));
  float bolt=1.-smoothstep(.011,.014+pixel,pip);
  float gloss=.894+.153*uv.y+.055*cos(uv.y*11.-uv.x*5.)+.064*(noise(grain*209.)-.5);
  float k=hash(vec2(street,number));
  vec3 base=k<.33?vec3(.13,.225,.211):k<.67?vec3(.109,.171,.219):vec3(.265,.141,.11);
  base=mix(base,vec3(.569,.433,.252),1.-smoothstep(.002,.012,rim));
  base=mix(base,vec3(.981,.875,.652),max(max(lettering,name),line*.929));
  return mix(base*gloss,vec3(.839,.659,.371)*(.539+.549*smoothstep(.0,.012,pip)),bolt);
}
void porchLight(vec3 place,vec2 uv,float m,inout vec3 c,inout vec3 glow){
  ${pressImage}
  ${paintedLetters}
  if(m>=400.&&m<528.)nameplate(uv,m,c,glow);
  if(m>=560.&&m<564.){
     vec2 type=vec2(4.+m-560.+uv.x,7.+1.-uv.y)/vec2(8.,32.);
     float letter=texture2D(plateType,type).r;
     c=mix(c,vec3(.989,.972,.871),letter);
     glow+=vec3(.083,.079,.062)*letter*(1.-day);
  }
  if(m>=528.&&m<560.){
     float nr=m-528.;
     vec2 tile=(vec2(mod(nr,8.),floor(nr/8.))+vec2(uv.x,1.-uv.y))/vec2(8.,32.);
     float number=texture2D(plateType,tile).r;
     c=mix(c,vec3(1.,.889,.611),number);
     glow+=.23*number*(1.-day);
  }
  if(abs(entryFrame.w)<.5)return;
  vec3 q=entryFrame.xyz;
  float style=fract(abs(entryFrame.w)*.75487766);
  float night=1.-smoothstep(.047,.812,day);
  float side=sign(entryFrame.w);
  float activeHome=1.-step(.121,abs(place.x+side*q.z-focusHouse.x)+abs(place.z-side*q.x-focusHouse.z));
  float inside=mix(1.,homePlan.z,activeHome);
  vec3 hue=mix(vec3(1.,.663,.339),vec3(1.,.865,.596),style);
  if(m==220.)c=enamel(uv,entryFrame.w);
  if(m==221.)glow+=vec3(1.327,1.121,.826)*(.246+night);
  if(m==5.){
    float panes=.896+.092*cos(q.x*64.)+.047*noise(q.xy*42.);
    glow*=inside*panes*(.72+.224*style);
  }
  if(q.z>4.473&&q.z<4.806&&m==4.){
    float taper=1.-smoothstep(11.,60.,length(vPos));
    vec2 window=vec2(abs(abs(q.x)-3.36),mod(q.y-.061,3.28)-1.649);
    float edge=q.y<6.15?max(window.x-.874,abs(window.y)-.856):1.;
    c*=.782+.218*smoothstep(.0,.286,abs(edge));
    if(taper>.0){
      float flank=(1.-smoothstep(.192,.227,abs(window.x-1.102)))*(1.-smoothstep(.852,.901,abs(window.y)));
      flank*=step(4.534,q.z)*step(q.y,6.15);
      float slat=fract((window.y+1.)*12.425);
      float cut=1.-smoothstep(.018,.074,abs(slat-.886));
      float ridges=.792+.343*slat-.29*cut;
      float wet=noise(vec2(14.71*q.x,.38*q.y));
      c*=1.+taper*(.059*(wet-.46)+flank*(ridges-1.));
    }
    c*=.74+.26*smoothstep(.0,.513,abs(q.y-3.032));
    c*=.679+.321*smoothstep(.0,.534,abs(abs(q.x)-5.45));
  }
  if(q.z<4.334||q.z>9.28||q.y>3.13||abs(q.x)>6.3)return;
  vec3 gooseneck=q-vec3(-1.592,2.173,4.914);
  vec3 centre=q-vec3(0.,2.776,5.475);
  float cutoff=1.-smoothstep(2.152,2.482,q.y);
  float sconce=(.48+1.52*cutoff)/(.782+2.4*dot(gooseneck,gooseneck));
  float ceiling=1.461/(1.113+.577*dot(centre,centre));
  float shade=1.-smoothstep(2.84,3.,q.y);
  float lip=.36+.64*smoothstep(4.322,4.555,q.z);
  float source=sconce+ceiling;
  // Contact at the roof beam, posts and the bottom of the rail.
  float roof=.694+.306*smoothstep(.0,.31,abs(q.y-2.82)+.4*abs(q.z-6.46));
  float post=.771+.229*smoothstep(.0,.288,abs(abs(q.x)-4.46)+abs(q.z-6.43));
  c*=roof*post;
  float tread=1.-smoothstep(.0,1.07,abs(q.z-7.3));
  float steps=tread*(1.-smoothstep(1.223,1.496,abs(q.x)));
  float spot=(.784+.183*style)*source*shade*lip;
  vec2 pane=vec2(abs(q.x)-3.36,q.y-1.711);
  float window=inside*exp(-.83*dot(pane,pane))*(1.-smoothstep(4.673,5.6,q.z));
  float bounce=.191*window+.063*shade+.146*steps;
  vec3 reflected=c*(bounce+spot)+vec3(.037,.032,.024)*(source+window+.7*steps);
  glow+=reflected*hue*(.048+night*.975);
  c*=.811+.189*smoothstep(.0,.839,abs(q.y-.068)+1.7*abs(q.z-4.542));
}
`
