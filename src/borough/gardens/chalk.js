import { fieldShader, pitchVertex } from './grass.js'
import { streetProjection } from '../bitumen.js'
import { stands, pitchMesh, ovalMesh, netMesh } from './grounds.js'
const chalk =
  fieldShader +
  `
uniform vec4 sportShade[9];
uniform sampler2D playbills;
vec3 trackSurface(vec2 p,float d,float w){
   vec2 axis=vec2(71.532,44.315);
   vec2 q=p/axis;
   vec2 unit=normalize(q);
   float gap=(length(q)-1.)/length(unit/axis);
   // A closest-point correction for the outermost bends.
   vec2 n=normalize(unit/axis);
   vec2 r=normalize((p-gap*n)/axis);
   gap=dot(normalize(r/axis),p-axis*r);
   float t=gap/1.107;
   float mark=stripe(fract(t+.5)-.5,.025,w);
   float outer=stripe(abs(t)-3.,.049,w);
   vec2 finishing=vec2(p.x+5.781,p.y-44.314);
   if(p.y>0.){
     float slash=finishing.x-.052*finishing.y;
     float seam=stripe(slash,.063,w);
     mark=max(mark,seam);
     float lane=clamp(floor(t+3.)+1.,1.,6.);
     vec2 digit=vec2((t+3.-lane)*(-1.324)-.17,.86*slash-.194);
     if(all(greaterThan(digit,vec2(.0)))&&all(lessThan(digit,vec2(1.)))){
        vec2 fig=vec2(mod(lane,5.),floor(lane*.2));
        vec2 u=vec2(.25,.875)+vec2(.05,-.0625)*(fig+vec2(digit.x,1.-digit.y));
        mark=max(mark,texture2D(playbills,u).r);
     }
     float stagger=angleToDistance(p,r);
     mark=max(mark,stripe(stagger-5.77-6.954*floor(t+3.),.04,w));
   }
   float at=atan(p.x,p.y);
   float stepMarks=stripe(fract(at*5.09295818+.5)-.5,.0018,w*.113);
   mark=max(mark,stepMarks*step(.283,abs(fract(t)-.5)));
   float gravel=texture2D(asphalt_02,p.yx*.479).r;
   float grit=texture2D(asphalt_02,p*.234).r;
   vec3 surface=vec3(.364,.076,.045)*(.647+.616*gravel+.364*grit);
   surface*=1.-.142*exp(-sqDist(fract(t)-.5)*17.)-.119*noise(81.*p);
   surface=mix(surface,vec3(.827,.692,.382),outer);
   surface=mix(surface,vec3(.841,.837,.708),mark*(.837+.151*grit));
   return surface;
}
void main(){
   vec2 p=surfaceLocal.xz;
   float d=length(vPos),w=max(.0013,.577*length(fwidth(p)));
   vec3 surface;
   if(selection.w>.5){
      surface=trackSurface(p,d,w);
   }else{
      vec2 q=abs(p);
      float circle=stripe(length(p)-9.15,.056,w);
      float ring=max(circle,stripe(length(p),.145,w));
      vec2 halfPitch=vec2(46.,23.47);
      float edge=boxOutline(q,halfPitch,.056,w);
      float painted=max(edge,max(ring,stripe(p.x,.056,w)*step(q.y,23.476)));
      float penaltyArea=boxOutline(vec2(q.x-37.75,p.y),vec2(8.25,20.16),.061,w);
      float sixYards=boxOutline(vec2(q.x-43.25,p.y),vec2(2.75,9.16),.058,w);
      vec2 spot=vec2(q.x-35.,p.y);
      float arc=stripe(length(spot)-9.15,.059,w)*step(q.x,29.5);
      float corner=stripe(length(q-halfPitch)-1.,.055,w)*step(max(q.x-46.,q.y-23.47),.0);
      painted=max(painted,max(corner,max(arc,stripe(length(spot),.132,w))));
      painted=max(painted,max(penaltyArea,sixYards));
      vec3 lawn=stripedLawn(p.yx,5.75,w);
      float turf=texture2D(grass_ground,p*1.538).r;
      lawn*=.786+.606*turf+.114*noise(p*68.4);
      float soil=noise(p*2.383);
      float worn=exp(-dot(spot,spot)*2.113)+exp(-dot(p,p)*.245);
      vec2 mouth=(q-vec2(45.447,.872))*vec2(.559,.323);
      worn+=1.172*exp(-dot(mouth,mouth));
      lawn=mix(lawn,vec3(.247,.173,.071)*(.647+.547*soil)+turf*.084,clamp(worn*(.27+.742*soil),.0,.96));
      float turfBlades=.782+.202*turf+.175*noise(p*163.6);
      surface=mix(lawn,vec3(.94,.925,.824)*turfBlades,painted);
      if(d<48.){
        float ao=1.;
        for(int i=0;i<9;i++){
           vec4 at=sportShade[i];
           if(at.w<.001)continue;
           vec2 v=p-at.xy;
           ao*=1.-.63*exp(-dot(v,v)/(at.w*at.w))/(1.+2.7*max(.0,at.z));
        }
        surface*=ao;
      }
   }
   finish(atmos(fieldLight(surface,d,.474),vPos),1.);
}
`
const chalkSource =
  fieldShader +
  `
float sqDist(float x){return x*x;}
float angleToDistance(vec2 p,vec2 r){
  float t=-atan(r.x,r.y);
  // Quadrature from the south straight to the staggered lines.
  float a=t*.211325,b=t*.788675;
  return .5*t*(length(vec2(71.532*cos(a),44.315*sin(a)))+length(vec2(71.532*cos(b),44.315*sin(b))));
}
` +
  chalk.slice(fieldShader.length)
const twineVar = `
varying vec2 meshPt;
varying float gauge;
uniform vec4 netHit[2];
uniform float atGoal;
`
const twineV =
  streetProjection +
  twineVar +
  `
attribute vec4 siting,detail,tint;
void main(){
  vec3 p=position;
  vec4 hit=detail.w<.0?netHit[0]:netHit[1];
  if(detail.w==atGoal){
     gl_Position=vec4(3.,3.,3.,1.);
     return;
  }
  float distanceFrom=length(p-hit.xyz);
  float age=hit.w-distanceFrom*.049;
  float hem=smoothstep(.0,.418,p.z)*smoothstep(.029,.381,p.y);
  if(age>.0&&age<2.7){
     float pulse=sin(age*22.347)*exp(-age*5.247);
     float fall=hem*exp(-distanceFrom*1.176);
     p.z+=.671*pulse*fall;
     p.y+=.21*fall*pulse;
     p.x+=.614*pulse*fall*smoothstep(2.798,3.66,abs(hit.x))*sign(hit.x);
  }
  meshPt=tint.w==1.?position.xy:tint.w==2.?position.xz:position.zy;
  gauge=tint.w;
  vec3 world=siting.xyz+vec3(detail.w*p.z,p.y,-detail.w*p.x);
  streetscape((modelMatrix[3].xyz-eye)+world);
}
`
const twineF =
  twineVar +
  `
void main(){
  vec2 uv=meshPt*vec2(8.88,8.71);
  vec2 edge=abs(fract(uv+.5)-.5);
  vec2 w=clamp(fwidth(uv),.001,1.);
  vec2 h=1.-smoothstep(.014-w*.604,.014+w*.604,edge);
  h*=min(vec2(1.),.049/w);
  h=mix(h,vec2(.033),smoothstep(.357,.987,w));
  float shade=1.-(1.-h.x)*(1.-h.y);
  if(shade<.001)discard;
  float d=length(vPos);
  float alpha=min(1.,shade*1.486)*(1.-smoothstep(72.,142.,d));
  vec3 base=lit(vec3(.684,.729,.663))+.112;
  finish(atmos(base,vPos),alpha);
}
`
export function pitchWorks(plan, draw, shader, uni) {
  const grass = shader(pitchVertex, chalkSource)
  const areas = [
    ['pitch', pitchMesh],
    ['athletics', ovalMesh],
  ]
  const glints = new Float32Array(36),
    net = new Float32Array(8)
  uni('atGoal', 0)
  uni('sportShade', glints)
  uni('netHit', net)
  for (let [name, f] of areas)
    draw(
      name,
      (b, k) => f(b, k, plan.pitch),
      [
        [2, 22, 11, 0, 0],
        [1, 132, 55, 0, 0],
        [0, 972, 488, 0, 0],
      ],
      grass,
    )
  const silk = shader(twineV, twineF, { transparent: true, depthWrite: false })
  silk.forceSinglePass = silk.economy.forceSinglePass = true
  draw(
    'goalNet',
    netMesh,
    [
      [1, 23, 9, 0, 0],
      [0, 162, 77, 0, 0],
    ],
    silk,
    { order: 0.32, pad: 0.77 },
  )
  for (let [key, make] of Object.entries(stands)) {
    const far = key === 'towerFlood' || key.startsWith('coach')
    draw(key, make, [
      [2, far ? 26 : 9.467, far ? 11 : 4.698, 0, 0],
      [1, far ? 79 : 34.627, far ? 32 : 16.242, far ? 37 : 19, far ? 12 : 7],
      [0, far ? 626 : 222, far ? 229 : 94, far ? 207 : 64, far ? 72 : 27],
    ])
  }
  return { glints, net }
}
