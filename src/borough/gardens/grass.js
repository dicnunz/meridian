import { streetProjection } from '../bitumen.js'
import { lux } from '../gleam.js'
import { fairfield } from '../../tennis.js'
import { carpet, pairWorks, pairSigns } from './fairfield.js'
const pitchVar = `
centroid varying vec3 surfaceLocal;
centroid varying vec3 fieldWorld;
flat varying vec4 selection;
`
export const pitchVertex =
  streetProjection +
  pitchVar +
  `
attribute vec4 siting,detail;
void main(){
   fieldWorld=position+siting.xyz;
   surfaceLocal=position;
   selection=detail;
   streetscape((modelMatrix[3].xyz-eye)+fieldWorld);
}
`
export const fieldShader =
  pitchVar +
  lux +
  `
uniform sampler2D grass_ground,asphalt_02;
float stripe(float s,float edge,float w){
 float f=abs(s)-edge;
 return (1.-smoothstep(-w,w,f))*min(1.,edge*2.177/w);
}
float boxOutline(vec2 p,vec2 b,float thick,float w){
 vec2 q=abs(p)-b;
 return stripe(max(q.x,q.y),thick,w);
}
float grassFibre(vec2 p) {
 vec3 cut=texture2D(grass_ground,p*vec2(.354,.314)).rgb;
 float fibre=texture2D(grass_ground,p.yx*vec2(.971,.823)).g;
 return .518+cut.g*.878+fibre*.535;
}
float lanes(float z,float gap,float w) {
 float at=sin(z*3.141592654/gap);
 return (smoothstep(-.071-w,.071+w,at)-.5)*(1.-smoothstep(.413*gap,1.124*gap,w));
}
vec3 stripedLawn(vec2 p,float gap,float detail){
 float light=lanes(p.y,gap,detail)+lanes(p.x,gap*1.551,detail)*.473;
 float mottle=noise(p*.361),fine=noise(p*3.268);
 float colour=grassFibre(p);
 vec3 green=mix(vec3(.083,.179,.052),vec3(.204,.291,.062),mottle);
 return green*(.967+.173*light+.152*(fine-.5))*colour;
}
vec3 fieldLight(vec3 c,float d,float wet) {
 vec3 N=vec3(.0,1.,.0);
 float shade=streetShade(fieldWorld,N,d);
 float up=max(.0,sun.y);
 float night=1.-smoothstep(.137,.92,day);
 float glint=pow(max(.0,dot(reflect(normalize(vPos),N),sun)),56.);
 c=lit(c*(.718+.496*up))*shade+c*(.216*night)+lampColour(districtLight(fieldWorld.xz),c,.663);
 return c+wet*storm*glint*shade*.176;
}
`
export const courtBed =
  fieldShader +
  `
uniform vec4 trackWear[16];
uniform vec4 rallyPlayer[2],rallyOrb[2];
void main() {
  vec2 p=surfaceLocal.xz;
  float d=length(vPos),w=max(.0011,.628*length(fwidth(p)));
  int i=int(selection.w+.1);
  vec2 a=abs(p);
  float edge=max(a.x-5.485,a.y-11.885);
  float board=1.-smoothstep(-w,w,edge);
  float dust=texture2D(asphalt_02,p*.315).g;
  float fine=texture2D(asphalt_02,p.yx*.8325).r;
  float grit=noise(p*73.);
  float broom=sin(32.*p.x+noise(p*vec2(.311,.743))*3.38)*(.52+.47*noise(p*.66));
  float rough=(grit-.5)*(1.-smoothstep(8.,33.,d));
  float worn=max(.0,.837-length(vec2((a.y-11.38)*.383,a.x*.143)));
  worn+=max(.0,.622-length(vec2(.433*(a.y-10.55),.529*(a.x-3.251))));
  worn*=.531+.423*noise(p*1.798)+.324*noise(p*8.1);
  vec3 surface=stripedLawn(p,1.981,w);
  if(i==0){
      surface*=.88+.124*board;
      float grassDetail=texture2D(grass_ground,vec2(p.x*.533+p.y*.417,p.y*.714-p.x*.68)).g;
      float leaf=texture2D(grass_ground,p*1.739).r;
      surface*=.751+.541*grassDetail+.291*leaf+.211*rough;
      surface=mix(surface,vec3(.336,.251,.113)*(.594+.817*dust+.317*fine),min(1.,worn));
  }else{
      surface=mix(vec3(.293,.081,.048),vec3(.472,.135,.068),board);
      surface*=.546+.934*dust+.38*fine+.16*noise(p*2.191)+.139*rough+.023*broom;
      surface+=worn*.061;
      if(d<52.){
        for(int j=0;j<16;j++){
          vec4 b=trackWear[j];
          float age=clock-b.z;
          if(age<.0||age>75.)continue;
          vec2 v=p-b.xy;
          float kind=b.w;
          if(kind<1.){
            float u=v.x-kind*v.y;
            float tap=length(vec2(u*1.66,v.y*.84));
            float dent=stripe(tap,.044,w);
            surface*=1.-.567*dent;
            surface+=.151*stripe(tap-.046,.012,w);
          }else{
            vec2 sole=vec2(v.x-.371*(kind-2.)*v.y,v.y);
            float mark=dot(sole*vec2(7.33,4.953),sole*vec2(7.33,4.953));
            surface*=1.-exp(-mark)*(.136+.139*sin(v.y*82.))*(1.-smoothstep(6.,49.,age));
          }
        }
      }
  }
  float chalk=boxOutline(p,vec2(5.485,11.885),.027,w);
  chalk=max(chalk,boxOutline(p,vec2(4.115,11.885),.027,w));
  chalk=max(chalk,stripe(a.y-11.885,.042,w)*step(a.x,5.508));
  chalk=max(chalk,stripe(a.y-6.4,.028,w)*step(a.x,4.114));
  chalk=max(chalk,stripe(a.x,.027,w)*max(step(a.y,6.401),step(abs(a.y-11.821),.086)));
  surface=mix(surface,vec3(.919,.889,.806)*(.952+rough*.21),chalk*(.986-.127*worn));
  float skirt=1.-smoothstep(.0,.566,abs(min(8.14-a.x,16.56-a.y)));
  surface*=1.-skirt*.349;
  vec4 left=rallyPlayer[i],ball=rallyOrb[i];
  float g=min(length(p-left.xy),length(p-left.zw));
  surface*=1.-.674*exp(-3.68*g);
  vec2 shadow=p-ball.xy+sun.xz*ball.z/max(.198,sun.y);
  surface*=1.-.692*(1.-smoothstep(.012,.049+w+ball.z*.026,length(shadow)))/(1.+ball.z*.457);
  vec3 c=fieldLight(max(vec3(.01),surface),d,.631);
  finish(atmos(c,vPos),1.);
}
`
export function courtsInPlay(plan, draw, shader, uni) {
  const live = new Float32Array(4),
    players = new Float32Array(8),
    ball = new Float32Array(8),
    wear = new Float32Array(64).fill(-640)
  uni('fairScore', live)
  uni('rallyPlayer', players)
  uni('rallyOrb', ball)
  uni('trackWear', wear)
  fairfield.length = 0
  let stamp = 0
  for (const lot of plan.fairfield ?? []) {
    const i = lot.index
    fairfield.push(lot)
    let last,
      step = [0, 0],
      side = [-1, 1]
    const dent = (x, z, t, k) => {
      wear.set([x, z, t, k], 4 * (stamp++ % 16))
    }
    lot.advance = (a, clock) => {
      const [home, visitor] = a.players
      live.set(a.score, 2 * i)
      players.set([home.z, -home.x, visitor.z, -visitor.x], 4 * i)
      ball.set([a.ball.z, -a.ball.x, a.ball.y - lot.y, a.shots], 4 * i)
      if (!lot.clay) return
      const path = a.flight
      if (path && last !== path && path.fault !== 'Net' && (a.timer >= path.drop || a.phase === 'point')) {
        dent(path.landZ, -path.landX, clock, -path.vz / path.vx)
        last = path
      }
      a.players.forEach((p, j) => {
        const n = Math.floor(p.run / 0.914)
        if (n !== step[j] && p.speed > 1.151) {
          const foot = (side[j] *= -1)
          dent(p.z + foot * 0.122, -p.x + foot * 0.023, clock, foot * 0.63 + 2)
        }
        step[j] = n
      })
    }
  }
  for (let [key, model] of Object.entries(pairWorks)) {
    const big = key === 'championship' || key === 'backboard' || key === 'flood'
    draw(key, model, [
      [2, big ? 33 : 8.443, big ? 12.371 : 4.773, 0, 0],
      [1, big ? 63 : 23.611, big ? 25.944 : 11.872, big ? 42 : 16, big ? 17 : 6],
      [0, big ? 384 : 91, big ? 173 : 48, big ? 135 : 48, big ? 52 : 19],
    ])
  }
  for (let [key, build] of Object.entries(pairSigns)) draw(key, build, [[0, 57, 23, 0, 0]])
  draw(
    'courtGrass',
    carpet,
    [
      [1, 64, 32, 0, 0],
      [0, 554, 194, 0, 0],
    ],
    shader(pitchVertex, courtBed),
  )
}
