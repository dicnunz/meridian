import { CanvasTexture } from 'three'
import { labels, roots, ends } from './works.js'

// Three inks, one spot colour and a different cutter at each mill.
// Substrate wear follows the long direction of the panel in the shader.
const ivory = '#f5e8be',
  orange = '#eea02e'
const palette = [
  ['#af3527', ivory, '#56291b'],
  ['#efdeb5', '#116459', '#a55026'],
  ['#1e3035', '#ecac30', '#d5dace'],
  ['#635044', '#fbe6b6', '#cb4128'],
  ['#0b514b', '#fbecbd', '#d19a37'],
  ['#b24d23', ivory, '#283444'],
  ['#213956', '#ece8cf', '#d58339'],
  ['#eac383', '#b63422', '#613826'],
  ['#eedeb9', '#223f58', '#cb4929'],
  ['#612826', '#f8dfac', '#d9801e'],
  ['#efe2c2', '#232c49', '#ce5038'],
  ['#21626c', '#f8ebca', '#d19b38'],
]
function paint(g) {
  function rec(x, y, w, h, c) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function rule(x, y, w, h, c, width = 2) {
    g.lineWidth = width
    g.strokeStyle = c
    g.strokeRect(x, y, w, h)
  }
  function word(text, x, y, col, w, h, face = '900 64px sans-serif') {
    g.save()
    g.font = face
    g.textBaseline = 'alphabetic'
    g.textAlign = 'center'
    g.fillStyle = col
    let m = g.measureText(text)
    let height = g.measureText('H').actualBoundingBoxAscent || 48
    g.translate(x, y)
    g.scale(w / m.width, h / height)
    g.fillText(text, 0, height * 0.5)
    g.restore()
  }
  function rosette(x, y, r, c, n = 5, ratio = 0.445) {
    g.beginPath()
    for (let j = 0; j < 2 * n; j++) {
      const t = (j * Math.PI) / n
      let edge = j % 2 ? r * ratio : r
      g.lineTo(x + Math.sin(t) * edge, y - Math.cos(t) * edge)
    }
    g.fillStyle = c
    g.fill()
  }
  function wheat(x, y, r, c) {
    g.save()
    g.translate(x, y)
    g.rotate(r)
    rec(-0.92, -46, 1.84, 64, c)
    g.fillStyle = c
    for (let s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        g.beginPath()
        let t = -j * 8
        g.moveTo(0, t)
        g.bezierCurveTo(s * 10, t - 3, s * 8, t - 13, s * 10, t - 16)
        g.quadraticCurveTo(s * 1, t - 12, 0, t)
        g.fill()
      }
    g.beginPath()
    g.moveTo(0, -38)
    g.quadraticCurveTo(-6, -51, 0, -59)
    g.quadraticCurveTo(6, -51, 0, -38)
    g.fill()
    g.restore()
  }
  function sun(x, y, r, b, c, d) {
    rosette(x, y, r, c, 18, 0.67)
    for (let [s, k] of [
      [0.631, d],
      [0.563, b],
      [0.5, c],
    ]) {
      g.beginPath()
      g.arc(x, y, r * s, 0, Math.PI * 2)
      g.fillStyle = k
      g.fill()
    }
  }
  function seal(id) {
    let [bg, c, d] = palette[id]
    let [a, b, f] = labels[id]
    rec(0, 0, 512, 256, bg)
    rule(11, 11, 490, 234, c, 4)
    rule(18, 18, 476, 220, c, 1.5)
    const elegant = id % 3 === 1
    const font = elegant
      ? 'bold 68px Georgia,serif'
      : id % 3 === 2
        ? 'bold 64px sans-serif'
        : 'bold 84px Times New Roman,serif'
    const k = id % 4
    if (k === 0 || k === 3) {
      if (k === 0) sun(256, 47, 25, d, c, bg)
      else rosette(256, 46, 23, c, 5)
      for (let s of [-1, 1]) {
        let off = s > 0 ? 290 : 66
        rec(off, 44, 156, 2.6, c)
        rec(off + 12, 51, 132, 1.3, c)
        wheat(s > 0 ? 449 : 63, 193, 0.18 * s, c)
      }
      word(a, 259, 109, d, 418, 54, font)
      word(a, 256, 106, c, 418, 54, font)
      rec(104, 147, 304, 48, c)
      word(b, 256, 170, bg, 267, 28)
      word(f, 256, 217, c, 304, 13, 'bold 52px monospace')
    } else {
      rec(27, 26, 458, 46, d)
      for (let k = 0; k < 3; k++)
        for (let s of [-1, 1]) rosette(256 + s * (157 + 22 * k), 49, k === 1 ? 10 : 7, ivory)
      word(b, 256, 48, ivory, 257, 25, 'bold 60px Georgia,serif')
      word(a, 256, 119, c, 426, 61, font)
      rec(39, 163, 434, 3, c)
      word(f, 256, 198, c, 268, 16, 'bold 60px monospace')
      for (let s of [-1, 1]) {
        if (id % 2) sun(256 + s * 186, 200, 27, c, d, c)
        else rosette(256 + s * 185, 199, 26, c, 8, 0.374)
      }
    }
  }
  rec(0, 0, 2048, 2048, '#091e1d')
  for (let j = 0; j < 12; j++) {
    g.save()
    g.translate((j % 4) * 512, (j >> 2) * 256)
    seal(j)
    g.restore()
  }
  const panels = [
    ['WEIGHBRIDGE', 'WAIT FOR SIGNAL', '#1f5147', ivory],
    ['DANGER', 'MOVING AUGER', '#b93021', ivory],
    ['CAUTION', 'SLOW  •  TRUCKS', '#eeb640', '#241f19'],
    ['NO SMOKING', 'OR OPEN FLAMES', '#fcefd4', '#bc3024'],
    ['MILL OFFICE', 'FIRST FLOOR', '#19473d', ivory],
    ['RECEIVING', 'HOURS  7 – 6', '#15344a', ivory],
    ['SHIPPING', 'BAY  No. 2', '#15344a', ivory],
    ['BULK SEED', 'TREATED  •  DRY', '#b1592e', ivory],
    ['STORAGE', 'AUTHORIZED ONLY', '#e7ddc3', '#26434d'],
    ['CAUTION', 'HIGH VOLTAGE', '#f2c14a', '#29221e'],
    ['WELCOME TO', 'MERIDIAN', '#123d3f', ivory],
    ['COME BACK', 'AND SEE US', '#123d3f', ivory],
    ['SLOW', 'CHILDREN', '#dfac2f', '#27231a'],
    ['25', 'SPEED LIMIT', ivory, '#1d1b17'],
    ['FINE FLOUR', '25 KG  •  KEEP DRY', '#e9c88f', '#853432'],
    ['LOT Nº 42', 'WINTER WHEAT', '#ead493', '#224944'],
  ]
  for (let j = 0; j < 16; j++) {
    const [title, small, b, c] = panels[j]
    g.save()
    g.translate(256 * (j % 8), 768 + 128 * (j >> 3))
    rec(0, 0, 256, 128, b)
    rule(8, 8, 240, 112, c, 3)
    if (j === 10 || j === 11) {
      for (let s of [-1, 1]) {
        rosette(128 + s * 93, 80, 12, orange)
        rec(s > 0 ? 208 : 22, 96, 26, 2, c)
      }
      word(title, 128, 43, c, 208, 27, '700 51px Georgia,serif')
      word(small, 128, 84, orange, 142, 19)
    } else {
      rec(14, 14, 228, 62, c)
      word(title, 128, 45, b, j === 13 ? 61 : 204, 36)
      word(small, 128, 96, c, 206, 21)
    }
    g.restore()
  }
  const words = [...roots, ...ends]
  for (let j = 0; j < 128; j++) {
    const x = 256 * (j % 8),
      y = 1024 + (j >> 3) * 64
    rec(x, y, 256, 64, '#123d3f')
    word(words[j].toUpperCase(), x + 128, y + 32, ivory, 213, 34, 'bold 60px Georgia,serif')
  }
}
export function millPaint() {
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  paint(c.getContext('2d', { alpha: false }))
  const t = new CanvasTexture(c)
  t.anisotropy = 4
  return t
}
export const leaf = `
attribute vec4 tint;
varying vec4 tinting;
varying vec2 st;
void main(){st=uv;tinting=tint;project(position);}
`
export const print = `
varying vec4 tinting;
varying vec2 st;
uniform sampler2D millPaper,asphalt_02;
vec3 metal(vec2 q,vec3 paint,float concrete){
    float angle=q.x*.20943951;
    float d=length(vPos);
    vec3 n=vec3(sin(angle),.0,cos(angle));
    float t=vPos.x/(R-eye.y);
    n=normalize(vec3(n.x,t*n.x,n.z));
    float ribs=sin(q.y*51.);
    float ridge=cos(q.y*51.);
    float relief=1.-smoothstep(.979,4.61,fwidth(q.y)*51.);
    float level=mix(1.442,1.125,concrete);
    vec2 plate=q/vec2(1.875,level);
    vec2 seam=fract(plate);
    float salt=noise(vec2(q.x*7.,q.y*.443));
    float rain=noise(vec2(q.x*2.13,q.y*.2));
    float wash=noise(q*vec2(.43,.153));
    float grain=texture2D(asphalt_02,q*.389).r;
    float near=1.-smoothstep(38.,92.,d);
    float worn=hash(floor(plate));
    vec2 width=clamp(fwidth(plate),.003,.113);
    vec2 edge=1.-smoothstep(vec2(.002),.008+width,min(seam,1.-seam));
    float joint=max(edge.x,edge.y)*(1.-smoothstep(52.,146.,d));
    float shininess=mix(.28,.023,concrete);
    vec2 at=vec2(min(seam.x,1.-seam.x)*1.875-.031,fract(q.y*4.)*.25-.125);
    float bolts=near*(1.-smoothstep(.009,.021+width.y,length(at)));
    n.y+=shininess*relief*.717*ribs;
    n.y+=joint*.27*sign(.5-seam.y);
    n=normalize(n);
    vec3 v=normalize(vPos);
    vec3 l=reflect(v,n);
    float incidence=clamp(dot(n,-v),.0,1.);
    float glint=pow(max(.0,dot(l,sun)),127.);
    float litSide=.762+.251*dot(n,sun);
    float directLight=direct(vPos);
    float ash=.767+.287*wash+.071*salt+.029*rain+.064*grain;
    float oil=smoothstep(.611,.932,mix(salt,rain,.383));
    vec3 stain=mix(paint,vec3(.492,.267,.116),(.17+.48*worn)*oil);
    vec3 albedo=stain*(ash+.12*(worn-.5));
    albedo*=.92+.26*grain-.197*joint+.13*bolts-.19*storm;
    albedo*=1.+shininess*relief*(ridge*.497+.21*min(.0,ribs));
    albedo*=.62+.38*smoothstep(.1,2.43,q.y);
    float sky=smoothstep(-.551,.46,l.y);
    float fresnel=.241+.34*pow(1.-incidence,3.);
    vec3 sheen=sky*vec3(.49,.551,.622)*shininess*(1.-concrete*.718);
    vec3 wet=vec3(.484,.511,.549)*pow(max(.0,l.y+.11),3.)*.081*storm;
    vec3 col=lit(max(vec3(.027),albedo)*(litSide+.11))*mix(.617,1.09,directLight);
    col+=lit(sheen*fresnel+wet);
    col+=shininess*2.26*glint*directLight*(1.-storm)*day;
    return col;
}
vec3 fan(vec2 q, float rate){
    vec2 d=q-.5;
    float r=length(d);
    float phi=atan(d.y,d.x);
    float stepWidth=max(fwidth(r),.003);
    float gate=1.-smoothstep(.431,.431+stepWidth,r);
    float vane=sin(7.*(phi+.82*r+clock*rate));
    float blade=smoothstep(-.211,.104,vane);
    float outRing=smoothstep(.46,.479,r);
    float cage=abs(fract(r*23.)-.5);
    float guard=smoothstep(.387,.419,cage);
    float web=smoothstep(.963,.987,cos(phi*12.));
    float fade=1.-smoothstep(29.,66.,length(vPos));
    float shine=smoothstep(.39,.494,q.y)*(1.-smoothstep(.494,.55,q.y));
    vec3 m=vec3(.492,.512,.518)*(.81+.21*noise(q*84.)+.447*shine);
    vec3 rotor=vec3(.073,.063,.051)+m*mix(.179,.43*blade,fade);
    rotor=mix(rotor,m*.791,1.-smoothstep(.073,.086,r));
    rotor=mix(rotor,m*.76,max(web,guard)*fade);
    vec3 col=mix(m,rotor,gate);
    col=mix(col,m*.531,outRing);
    return lit(col)*mix(.54,1.1,direct(vPos));
}
void main(){
    if(tinting.w>2.5){
        vec3 c=tinting.w<4.5?metal(st,tinting.rgb,step(3.5,tinting.w)):fan(st,tinting.w-3.);
        finish(atmos(c,vPos),1.);
        return;
    }
    vec3 ink=texture2D(millPaper,st).rgb*tinting.rgb;
    float dist=length(vPos);
    float type=tinting.w;
    float edge=direct(vPos);
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    float lambert=max(.0,dot(sun,n));
    float sunbeam=mix(.594,.89+.25*lambert,edge);
    float glow=.047;
    if(type<.5){
       vec2 q=fract(st*vec2(4.,8.));
       float wet=noise(st*vec2(460.,73.));
       float coarse=noise(st*vec2(288.,322.));
       float chips=texture2D(millPaper,st).b*.041+noise(st*vec2(1722.,2517.));
       float fade=1.-smoothstep(71.,260.,dist);
       float scar=smoothstep(1.227,1.52,chips+.423*coarse+.389*wet);
       ink=mix(ink,vec3(.693,.581,.422)*(.578+.45*wet),fade*scar*.673);
       float x=q.x*53.;
       float seam=smoothstep(.433,.49,abs(fract(x)-.5));
       ink*=.78+.215*wet+.148*chips-.273*seam*(1.-smoothstep(.253,.6,fwidth(x)));
       float lamp=abs(q.x-.5)-.304;
       glow+=.369*exp(-39.*lamp*lamp-2.61*(1.-q.y));
    }else if(type<1.5){
       float rust=noise(st*634.);
       ink*=.931+.144*rust;
       glow=.113;
    }else glow=.191;
    vec3 c=lit(ink)*sunbeam;
    c+=ink*vec3(1.,.792,.494)*glow*(1.-day);
    finish(atmos(c,vPos),1.);
}`
