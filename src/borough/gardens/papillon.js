// Relative sizes in metres. Separate fore- and hindwings overlap at
// the hinge. Their UVs follow the fan, for the cells and scales.
import { lamina } from './leafwork.js'
import { pipe, pathOf, patch } from '../../craft.js'
import { jewel } from '../../bell/iron.js'
import { castSolid } from '../patina.js'
import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
const { sin, cos, PI, max, min, pow } = Math
const black = 0x231b1d,
  down = 0x393436,
  pollen = 0xffd776,
  powder = 0xe9f2ef
const pair = [-1, 1]
const tau = PI * 2
function vane(b, k, e, front) {
  const n = [5, 17, 52][k],
    m = [2, 5, 13][k]
  lamina(b, n, m, powder, front ? 1 : 2, (u, v) => {
    const t = (u + 1) * 0.5
    const a = front ? -0.152 + t * 1.319 : 0.032 - 1.476 * t
    let r
    if (front) {
      // The leading edge sweeps out to a rounded apex.
      r = 0.043 + 0.037 * pow(max(0.0, sin((t + 0.063) * PI * 0.937)), 0.68) + 0.009 * t - 0.036 * pow(t, 9)
      r += 0.007 * Math.exp(-49 * (t - 0.669) ** 2)
    } else {
      r = 0.035 + 0.023 * pow(sin(t * PI), 0.662) + 0.006 * t
    }
    const edge = front ? 8 : 9
    const ridge = sin(PI * edge * t)
    r += 0.00179 * (ridge * ridge - 0.57)
    const y =
      (front ? 0.00162 : -0.001) +
      v * (0.004 * sin(t * 4.8 + 0.638) + 0.00059 * ridge * ridge) +
      0.005 * v * (1 - v)
    const s = 0.003 + v * r
    return [e * (0.0009 + s * cos(a)), y, (front ? 0.0046 : -0.0031) + s * sin(a)]
  })
}
function body(b, k) {
  const seg = k === 2 ? 22 : k ? 11 : 5
  const layers = k === 2 ? 25 : k ? 9 : 4
  patch(
    b,
    seg,
    layers,
    (v, t) => {
      const angle = tau * v,
        d = sin(PI * t)
      const radius =
        0.00052 + (0.00269 + 0.00148 * sin(t * PI * 1.75 + 0.039) ** 2) * Math.max(0, d) ** 0.457
      const r = radius * (0.955 + 0.045 * cos(59 * t))
      const x = sin(angle),
        y = cos(angle)
      return [[r * x, r * y - 0.00237 * (1 - t) ** 2, 0.036 * t - 0.024], [x, y, (t - 0.57) * 0.3], v, t]
    },
    down,
    3,
  )
  if (!k) return
  jewel(b, 0, 0.00031, 0.0131, 0.00377, 0.003861, black, 4, seg, (seg / 2) | 0)
  for (let e of pair) {
    jewel(b, e * 0.00278, 0.00046, 0.01483, 0.001787, 0.002174, 0x292829, 5, seg, (seg / 2) | 0)
    const tip = [e * 0.01612, 0.0069, 0.03541]
    pipe(
      b,
      [[e * 0.00054, 0.002, 0.0138], [e * 0.0039, 0.00444, 0.01941], [e * 0.0072, 0.00594, 0.0258], tip],
      0.000263,
      black,
      4,
      k === 2 ? 6 : 3,
    )
    jewel(b, ...tip, 0.00067, 0.00074, pollen, 4, k === 2 ? 9 : 5, 4)
    for (let j = -1; j <= 1; j++) {
      const z = 0.0027 + 0.00436 * j
      const h = 0.00788 + 0.001331 * cos(3.123 * j)
      pipe(
        b,
        [
          [e * 0.00139, -0.001926, z],
          [e * 0.00564, -0.00581, z + 0.00274 * j],
          [e * h, -0.0111, z + 0.0061 * j],
          [e * (h + 0.00287), -0.017, z + 0.00833 * j],
        ],
        (t) => 0.000498 - 0.00029 * t,
        down,
        4,
        k === 2 ? 6 : 3,
      )
    }
    if (k === 2) {
      for (let i = 0; i < 7; i++)
        jewel(b, e * 0.00342, 0.00151, 0.0094 - i * 0.00144, 0.00051, 0.00036, powder, 4, 6, 3)
      jewel(b, e * 0.00294, 0.001329, 0.01641, 0.000378, 0.000311, powder, 6, 7, 3)
    }
  }
  if (k === 2) {
    // Uncoiled proboscis, with the last few millimetres turned in.
    const line = pathOf(16, (t) => [
      0.00091 * sin(t * 4.119),
      -0.00128 - t * 0.0196,
      0.01598 + 0.0117 * sin(t * 2.86),
    ])
    pipe(b, line, 0.000257, 0x462e1e, 4, 6)
    for (let i = 0; i < 110; i++) {
      let a = i * 2.397
      let t = (i + 0.54) / 110
      let x = 0.00347 * sin(a),
        y = 0.00385 * cos(a),
        z = -0.00188 + 0.01351 * t
      b.beam([x, y, z], [x * 1.373, y * 1.397, z - 0.00143], 0.000324, i % 5 === 0 ? 0x969597 : down, 4)
    }
  }
}
export function papillon(b, k) {
  for (let e of pair) {
    vane(b, k, e, true)
    vane(b, k, e, false)
  }
  body(b, k)
}
const vary = `
centroid varying vec3 part,normalSoft,squarePoint;
centroid varying vec4 pigment;
flat varying vec2 variety;
`
const vertex =
  streetProjection +
  vary +
  `
attribute vec4 siting,detail,stretch,tint;
attribute vec3 roundNormal;
mat2 pivotWing(float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c);
}
void main(){
 float s=detail.y,h=detail.z;
 float beat=clock*(.973+.067*sin(s))+s;
 float r=clamp((fract(beat/13.49)-.533)*2.447,.0,1.);
 float u=sin(3.141593*r);
 u*=u;
 float lift=.017*stretch.x+u*(.297+.069*cos(beat*2.334)+.016*sin(beat*6.317));
 vec3 p=position;
 vec3 n=roundNormal;
 if(tint.w<2.5){
   bool fore=tint.w<1.5;
   float margin=abs(p.x);
   float bias=smoothstep(.0,.14,u);
   float a=beat*37.24-8.*margin+(fore?.0:-.27);
   float fold=mix(.287+.226*sin(beat*2.078)+.044*cos(beat*4.872),.386+.748*sin(a),bias);
   float spring=.056*pow(.5+.5*cos(beat*10.27),8.);
   if(!fore&&abs(detail.x-2.)<.1){
      float plume=abs(uv.x-.729);
      p.z-=smoothstep(.43,.999,uv.y)*.017*(1.-smoothstep(.004,.073,plume));
   }
   mat2 hinge=pivotWing(sign(p.x)*(fold+spring));
   p.xy=hinge*p.xy;
   n.xy=hinge*n.xy;
 }
 p*=stretch.xyz;
 mat2 spin=pivotWing(.27*sin(s)+u*(.62*sin(beat*3.06)-.237));
 p.xz=spin*p.xz;
 n.xz=spin*n.xz;
 mat2 bank=pivotWing(.042+.263*u*cos(beat*4.1));
 p.xy=bank*p.xy;
 n.xy=bank*n.xy;
 p+=vec3(u*(.179*sin(r*6.283185+s)+.06*sin(beat*2.2)),lift,u*(.25+.103*sin(r*7.853982)));
 mat2 place=pivotWing(-siting.w);
 p.xz=place*p.xz;
 n.xz=place*n.xz;
 vec3 q=siting.xyz+p;
 float f=clock*1.216+siting.x*1.147+siting.z*.616+1.361*h;
 float w=min(1.8,h*h*.769)*.012;
 q.xz+=w*vec2(sin(f)+.47*cos(f*1.44),.61*cos(f-.721));
 if(!casting){
    part=vec3(uv,position.x);
    normalSoft=n;
    squarePoint=q;
    pigment=tint;
    variety=detail.xw;
 }
 streetscape((modelMatrix[3].xyz-eye)+q);
}
`
const surface =
  vary +
  lux +
  `
float spotDisc(vec2 p,float radius){
 float d=length(p);
 float s=clamp(fwidth(d)*.564,.00091,.012);
 return 1.-smoothstep(radius-s,radius+s,d);
}
vec3 ocellus(vec3 c,vec2 p,float size,vec3 eyeColour){
 p/=size;
 c=mix(c,vec3(.075,.038,.041),spotDisc(p,1.));
 c=mix(c,vec3(.99,.704,.342),spotDisc(p,.871));
 c=mix(c,vec3(.108,.077,.109),spotDisc(p,.706));
 c=mix(c,eyeColour,spotDisc(p-vec2(.031,-.061),.489));
 c=mix(c,vec3(.047,.038,.083),spotDisc(p-vec2(-.087,.063),.324));
 return mix(c,vec3(.984,.969,.83),spotDisc(p-vec2(-.279,.223),.124));
}
vec3 wingColour(vec2 uv,float m,float type,float irid,float grain){
 bool front=m<1.5;
 float u=uv.x, v=uv.y;
 float edge=front?8.:9.;
 float grooves=edge*(u+.046*sin(3.14159*u)*(1.-v));
 float stem=abs(fract(grooves+.5)-.5);
 float weave=.5+.5*cos(6.283185*grooves);
 float band=v+.018*weave-.037*sin(3.14159*u);
 float core=mix(.34,.476,sin(3.14159*u));
 float bend=core+.047*sin(3.14159*u)+.033*weave;
 float shaft=.277+.277*v+.022*sin(4.*v);
 if(!front)shaft=.317+.101*v+.019*sin(8.*v);
 float net=min(abs(band-bend)*5.,abs(u-shaft)*5.);
 float line=mix(net,min(net,stem),smoothstep(bend-.046,bend,band));
 float boost=clamp(1.-fwidth(grooves)*.511,.0,1.);
 float rib=(1.-smoothstep(.008,.043+.44*fwidth(line),line))*boost;
 float margin=max(abs(.5-u)*1.745,band);
 float ink=smoothstep(.801,.831,margin);
 float k=1.-smoothstep(.03,.087,abs(u-shaft));
 float dusk=clamp(.17*(noise(uv*6.+variety.y)-.5),-.18,.18);
 vec3 dark=vec3(.079,.054,.073);
 vec3 gold=vec3(1.,.816,.424);
 vec3 ivory=vec3(1.,.969,.826);
 vec3 petrol=vec3(.046,.427,.576);
 vec3 cobalt=vec3(.059,.158,.469);
 vec3 body;
 if(type<.5){
   // A blue flash changes to violet on an oblique view.
   vec3 blue=mix(vec3(.065,.276,.711),vec3(.068,.887,.976),irid);
   body=mix(vec3(.123,.085,.322),blue,smoothstep(.039,.476,v));
   body+=vec3(.238,.081,.107)*pow(1.-irid,3.);
   body=mix(body,petrol,.193*weave);
   body=mix(body,dark,.19+.631*smoothstep(.58,.91,margin));
   dark=vec3(.037,.054,.111);
   rib*=.469;
 }else if(type<1.5){
   body=mix(vec3(.779,.141,.035),vec3(1.,.597,.066),.32+.53*v+.15*weave);
   body=mix(body,ivory,.216*smoothstep(.33,.7,v)*smoothstep(.13,.47,stem));
   ink=max(ink,smoothstep(.536,.612,band-.054*weave)*smoothstep(.48,.65,u)*(front?1.:.0));
   rib=max(rib,(1.-smoothstep(.023,.096,line))*boost);
   float e=smoothstep(.641,.714,v);
   body=mix(body,gold,.32*e*(1.-weave));
 }else if(type<2.5){
   body=mix(vec3(1.,.593,.047),vec3(1.,.95,.372),clamp(v+irid*.364,.0,1.));
   body*=.834+.153*weave;
   body=mix(body,dark,(1.-smoothstep(.197,.472,v))*smoothstep(.453,.719,u));
   float bars=1.-smoothstep(.116,.199,abs(fract(v*3.94+.099*u)-.5));
   ink=max(ink,bars*smoothstep(.443,.831,u+.106*cos(v*16.)));
   ink=max(ink,smoothstep(.667,.736,margin+.038*cos(13.*u)));
   rib*=.69;
 }else{
   body=mix(vec3(.416,.073,.143),vec3(.798,.186,.206),.353+.523*weave);
   body=mix(body,vec3(.662,.231,.777),.346*irid+.262*smoothstep(.36,.721,v));
   float banding=abs(band-.562-.064*cos(6.283185*u));
   body=mix(body,vec3(.996,.66,.374),.347*(1.-smoothstep(.039,.056,banding)));
   rib*=.533;
 }
 body*=.858+.123*weave+dusk;
 body=mix(body,dark,max(rib,ink));
 // Two different rows of marginal lunules along the scalloped edge.
 vec2 cell=vec2(fract(grooves)-.5,(v-.903-.018*weave)*6.);
 float pearl=spotDisc(cell,.146+.051*sin(floor(grooves)*5.32));
 float hem=spotDisc(cell-vec2(.0,.312),.073);
 if(type>1.5&&type<2.5){
   vec2 moon=cell+vec2(.0,.66);
   float crescent=max(.0,spotDisc(moon,.31)-spotDisc(moon+vec2(.0,.181),.301));
   body=mix(body,front?ivory:vec3(.056,.789,.96),crescent);
   if(!front)body=ocellus(body,(uv-vec2(.714,.707))*vec2(1.4,1.),.108,vec3(.949,.178,.067));
 }
 if(type>.5&&type<1.5&&front){
   vec2 dotlet=vec2(fract(grooves)-.5,(v-.729)*3.612);
   float pollen=smoothstep(.543,.692,u)*spotDisc(dotlet,.227);
   body=mix(body,gold,pollen);
 }
 if(type>2.5){
    if(front)body=ocellus(body,(uv-vec2(.613,.663))*vec2(1.183,1.),.183,petrol*1.5);
    else body=ocellus(body,(uv-vec2(.476,.635))*vec2(1.319,1.),.21,vec3(.224,.437,1.));
 }
 if(type<.5&&front){
    body=mix(body,vec3(.473,.851,.967),(1.-smoothstep(.011,.023,abs(band-.713)))*smoothstep(.41,.631,u));
 }
 body=mix(body,type<.5?vec3(.719,.916,1.):ivory,max(pearl,hem));
 return body*(.871+.128*grain+.088*irid);
}
void main(){
 float d=max(.00001,length(vPos));
 vec3 V=vPos/d;
 vec3 N=normalize(dot(normalSoft,normalSoft)>.25?normalSoft:cross(dFdx(vPos),dFdy(vPos)));
 if(dot(V,N)>.0)N=-N;
 float rim=1.-abs(dot(V,N));
 float rough=noise(part.xy*vec2(521.,218.));
 float irid=clamp(.5+.5*sin(rim*8.73+dot(sun,N)*2.42+part.y*1.531+rough*.101),.0,1.);
 bool wing=pigment.w<2.5;
 vec3 c=pigment.xyz;
 if(wing){
   c=wingColour(part.xy,pigment.w,variety.x,irid,rough);
 }else if(pigment.w<3.5){
   float band=smoothstep(.51,.846,cos(58.49*part.y+1.39));
   c=mix(c,vec3(.793,.773,.647),band*(.43+.341*rough)*(1.-smoothstep(.5,.721,part.y)));
 }else if(pigment.w>4.5&&pigment.w<5.5){
   c+=vec3(.133,.166,.184)*rim+pow(max(.0,dot(reflect(V,N),sun)),22.)*.814;
 }
 float cover=streetShade(squarePoint,N,d);
 float bright=.598+.231*N.y+.324*abs(dot(sun,N));
 vec3 result=lit(c*bright)*(.659+.341*cover);
 if(wing)result+=day*(.183*c+.051*vec3(.391,.718,1.)*rim);
 if(day<.894)result+=lampColour(districtLight(squarePoint.xz),c,.87);
 finish(atmos(max(result,vec3(.009)),vPos),1.);
}
`
export function butterflies(draw, shader) {
  draw(
    'glassWings',
    papillon,
    [
      [2, 0.974, 0.726, 0, 0],
      [1, 5.34, 3.764, 3.033, 0],
      [0, 36.18, 17.33, 9.47, 0],
    ],
    shader(vertex, surface, { mask: castSolid }),
    { live: true, pad: 0.517, span: 13.4 },
  )
}
