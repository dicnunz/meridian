import { CanvasTexture, LinearFilter } from 'three'
import { barrel } from './bearing.js'
import { C } from '../../land.js'
// The folded surface has its own terrain and print material. Sample
// exactly the same 2048² height raster as a visitor out on the ridge.
export const insideVertex = `
 attribute vec4 tint;
 uniform vec4 locator;
 varying vec2 sheet;
 varying float model;
 void main(){
   vec3 q=position;
   model=tint.w;
   sheet=uv;
   if(model<.5){
     sheet.x+=locator.x;
     vec2 p=sheet*vec2(C,100000.);
     float h=max(0.,elevation(p).x);
     float relief=smoothstep(0.,.057,.5-abs(sheet.y))*min(.072,h*.0001433);
     float phi=uv.x*6.2831853;
     q+=vec3(-cos(phi),-sin(phi),.0)*relief;
   }
   vec3 offset=modelMatrix[3].xyz-eye+q;
   float a=offset.x/R,si=sin(.5*a),r=R-(eye.y+offset.y);
   vPos=vec3(r*sin(a),offset.y+2.*r*si*si,offset.z);
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;
   placeDepth();
 }
`
export const insideSurface = `
 uniform sampler2D biomes,plateGlass;
 uniform vec4 locator;
 varying vec2 sheet;
 varying float model;
 void main(){
    if(model>.5){
      vec3 ink=texture2D(plateGlass,sheet).rgb;
      finish(atmos(ink*vec3(1.155,1.114,1.045),vPos),1.);
      return;
    }
    vec2 p=sheet*vec2(C,100000.);
    vec3 chart=texture2D(biomes,.5+sheet*vec2(1.,-1.)).rgb;
    vec2 f=elevation(p);
    float h=f.x;
    float coast=smoothstep(-22.,.0,h);
    vec3 sea=mix(vec3(.034,.213,.359),vec3(.119,.556,.64),coast);
    vec3 terrain=mix(sea,mix(chart*vec3(1.142,1.17,1.049),vec3(.873,.849,.781),smoothstep(186.,587.,h)),smoothstep(-3.1,1.,h));
    vec3 dx=dFdx(vPos),dy=dFdy(vPos);
    vec3 n=normalize(cross(dx,dy));
    if(dot(n,vPos)>.0)n=-n;
    float light=.696+.438*max(.0,dot(n,normalize(vec3(-.66,.527,-.43))));
    float side=clamp(dot(n,-normalize(vPos)),.0,1.);
    vec3 c=terrain*light*vec3(1.139,1.182,1.137);
    c+=vec3(.201,.522,.599)*pow(1.-side,3.)*.718;
    vec2 coord=sheet*64.;
    vec2 d=abs(fract(coord+.5)-.5)/max(fwidth(coord),vec2(.0001));
    float edge=1.-smoothstep(.12,.764,min(d.x,d.y));
    c=mix(c,vec3(.974,.897,.658),edge*.21);
    vec2 spoke=sheet-locator.yz;
    spoke.x=fract(spoke.x+.5)-.5;
    spoke.x*=.94248;
    float dist=length(spoke);
    float aa=clamp(fwidth(dist),.0001,.016);
    float pulse=fract(clock*.671);
    float at=abs(dist-.012-.019*pulse);
    float ring=1.-smoothstep(.00116,.00146+aa,at);
    float line=1.-smoothstep(.00084,.00119+aa,abs(dist-.0094));
    float axis=1.-smoothstep(.00055,.00081+aa,min(abs(spoke.x),abs(spoke.y)));
    axis*=smoothstep(.012,.015,dist)*(1.-smoothstep(.024,.027,dist));
    c=mix(c,vec3(.047,.129,.15),.872*(1.-smoothstep(.0108,.0132+aa,dist)));
    c+=vec3(1.26,.762,.31)*line+axis*vec3(.972,.548,.172);
    float spot=1.-smoothstep(.0033,.0041+aa,dist);
    c+=vec3(1.,.54,.098)*(spot*1.838+ring*(1.-pulse)*1.63+.74*exp(-220.*dist));
    c+=vec3(.847,.88,.908)*smoothstep(.0,.002,.002-abs(spoke.y))*.093;
    finish(atmos(c,vPos),1.);
 }
`
export function cabinet(uni, T) {
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 256
  const g = sheet.getContext('2d')
  const tx = new CanvasTexture(sheet)
  tx.magFilter = LinearFilter
  tx.anisotropy = 4
  uni('plateGlass', tx)
  const point = new T.Vector4()
  uni('locator', point)
  let shown = -1
  function paint(i, city) {
    g.fillStyle = '#122b33'
    g.fillRect(0, 0, 1024, 256)
    g.strokeStyle = '#d6984c'
    g.lineWidth = 4
    g.strokeRect(10, 10, 1004, 236)
    g.fillStyle = '#ffcb72'
    g.font = 'bold 27px Arial,sans-serif'
    g.fillText('M E R I D I A N    /    S U R F A C E    S U R V E Y', 44, 53)
    g.fillStyle = '#f8e8c1'
    g.font = 'italic bold 98px Georgia,serif'
    g.fillText(city.name, 38, 158, 787)
    g.font = 'bold 31px Arial,sans-serif'
    g.fillStyle = '#c2e2cf'
    g.fillText(city.detail, 44, 216, 664)
    g.strokeStyle = '#557e76'
    g.beginPath()
    g.moveTo(842, 32)
    g.lineTo(842, 224)
    g.stroke()
    g.textAlign = 'center'
    g.fillStyle = '#ffc977'
    g.font = 'bold 74px Georgia,serif'
    g.fillText(String(i + 1).padStart(2, '0'), 924, 121)
    g.font = 'bold 21px Arial,sans-serif'
    g.fillStyle = '#98bdad'
    g.fillText('SCALE', 924, 166)
    g.font = 'bold 23px Arial,sans-serif'
    g.fillStyle = '#fff2d0'
    g.fillText('1 / 30 000', 924, 202)
    g.textAlign = 'left'
    tx.needsUpdate = true
  }
  return (now) => {
    const { turn, i, point: city } = barrel.pose(now)
    if (shown !== i) {
      paint(i, city)
      shown = i
    }
    point.set(turn, city.x / C, city.z / 100000, i)
  }
}
