import { PlaneGeometry, AdditiveBlending, DoubleSide } from 'three'
import { shader } from '../render.js'
import { placement } from './placements.js'
import { repeat } from './repeat.js'

const candle = `
attribute vec4 siting,stretch,detail;
uniform sampler2D trafficPhase;
varying vec2 halo;
varying vec3 candlePower;
void main(){
 vec3 light=vec3(1.23,.832,.465);
 vec3 p=siting.xyz;
 float strength=detail.z;
 bool red=detail.x>.5;
 float focus=1.;
 if(red){
    float phase=floor(texture2D(trafficPhase,vec2((stretch.w+.5)/1024.,.5)).r*255.+.5);
    p.y+=.369*(1.-phase)*detail.y;
    light=phase<.5?vec3(1.31,.056,.014):phase<1.5?vec3(1.22,.584,.046):vec3(.008,.971,.597);
    vec2 normal=vec2(sin(siting.w),cos(siting.w));
    p.xz+=normal*.194;
    vec2 ray=(eye.xz-modelMatrix[3].xz)-p.xz;
    focus=smoothstep(.23,.911,dot(normal,normalize(ray)));
 }
 vec3 center=bend(modelMatrix[3].xyz+p);
 float d=length(center);
 float night=1.-smoothstep(.07,.719,day);
 float lum=red?mix(.07,.52,night):.641*night;
 candlePower=light*(strength*lum*focus*(1.-smoothstep(172.,495.,d)));
 float r=(red?.843:2.642*strength)*(.813+.414*storm)*(1.+min(.0061*d,2.73));
 halo=position.xy;
 vPos=center*(1.-min(.29,(red?.11:.39)/max(d,.07)))+vec3(halo*r,0.)*mat3(viewMatrix);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
}
`
const corona = `
varying vec2 halo;
varying vec3 candlePower;
void main(){
 float r=length(halo);
 float ghost=exp(-5.73*abs(halo.x)-112.*abs(halo.y));
 float glare=.036/(.041+r*r*3.721)+.356*exp(-38.*r)+.09*ghost;
 finish(candlePower,glare*max(0.,1.-r));
}
`
// Soft light surrounds the source itself. Depth testing at the lamp
// keeps the flare behind a passing streetcar, column or tree branch.
export function halos(survey) {
  const m = shader(candle, corona, {
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  })
  m.forceSinglePass = m.economy.forceSinglePass = true
  const rows = survey.lamps.map(([x, y, z, w]) => placement(x, y, z, 0, 0, 0, 0, w))
  for (let row of survey.batches.head) {
    rows.push(placement(...row.slice(0, 4), row[7], 1, row[5], 1))
  }
  const plane = new PlaneGeometry(2, 2)
  repeat(rows, [[plane, 504, 218]], m, 'coronas', { order: 8, pad: 2.63 })
}
