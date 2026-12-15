import { shader } from '../../render.js'
import { outdoorVertex } from '../patina.js'
import {
  glassRows,
  glazingBars,
  entrance,
  column,
  wing,
  portal,
  clerestory,
  rib,
  rose,
  coloured,
  garland,
} from './marketHall.js'
// One convex hall. At glancing angles each pane picks up more of the
// opposite wall of the cylinder. A gentle bow in the glass breaks the
// reflected highlight at the individual centre bars.
export function overhead() {
  const panes = shader(
    outdoorVertex,
    `
centroid varying vec4 brush;
centroid varying vec2 tex;
centroid varying vec3 castNormal,plot;
uniform float rainLevel,snowfall;
void main(){
    vec3 N=normalize(cross(dFdx(vPos),dFdy(vPos)));
    float d=max(.01,length(vPos));
    vec3 I=vPos/d;
    if(dot(I,N)>.0)N=-N;
    vec3 colour=brush.rgb;
    float tint=brush.w;
    vec2 uv=tex;
    vec2 pane=fract(uv/vec2(1.479,1.3425));
    float soft=1.-smoothstep(26.,95.,d);
    float edge=max(abs(pane.x-.5),abs(pane.y-.5));
    float wet=rainLevel*(1.-snowfall);
    float oxide=(.35+.65*noise(uv*vec2(5.,1.3)))*(.081+.37*smoothstep(.45,.51,edge));
    vec2 wave=(pane-.5)*.021+vec2(.007,-.004)*sin(dot(plot,vec3(7.21,-5.01,4.9)));
    vec3 normal=normalize(N+vec3(wave.x,wave.y*.687,wave.y));
    float fade=1.-smoothstep(440.,669.,d);
    vec3 R=reflect(I,normal);
    float fresnel=pow(1.-abs(dot(I,normal)),3.);
    float light=pow(max(.0,dot(sun,R)),191.)*day*(1.-storm);
    float dusk=1.-smoothstep(.0,.721,day);
    vec3 sky=air(R)*vec3(.721,.963,1.03);
    vec3 underside=lit(vec3(.147,.272,.265))*(.817+.29*oxide)+dusk*vec3(.183,.146,.089);
    vec3 c=mix(underside,sky,smoothstep(-.32,.23,R.y));
    c*=.52+.611*colour;
    c+=vec3(.98,.844,.576)*(light*.961+.042*oxide);
    float a=.152+.502*fresnel+.351*light+.38*soft*oxide;
    if(tint>1.5){
       float glow=tint>2.5?1.:.47;
       c=mix(c,colour*vec3(1.127,1.066,.821)*glow*(.723+day*.346+light+.486*oxide),.864);
       a=tint>2.5?.751:.843;
    }else{
       float high=smoothstep(22.,46.,d);
       c+=colour*vec3(.056,.061,.077)*(.37+high)*(.53+.47*day);
       a+=high*.139;
       if(soft*wet>.01){
          vec2 streak=uv*vec2(16.31,6.174);
          float rain=noise(streak-vec2(clock*.41,clock*2.72));
          rain=smoothstep(.73,.871,rain)*soft*wet;
          a+=rain*.216;
          c+=vec3(.28,.362,.438)*rain;
       }
    }
    finish(atmos(c,vPos),min(.956,a)*fade);
}`,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
  return panes
}
export function makeHall(draw) {
  const panes = overhead()
  draw('post', column, [
    [2, 11, 4, 0, 0],
    [1, 49, 27, 22, 6],
    [0, 446, 219, 157, 67],
  ])
  draw('bay', wing, [
    [2, 12, 6, 0, 0],
    [1, 51, 23, 24, 0],
    [0, 281, 134, 106, 36],
  ])
  draw('arch', portal, [
    [2, 23, 11, 0, 0],
    [1, 67, 36, 26, 9],
    [0, 336, 208, 121, 61],
  ])
  draw('upper', clerestory, [
    [1, 57, 38, 24, 0],
    [0, 237, 93, 76, 0],
  ])
  draw('tie', rib, [
    [2, 24, 11, 0, 0],
    [1, 74, 36, 61, 17],
    [0, 660, 318, 229, 123],
  ])
  draw('ledger', glazingBars, [
    [2, 32, 11, 0, 0],
    [1, 94, 52, 72, 16],
    [0, 687, 306, 214, 99],
  ])
  draw('front', entrance, [
    [2, 24, 13, 0, 0],
    [1, 86, 41, 64, 19],
    [0, 410, 253, 191, 87],
  ])
  draw('rose', rose, [
    [2, 31, 17, 0, 0],
    [1, 86, 53, 27, 0],
    [0, 412, 263, 135, 53],
  ])
  draw('garland', garland, [
    [2, 19, 6, 0, 0],
    [1, 52, 28, 0, 0],
    [0, 132, 46, 0, 0],
  ])
  draw('panes', glassRows, [[0, 666, 318, 0, 0]], panes, { order: 3.91 })
  draw(
    'roseSeal',
    coloured,
    [
      [1, 64, 26, 0, 0],
      [0, 416, 229, 0, 0],
    ],
    panes,
    { order: 3.97 },
  )
  return panes
}
