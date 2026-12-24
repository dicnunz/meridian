import {school} from '../../meridian2/src/shoals.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {rng} from '../../meridian2/src/land.js'
import {swimplan} from './reef-steer.mjs'
const {sin,cos,min,max,floor,sqrt,exp,abs}=Math
const reserve = [
  school(106.93, -6.94, -25888.41, 0, 19, 1.529, 7212),
  school(102.08, -8.89, -25895.76, 1, 12, 3.261, 5344),
  school(99.43, -5.08, -25882.213, 2, 5, 4.317, 83554),
  school(103.92, -4.763, -25893.167, 3, 47, 3.248, 24990),
  school(110.01, -7.259, -25882.054, 2, 4, 1.745, 93178)]
const R=rng(1104)
const step=.125
function places(t){
 const list=[]
 for(const {id,x,y,z,radius,bias,spin,individuals} of reserve){
  const a=bias+spin*t+.142*sin(t*.169+bias), ax=cos(a),az=sin(a),phi=bias*.48
  for(const f of individuals){
    const yy=y+f.dy+.309*sin(.649*t+.22*f.phase)+.079*sin(f.drift*t)
    const q=f.drift*t+f.phase
    const u=ax*radius+f.u+.271*cos(q),v=az*radius*.741+f.v+.36*sin(.892*q)
    list.push(x+u*cos(phi)-v*sin(phi),yy,z+u*sin(phi)+v*cos(phi),f.length,id)
  }
 }
 return new Float32Array(list)
}
const cached=Array.from({length:Math.floor(305/step)},(_,i)=>places(i*step))
const rate=1-exp(-3.37*step)
const params=[
 [0,289],[-1.82,-.96],[-2.61,-1.96],[1.6,3.65],[4.06,6.7],[-.93,.83],[.07,.315],[-.12,.35],[1.26,2.81],[2.72,3.47],[5.85,8.23],[8.25,10.41],[.73,1.26]]
function grade(plan,inspect=false){
 let x=112.7,y=-6.2,z=-25886.8,vx=0,vy=0,vz=0,g=0,quiet=0,saw=0
 for(let i=0;i<=80;i++){
  const t=i*step
  const {yaw,pitch,w,dn}=swimplan(t,plan)
  const sx=sin(yaw),cx=cos(yaw),sy=sin(pitch),cy=cos(pitch)
  if(i){
    vx+=((w?2.17*sx*cy:0)-vx)*rate
    vy+=(max(-1,(w?sy:0)-(dn?1:0))*2.17*.93-vy)*rate
    vz+=((w?-2.17*cx*cy:0)-vz)*rate
    x+=step*vx;y+=step*vy;z+=step*vz
  }
  const list=cached[i+Math.round(plan[0]/step)]
  let score=0,n=0,present=0
  for(let j=0;j<list.length;j+=5){
    let dx=list[j]-x,dy=list[j+1]-y,dz=list[j+2]-z
    const am=sx*dx-cx*dz,dep=cy*am+sy*dy
    if(dep<.41||dep>10)continue
    const length=list[j+3]
    const xx=(cx*dx+sx*dz)/dep,yy=(cy*dy-sy*am)/dep
    const d=dx*dx+dy*dy+dz*dz
    if(d<1.28||abs(xx)>.89||abs(yy)>.49)continue
    score+= (1-.76*min(1,.91*xx*xx+2.5*yy*yy))*length**1.99*22/(d+1)
    n++
    if(d<9.2)present|=1<<list[j+4]
  }
  if(inspect&&i%4===0)console.log([t,...[x,y,z].map(k=>k.toFixed(2)).map(Number),n,+score.toFixed(2),present].join(' '))
  saw|=present
  if(score<.38)quiet++
  else quiet=0
  g+=min(1.15,score*.533)+.091*min(score,5)-.058*quiet
 }
 return g+2*(saw%2)+2*((saw>>1)%2)+9*((saw>>2)%2)
}
let ranked=[]
for(let round=0;round<13;round++){
 for(let j=0;j<500;j++){
  const seed=round&&j>29?ranked[(R()*26)|0].p:null
  const p=params.map(([m,x],i)=>seed==null?m+(x-m)*R():min(x,max(m,(i===0&&j%4===2?m+(x-m)*R():seed[i]+(i?x-m:13)*(R()-.5)*(.38/(1+round*.31))))))
  const s=grade(p)
  ranked.push({s,p})
 }
 ranked.sort((a,b)=>b.s-a.s)
 const use=new Set()
 ranked=ranked.filter((o,i)=>{const k=Math.round(o.p[0]*.25);if(use.has(k)&&i>2)return false;use.add(k);return true}).slice(0,54)
}
const r=ranked[0]
console.log(r)
grade(r.p,true)
writeFileSync('work/troutruns.json',JSON.stringify(ranked))
