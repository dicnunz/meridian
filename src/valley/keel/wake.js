import {geo} from '../../batch.js'
import {wrap} from '../../land.js'
const across=11,rows=65
export function wakeSheet(){
  const count=rows*across
  const p=new Float32Array(count*3),st=new Float32Array(count*2),tri=[]
  for(let i=0;i<rows-1;i++)for(let j=0;j<across-1;j++){
    const k=i*across+j
    tri.push(k,k+1,k+across,k+across,k+1,k+across+1)
  }
  return geo({position:[p,3],uv:[st,2]},tri)
}
// Lay the V in the water the boat actually passed through. A frozen
// frame or an abrupt camera change gives the same arc without a trail
// buffer. No wash on a yacht that is tied to a landing.
export function imprint(w,o){
  const sheet=w.geometry.attributes
  const scale=o.scale
  const current={}
  let k=0
  w.position.set(o.x,0,o.z)
  for(let i=0;i<rows;i++){
    const v=i/(rows-1)
    const z=7.974-v*(20.+20.*v)
    const width=3.129+.329*Math.max(0,6-z)
    let x=o.dx*z*scale,y=o.dz*z*scale,dx=o.dx,dz=o.dz
    if(z< -6&&o.raised){
      const age=(-6-z)*scale/o.speed
      o.track.sample(o.time-age,current)
      dx=current.dx;dz=current.dz
      x=wrap(current.x-o.x)-6*dx*scale
      y=(current.z-o.z)-6*dz*scale
    }
    for(let j=0;j<across;j++){
      const d=(2*j/(across-1)-1)*width
      sheet.position.setXYZ(k,x+d*dz*scale,o.speed,y-d*dx*scale)
      sheet.uv.setXY(k,d,z)
      k++
    }
  }
  sheet.position.needsUpdate=sheet.uv.needsUpdate=true
}
export const driftVertex=`
 varying vec2 lineAt,site;
 varying float speed;
 void main(){
   lineAt=uv;
   site=position.xz+modelMatrix[3].xz;
   speed=position.y;
   float h=lakeAt(site,-4.).z;
   project(vec3(site.x,h+.016+.006*windForce(),site.y));
 }`
export const driftLight=`
 varying vec2 lineAt,site;
 varying float speed;
 void main(){
  if(mirroring)discard;
  float range=length(vPos);
  float x=abs(lineAt.x),z=lineAt.y;
  float swell=smoothstep(.171,4.187,speed);
  float a=noise(site*.953+clock*vec2(.09,.217));
  float b=noise(site*3.241+clock*vec2(.317,.118));
  float c=noise(site*14.155-clock*.228);
  float cloud=a*.21+b*.47+c*.32;
  float gap=z/6.19;
  float beam=1.588*(1.-(z>0.?.977:.396)*gap*gap);
  float ends=smoothstep(5.505,6.836,abs(z));
  float dist=max(x-beam,abs(z)-6.031);
  float touch=exp(-max(.0,dist)*1.586)*(1.-ends);
  float leading=5.886-z;
  float front=max(.0,leading);
  float width=.237+.029*front;
  float edge=x-.189-.359*front+(a+b-1.)*(.124+.037*front);
  float shoulder=abs(edge+.161*sin(z*1.742+b));
  float bow=exp(-shoulder/width);
  float wing=exp(-abs(edge+width*2.13)/(.274+width));
  float skim=.47+.46*cos((x+.29*z)*5.546+1.923*a);
  float side=exp(-max(.0,dist)*2.128)*(1.-ends);
  float foam=side*(.194+.523*smoothstep(1.574,6.107,z))+.775*bow+.614*wing*skim;
  float prop=exp(-.804*x)*smoothstep(4.011,7.346,-z);
  float shell=.139+.03*front;
  float roll=1.-smoothstep(.009,.421,abs(dist-.136-.041*sin(z*8.193+clock*2.34)));
  float lip=roll*smoothstep(.0,4.76,z)*(1.-smoothstep(5.989,6.38,z));
  foam+=lip*(.487+.317*a);
  foam+=.731*prop+.316*exp(-abs(x-1.387-.196*max(.0,-z-6.))/shell)*smoothstep(4.316,6.43,-z);
  foam*=swell*(1.-smoothstep(8.,35.,front))*smoothstep(-.668,1.219,leading);
  foam*=smoothstep(.096,.751,cloud);
  foam+=.517*lip*swell*smoothstep(.091,.71,cloud);
  vec3 dark=vec3(.037,.133,.138);
  vec3 froth=mix(vec3(.411,.709,.73),vec3(.943,.987,.96),smoothstep(.016,.614,foam));
  vec3 col=mix(dark,froth,smoothstep(.017,.216,foam));
  float cover=min(.932,.553*touch+foam*.889)*(1.-smoothstep(87.,181.,range));
  if(cover<.003)discard;
  finish(atmos(lit(col),vPos),cover);
 }`
