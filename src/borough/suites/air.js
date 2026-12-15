// Things that move inside the room. Keep the window, the linen, the
// standing water, both taps and the mist on one shader. This
// layer receives the same cylinder projection as the rest of the loft.
import { BufferGeometry, BufferAttribute } from 'three'
import { streetProjection } from '../bitumen.js'
import { housePlan } from './census.js'
import { kitchenTap, basinTap } from './hearth.js'
import { kettle } from './placeSettings.js'

const { PI, sin, cos } = Math
export function installation() {
  const p = [],
    uv = [],
    id = [],
    indices = []
  function panel(part, n, m, f) {
    const base = p.length / 3
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        let u = i / n,
          v = j / m
        p.push(...f(u, v))
        uv.push(u, v)
        id.push(part)
        if (i && j) {
          const a = base + (n + 1) * j + i
          indices.push(a - n - 2, a - n - 1, a - 1, a - 1, a - n - 1, a)
        }
      }
    }
  }
  const { windowWidth: w, windowTop: t, sill: b, mezzanine: h } = housePlan
  panel(0, 1, 1, (u, v) => [(u - 0.5) * w, b + v * (t - b), -0.043])
  // Twenty-two full pleats per half, plus a heavy double-fold hem.
  for (let s of [-1, 1]) panel(1, 242, 21, (u, v) => [5.598 * s, 0.058 + 6.633 * v, -0.403])
  const pleats = indices.splice(6)
  const basin = [3.173, h + 0.183, -10.061]
  panel(2, 58, 1, (u, v) => [
    basin[0] + sin(u * PI * 2) * v * 0.451,
    basin[1],
    basin[2] + cos(u * PI * 2) * v * 0.981,
  ])
  const mouths = [kitchenTap, basinTap]
  for (let i = 0; i < 2; i++) {
    const { x, y, z, d } = mouths[i]
    const top = y + (i ? 0.219 : 0.327) - 0.071
    const end = z + (i ? 0.092 : 0.119) * 2 - d * 0.5 - 0.045
    panel(3 + i, 1, 1, (u, v) => [x + (u - 0.5) * 0.38, y - 0.135, end + (v - 0.5) * 0.237])
    panel(5 + i, 12, 27, (u, v) => [x, top + (y - 0.136 - top) * v, end])
  }
  panel(7, 17, 39, (u, v) => [3.173, h + 0.977, -10.781])
  // Tiny splashes leave the spout with the flow and turn into droplets.
  for (let i = 0; i < 3; i++) {
    const a = i === 2 ? { x: 3.173, y: h + 0.193, z: -10.781 } : { ...mouths[i] }
    if (i !== 2) {
      a.z += (i ? 0.092 : 0.119) * 2 - a.d * 0.5 - 0.045
      a.y -= 0.132
    }
    for (let j = 0; j < 34; j++) {
      panel(8 + i, 1, 1, () => [a.x + (j + 1) * 0.0002, a.y, a.z])
    }
  }
  // Intersection of the view ray with layered volumes above the spout.
  for (let j = 0; j < 5; j++)
    panel(11 + j, 1, 1, () => [kettle.x + 0.189, kettle.y + 0.183, kettle.z + 0.056])
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setAttribute('fitting', new BufferAttribute(new Uint8Array(id), 1))
  g.setIndex(indices)
  // The net curtain must contribute its own depth for ambient occlusion.
  // Otherwise details a kilometre away are embossed onto the linen.
  const cloth = new BufferGeometry()
  for (const [key, a] of Object.entries(g.attributes)) cloth.setAttribute(key, a)
  cloth.setIndex(pleats)
  return { air: g, cloth }
}
const varying = `
uniform vec2 roomAxis;
uniform vec4 switches,roomTime,deckInfo,flowRates;
uniform vec3 guildPaint,guildLinen,guildTrim;
flat varying float part;
varying vec2 cut;
varying vec3 local;
varying vec3 details;
`
export const airVertex =
  streetProjection +
  varying +
  `
attribute float fitting;
float amount(float k){return k<.5?flowRates.x:k<1.5?flowRates.y:flowRates.z;}
void main(){
   vec3 p=position;
   float t=roomTime.y;
   float j=fitting;
   part=j;
   cut=uv;
   float u=uv.x,v=uv.y;
   details=vec3(.0);
   if(j==1.){
      float s=sign(p.x),opening=clamp(switches.y+deckInfo.w*(1.-v)*.123*switches.y*(1.-switches.y),.0,1.);
      float wave=sin(v*6.3+t*.713+s)+.5*sin(v*8.526-t*.771+u*21.);
      float a=138.2300768*u+(.246*wave+.14*sin(u*61.))*(1.-v);
      float f=sin(a);
      float span=mix(.613,5.642,opening);
      p.x-=s*span*u;
      p.z+=f*(.069+.016*sin(3.6*v+u*23.674))+.015*wave*(1.-v)+s*.006;
      p.y-=.011*cos(a)+.008*sin(20.*u);
      details=vec3(f,cos(a)*s,s);
   }
   if(j==2.){
      if(flowRates.w<.002){gl_Position=vec4(3.,3.,3.,1.);return;}
      vec2 centre=vec2(3.173,-10.061);
      float radius=mix(.646,.701,smoothstep(.0,.055,flowRates.w))+.414*flowRates.w;
      p.xz=centre+(p.xz-centre)*radius;
      p.y+=flowRates.w;
   }
   if(j>=3.&&j<=10.){
      float k=j<5.?j-3.:j<8.?j-5.:j-8.;
      float f=amount(k);
      if(f<.003){gl_Position=vec4(3.,3.,3.,1.);return;}
      if(j>=5.&&j<=7.){
         float wave=sin(v*38.74+t*18.)*.066;
         float a=6.2831853*u;
         float r=(k==2.?.018:.0116)*sqrt(f)*(1.-.337*v)*(1.+wave+.053*sin(v*18.3-t*31.3));
         p.xz+=r*vec2(sin(a),cos(a))+v*vec2(.001*sin(v*13.3+t*11.),.0019*cos(v*11.5-t*10.));
         if(k==2.)p.y-=v*(.784-flowRates.w);
      }
      details=vec3(k,f,.0);
      if(j>=8.){
         float seed=round((p.x-(k<.5?-3.91:k<1.5?1.867:3.173))*5000.);
         float age=fract(t*(3.86+.978*sin(seed*3.11))+seed*.851);
         float a=seed*2.39996;
         float r=.003*(1.244-.449*age);
         p.xz+=vec2(sin(a),cos(a))*age*(.05+.033*sin(seed*17.4));
         p.y+=age*(1.-age)*(.178+.096*cos(seed*17.168))*f;
         if(k==2.)p.y+=flowRates.w;
         p+=vec3((u-.5)*r,.0,(u-.5)*r*sin(a)) + vec3(.0,(v-.5)*.006,.0);
         details.z=age;
      }
   }
   if(j>=11.){
     float heat=deckInfo.z;
     if(heat<.004){gl_Position=vec4(3.,3.,3.,1.);return;}
     vec3 d=modelMatrix[3].xyz-eye+mat3(modelMatrix)*p;
     vec2 sight=normalize(vec2(d.x*roomAxis.x-d.z*roomAxis.y,d.x*roomAxis.y+d.z*roomAxis.x));
     float layer=(j-13.)*.016;
     p.xz+=vec2(-sight.y,sight.x)*(u-.5)*.436+sight*layer;
     p.y+=v*.711;
     details=vec3(layer,heat,0.);
   }
   local=p;
   streetscape(modelMatrix[3].xyz-eye+mat3(modelMatrix)*p);
}
`
const patterns = `
float dropsOnGlass(vec2 q,float t,float count){
   vec2 uv=vec2(q.x,q.y*.78)*count;
   float seed=hash(vec2(floor(uv.x),41.));
   uv.y+=seed*12.;
   float drift=.19*t*(.76+seed*.617);
   if(seed<.27)uv.y+=3.137*(drift+.061*sin(drift*21.+seed*6.28));
   vec2 id=floor(uv);
   float k=hash(id+7.56);
   vec2 f=fract(uv)-.5;
   f.x+=.371*sin(k*153.71);
   if(seed<.27)f.x+=.014*cos(q.y*45.1+t);
   f.y+=.236*sin(k*41.);
   float rad=.018+.061*k*k;
   float sd=length(f)-rad;
   float blur=clamp(.342*length(fwidth(q))*count,.015,.168);
   float coverage=1.-smoothstep(-blur,blur,sd);
   float shell=smoothstep(-rad,.001+blur,sd);
   float lobe=(1.-smoothstep(.009,.024+blur,length(f+vec2(.18,.541)*rad)));
   float glow=clamp(.27+.71*shell-5.284*f.y+.739*lobe,.0,1.33);
   float trail=(1.-smoothstep(.001,.028+blur,abs(f.x)))*max(.0,1.-f.y*1.736)*step(.0,f.y)*step(seed,.27);
   return (coverage*glow+.227*trail)*smoothstep(.08,.31,k);
}
vec4 pane(vec3 p,vec3 view,float t) {
  float flash=stormPulse.w;
  float ambient=day+.11;
  float glancing=1.-abs(view.z);
  float strength=.016+.166*glancing*glancing;
  float rain=.0;
  float fade=1.-smoothstep(2.379,8.636,length(vPos));
  #ifndef ECONOMY
    if(storm>.04&&fade>.01){
       rain=dropsOnGlass(p.xy,t,10.92);
       rain+=.882*dropsOnGlass(p.xy+vec2(75.,83.),t,21.4);
       rain+=.463*dropsOnGlass(p.xy*.714+vec2(33.,6.),t,64.);
       rain*=fade*storm;
    }
  #endif
  float modulator=.41+.43*noise(p.xy*vec2(13.,.492));
  float window=abs(fract(p.x/1.822+.5)-.5);
  float edge=1.-smoothstep(.0,.09,window);
  vec3 tint=mix(guildPaint*.63,vec3(.591,.723,.79),.53);
  vec3 colour=mix(tint*(.313+.671*ambient),vec3(.9,.95,.98)*(.391+.64*ambient+flash),min(1.,rain*1.795));
  float film=.087*edge*modulator+.017*noise(p.xy*vec2(29.121,1.553));
  return vec4(colour,clamp(strength+film+.82*rain,.0,.85));
}
vec4 linen(vec3 view,vec3 p,vec2 uv){
  float u=uv.x,v=uv.y;
  float fold=.5-.5*details.x;
  float spread=switches.y;
  float x=min(u,1.-u),y=min(v,1.-v);
  vec2 seam=min(uv,1.-uv)*vec2(5.614,6.63);
  vec2 weight=smoothstep(vec2(.032,.073),vec2(.041,.081),seam);
  float border=1.-weight.x*weight.y;
  // Layered loom patterns below the screen's sampling limit fade
  // into a continuous warm-white diffuse surface.
  vec2 q=uv*vec2(5.614,6.63);
  float grain=noise(q*vec2(139.,3.27));
  float thread=sin(q.x*1383.)*.036+cos(q.y*1986.)*.039;
  thread*=1.-smoothstep(.001,.005,length(fwidth(q)));
  float jacquard=.038*sin(q.y*318.+grain)*cos(q.x*231.)*(1.-smoothstep(.003,.021,length(fwidth(q))));
  float stripe=1.-smoothstep(.0,.0025,abs(fract(uv.x*11.)-.5));
  float silk=.891+.143*grain+thread+jacquard-.116*stripe;
  vec2 gaps=abs(fract(vec2(p.x,p.y-3.41)/vec2(1.822,3.162)+.5)-.5);
  float mullion=1.-smoothstep(.01,.095,min(gaps.x,gaps.y));
  float lower=smoothstep(.0,.49,p.y);
  float top=smoothstep(.0,.754,6.699-p.y);
  float crease=mix(.46,.648,spread)+mix(.423,.311,spread)*fold+.14*details.y*view.x;
  float lit=day*(1.-storm*.489)*(.612+.38*spread)*(1.-.311*mullion);
  vec3 dark=mix(vec3(.843,.77,.616),guildLinen,.396);
  vec3 sheet=dark*(.156+switches.x*.36)+vec3(.946,.994,1.)*lit;
  sheet*=silk*crease*(.81+.19*lower)*(.566+.434*top);
  sheet+=.014+.161*stormPulse.w;
  float piping=(1.-smoothstep(.003,.006,abs(seam.y-.162)))*step(.5,1.-v);
  if(v<.029||border>.002){
    sheet*=mix(vec3(1.),guildLinen,.34*border);
    sheet=mix(sheet,guildTrim*(.421+lit),piping*.782);
  }
  float opacity=clamp(.984-.163*spread+.096*(1.-fold)+.183*border,.0,.992);
  return vec4(sheet,opacity);
}
`
export const airFragment =
  varying +
  patterns +
  `
void main(){
   vec3 d=normalize(vPos);
   vec3 view=vec3(roomAxis.x*d.x-roomAxis.y*d.z,d.y,roomAxis.y*d.x+roomAxis.x*d.z);
   float t=roomTime.y;
   vec4 c;
   if(part==0.)c=pane(local,view,t);
   else if(part==1.)c=linen(view,local,cut);
   else if(part<5.){
      bool bath=part==2.;
      vec2 point=bath?local.xz-vec2(3.173,-10.781):(cut-.5)*vec2(.38,.237);
      float dist=length(point);
      float waves=dist*213.-t*23.;
      float ripple=sin(waves+.6*sin(waves*.547))*(bath?flowRates.z:details.y)/(1.+dist*13.);
      vec2 drift=vec2(.437*t,.54*t);
      float shade=noise(point*vec2(11.4,7.7)+drift)*.477+noise(point*vec2(3.19,4.31)-drift)*.523;
      vec3 tint=mix(vec3(.266,.579,.633),vec3(.808,.908,.887),shade);
      float glint=pow(max(.0,1.-abs(view.y)),3.);
      vec3 colour=tint*(.94+.56*ripple+.11*glint)*(.22+.56*switches.x+.271*day);
      if(bath){
          // Shallow ripples perturb a reflection of the green tile,
          // narrow ceiling light and gilt lamp opposite the tub.
          vec2 fall=point/max(.021,dist);
          vec2 tilt=fall*ripple*.19;
          tilt+=.031*(vec2(noise(point*21.52+drift),noise(point.yx*16.373-drift*.831))-.5);
          tilt+=.057*(vec2(shade,noise(point.yx*7.27-drift))-.5);
          vec3 ray=reflect(view,normalize(vec3(tilt.x,1.,tilt.y)));
          float w=min(.611/max(.01,ray.x),2.841/max(.01,-ray.x));
          float l=min(.599/max(.01,-ray.z),2.183/max(.01,ray.z));
          vec3 hit=local+min(w,l)*ray;
          vec2 tile=abs(fract((w<l?hit.zy:hit.xy)*vec2(7.16,9.617))-.5);
          vec3 wall=mix(vec3(.113,.202,.168),vec3(.423,.413,.317),.39*smoothstep(.42,.5,max(tile.x,tile.y)));
          vec3 lamp=normalize(vec3(1.867,5.208,-11.181)-local);
          float edge=abs(length(lamp-ray)-.213);
          float halo=1.-smoothstep(.012,.037,edge);
          vec3 shine=mix(wall,vec3(.776,.659,.464),smoothstep(5.65,5.72,hit.y));
          shine+=vec3(1.51,1.183,.765)*halo*switches.x;
          vec3 down=normalize(vec3(3.039,6.893,-9.815)-local);
          shine+=vec3(1.991,1.591,.929)*switches.x*(1.-smoothstep(.018,.098,length(down-ray)));
          float fresnel=.122+.73*pow(max(.0,1.-abs(view.y)),2.);
          vec3 water=vec3(.294,.583,.589)*(.812+.253*shade+.256*ripple);
          colour=mix(water,shine,fresnel)+.112*ripple;
          colour*=.24+.674*switches.x+.133*day;
          c=vec4(colour,.256+.327*flowRates.w+.578*fresnel);
      }else c=vec4(colour,details.y*.536*(1.-smoothstep(.052,.115,dist)));
   }else if(part<8.){
      float a=cut.x*6.2831853;
      float motion=sin(cut.y*93.47-t*18.)*.098;
      float flow=cos(a+motion+atan(view.x,view.z))*.5+.5;
      float edge=1.-smoothstep(.017,.11,abs(flow-.54));
      float streak=sin(3.*a+cut.y*17.4-t*8.);
      vec3 col=mix(vec3(.378,.598,.596),vec3(.953,.97,1.0),flow);
      col=col*(.47+.48*switches.x+.29*day)+edge*.293;
      c=vec4(col,details.y*(.353+.43*edge+.081*streak));
   }else if(part<11.){
      float alpha=(1.-smoothstep(.0,.49,length(cut-.5)))*details.y;
      c=vec4(vec3(.911,.943,.963)*(.447+.501*switches.x+.331*day),alpha*(1.-details.z));
   }else{
      float h=cut.y;
      vec2 q=vec2(cut.x-.5,h);
      float lag=t*2.68-h*12.;
      float v=noise(vec2(h*4.72-t*.864,details.x*3.+t*.166));
      float width=.031+h*.329;
      float u=q.x+(.192*sin(lag)+.357*sin(h*5.3+t*.917)+v*.614)*width;
      vec2 a=vec2(u*17.+part*1.553,h*6.941-t*2.531);
      float swirl=.05+.617*noise(a)+.531*noise(2.38*a);
      float alpha=.178*swirl*(1.-smoothstep(.0,width,abs(u)))*smoothstep(.0,.124,h)*(1.-smoothstep(.036,1.,h));
      alpha*=.374+.64*details.y;
      c=vec4(vec3(.82,.881,.927)*(.376+.389*day+.431*switches.x),alpha*details.y);
   }
   finish(atmos(c.rgb,vPos),c.a);
}
`
