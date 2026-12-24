import {existsSync,mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {fieldAngle} from '../../src/photography.js'
import {fleetNear} from '../../src/valley/keel/traffic.js'
import {free,footprint} from '../press-shots/health.mjs'
const folder='studio/trailer/lab/shots',now=()=>new Date().toISOString().slice(11,19)
const {sin,cos,PI,hypot,atan2,abs,pow}=Math
const mix=(a,b,t)=>a+t*(b-a)
function aim(from,to,opts){
 const [x,y,z]=from, [a,b,c]=to
 return {at:[x,z,.25],y,yaw:atan2(a-x,z-c),pitch:atan2(b-y,hypot(a-x,c-z)),focus:hypot(a-x,b-y,c-z),...opts}
}
const smooth=u=>u*u*(3-2*u)
const timing=u=>.13*u+.87*smooth(u)
function reach(t,pos,mark,attrs){
 let o
 fleetNear(40,-26000,t,865,v=>{if(v.id===0)o={...v}})
 const absolute=([x,y,z])=>[o.x+x*o.dz+z*o.dx,y,o.z-x*o.dx+z*o.dz]
 return aim(absolute(pos),absolute(mark),{time:t,...attrs})
}
function pass(u){
 const t=mix(28.76,35.66,u)
 const r=timing(Math.min(1,u*1.175))
 const x=-18.89-2.8*sin(PI*u)-1.79*u
 const y=.909+41.23*(1-r)**1.39+.13*cos(2.2*PI*u)
 const z=-18.8+25.6*(.67*smooth(u)+.33*u)
 const target=[1.22-.89*r,1.2+3.91*r,2.22-2.9*u]
 const length=hypot(x,y-2,z),mm=length*(.709+.014*cos(2*PI*u))
 const v=reach(t,[x,y,z],target,{mm,profile:4,hour:17.398,wb:5400,ev:.108,f:6.3})
 v.yaw+=.049-.082*u
 const h=smooth(Math.max(0,Math.min(1,(u-.11)/.366)))*smooth(Math.max(0,Math.min(1,(.887-u)/.254)))
 v.pitch+=.029*sin(u*PI)+.047*h
 v.mm*=1-.048*h
 return v
}
const tracks={pass:{frame:pass,n:199,width:1920}}
async function snap({v,width,height}) {
 const {stand,p,settings:s,frame,renderer:r,camera,lens,U}=check
 const cv=r.domElement,gl=r.getContext()
 const plate=lens.still
 check.keys.clear()
 camera.clearViewOffset()
 stand(v)
 Object.assign(s,{scale:1,cycle:0,fov:v.fov,lamp:false,front:false})
 if(v.settings)Object.assign(s,v.settings)
 if(v.pose)Object.assign(p,v.pose)
 if(v.roll)p.roll=v.roll
 const t=performance.now(),opt={mm:v.mm,f:v.f??5.6,ev:v.ev??.09,wb:v.wb??5500,profile:v.profile??0,focus:v.focus??36,grain:0}
 try {
  plate.active=true;plate.cockpit(false)
  frame(t,undefined,v.time)
  plate.develop(opt,true)
  if(cv.width!==width||cv.height!==height||gl.isContextLost())throw Error('GL size '+cv.width+' x '+cv.height)
  const image=cv.toDataURL('image/jpeg',.98).split(',')[1]
  const glcode=gl.getError()
  if(glcode||!image)throw Error('GL '+glcode)
  return {image,eye:U.eye.value.toArray(),sun:U.sun.value.toArray(),ms:performance.now()-t,quality:U.fast?.value,programs:r.info.programs.length,clock:p.now}
 }finally{plate.active=false}
}
export async function shoot(app,query){
 let [name,mode='all',first='0',last,increment]=query.split(' ')
 if(name==='car'&&existsSync('studio/trailer/lab/shots/grove/0087.jpg')){
  await shoot(app,'retake all 42 42').catch(err=>console.log('Optional take',err.message))
 }
 const recipe=tracks[name]||((await import('./lenses.mjs?'+Date.now())).tracks[name])
 if(!recipe)throw Error('Missing shot '+name)
 const {n,frame}=recipe,scout=mode==='look',width=scout?(recipe.proof||992):recipe.width,height=width/2
 const dir=folder+'/'+name+(scout?'-look':'')
 mkdirSync(dir,{recursive:true})
 const page=app.page
 if(page.viewportSize().width!==width||page.viewportSize().height!==height)await page.setViewportSize({width,height})
 let slots=Array.from({length:n},(_,i)=>i).filter(i=>i>=+first&&i<=+(last??(n-1))&&((i-first)%(+increment||1)===0))
 if(scout)slots=[0,.25,.5,.75,1].map(u=>Math.round((n-1)*u))
 if(mode==='key') slots=[.5,.94,.02,.75,.25,0,1].map(u=>Math.round((n-1)*u))
 if(mode==='prime')slots=[0,Math.round((n-1)*.48),Math.round((n-1)*.9),n-1,...slots]
 const t0=Date.now()
 let count=0
 for(let i of slots){
  const target=dir+'/'+String(i).padStart(4,'0')+'.jpg'
  if(existsSync(target))continue
  if(existsSync('studio/trailer/stop')||existsSync('studio/trailer/stop.'+name)){console.log('holding');break}
  if(count%6===0)await free(page,880)
  let v=frame(i/(n-1),i)
  v.fov=fieldAngle(v.mm,2)
  let {image,...meta}=await page.evaluate(snap,{v,width,height})
  let data=Buffer.from(image,'base64')
  if(data.length<10000)throw Error('Blank')
  writeFileSync(target,data)
  appendFileSync(dir+'/camera.jsonl',JSON.stringify({index:i,captured:new Date().toISOString(),release:app.hash,v,...meta})+'\n')
  count++
  if(count<=5||count%12===0||scout)console.log(now(),name,i,count,Math.round(meta.ms)+'ms',Math.round((Date.now()-t0)/count)+'ms avg',data.length,footprint())
 }
}
