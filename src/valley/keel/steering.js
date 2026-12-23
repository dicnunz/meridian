import {chrome,black,brass,teak} from '../../cays/shipwright.js'
const {hypot,sin,cos,PI}=Math
const tau=2*PI
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function unit(a){
 const h=1/(hypot(...a)||1)
 return [a[0]*h,a[1]*h,a[2]*h]
}
// Carry the previous section through the bend to keep the seams aligned
// from shoulder to cuff, and around both sides of a gloved knuckle.
export function sweep(f,c,m,n,steps,ref=[1,0,0]){
 const axes=[]
 let X=ref
 for(let i=0;i<steps.length;i++){
   const d=unit(delta(steps[Math.min(steps.length-1,i+1)],steps[Math.max(0,i-1)]))
   const Y=unit(cross(d,X))
   X=cross(Y,d)
   axes.push([X,Y])
 }
 function cut(i,j){
    const [x,y,z,w,h=w]=steps[i]
    const [a,b]=axes[i]
    const u=cos(j*tau/n),v=sin(j*tau/n)
    const k=i>0&&i<steps.length-1?.018:0
    const du=u*w*(1+k*sin(j*2.76+i*.566)),dv=v*h
    const pt=[x+du*a[0]+dv*b[0],y+du*a[1]+dv*b[1],z+du*a[2]+dv*b[2]]
    const norm=a.map((k,l)=>u*k*h+v*b[l]*w)
    return [pt,norm]
 }
 let old
 for(let i=0;i<steps.length;i++){
   const row=Array.from({length:n},(_,j)=>cut(i,j))
   if(old)for(let j=0;j<n;j++){
      const k=(j+1)%n,a=old[j],b=old[k],p=row[k],q=row[j]
      f.quad(a[0],b[0],p[0],q[0],c,m)
      f.soften(a[1],b[1],p[1],q[1])
   }
   old=row
 }
}

export function grip(f,s,shirt,skin){
  const n=f.near?14:f.detail?9:6
  const limb=(x,y,z,w,h)=>[x*s,y,z,w,h]
  sweep(f,shirt,89,n,[
    limb(.166,2.61,-4.68,.036,.055),
    limb(.211,2.568,-4.697,.077,.094),
    limb(.234,2.521,-4.701,.092,.103),
    limb(.256,2.46,-4.679,.08,.089),
    limb(.277,2.372,-4.64,.084,.087),
    limb(.286,2.325,-4.616,.071,.082),
    limb(.292,2.281,-4.597,.075,.082),
    limb(.309,2.258,-4.544,.078,.078),
    limb(.319,2.262,-4.517,.065,.071),
    limb(.325,2.274,-4.464,.066,.067),
    limb(.333,2.293,-4.393,.061,.061),
    limb(.337,2.301,-4.363,.054,.059),
    limb(.34,2.314,-4.326,.049,.051),
    limb(.343,2.317,-4.315,.04,.04)
  ])
  sweep(f,skin,89,n,[
    limb(.335,2.305,-4.363,.041,.043),limb(.348,2.328,-4.28,.042,.039),
    limb(.353,2.346,-4.208,.032,.029),limb(.351,2.353,-4.153,.027,.023)
  ])
  const knuckles=0x433127
  const at=(along,r,z,w,h=w)=>{
    const t=.855+along
    return limb((.469+r)*sin(t),2.043+(.469+r)*cos(t),-4.113+z,w,h)
  }
  sweep(f,knuckles,89,n,[
    at(.047,.013,-.116,.033,.034),
    at(.027,.008,-.091,.035,.037),
    at(.005,.006,-.047,.049,.026),
    at(.001,.014,-.027,.046,.024),at(0,.032,-.003,.04,.016)
  ],[s*.655,-.755,0])
  if(!f.detail)return
  for(let j=0;j<4;j++){
    const t=(j-1.5)*.041
    const q=(r,z,w)=>at(t,r,z,w)
    sweep(f,j%2?0x594238:knuckles,89,6,[
       q(.026,-.019,.011),q(.036,-.002,.012),q(.03,.019,.011),
       q(.009,.031,.01),q(-.014,.029,.009),q(-.027,.012,.006)
    ],[s*.66,-.75,0])
  }
  sweep(f,knuckles,89,6,[
     at(-.047,-.006,-.054,.013),at(-.078,-.022,-.021,.015),
     at(-.065,-.036,.003,.012),at(-.051,-.028,.018,.009)
  ],[s*.66,-.75,0])
  sweep(f,0x14252b,89,n,[limb(.341,2.314,-4.336,.052),limb(.345,2.317,-4.31,.049)])
}

export function helmGear(f){
 const brassTone=0xcd9554
 const y=2.043,z=-4.113,r=.469
 const rings=f.near?64:f.detail?39:17
 const lathe=(profile,grade)=>{
   const parts=profile.map(([y,r,c,m])=>[y,r,c,m])
   f.turned(0,1.307,-3.981,parts,grade)
 }
 // Tapered pedestal and the steering shaft passing through its case.
 lathe([[0,.214],[.028,.215,black,7],[.046,.191,chrome,1],
    [.071,.146,0x9eb1ad,1],[.126,.115,0xe2d5b4,50],[.576,.093,0xcfc4a7,50],
    [.632,.149,teak,54],[.791,.142,0x1d3031,50],[.824,.151,brassTone,1],[.849,0,black,7]],f.near?24:12)
 sweep(f,chrome,1,f.near?19:9,[[0,y,z-.03,.066],[0,y,z+.184,.072]])
 const rim=f.near?10:f.detail?6:4
 const tint=0x6e3a21
 // Continuous wheel rim and a set of small ferrules on each spoke.
 const vertex=(t,u)=>{
   const q=t*tau/rings,a=u*tau/rim
   const h=.0221+.00086*cos(q*42.)
   return [[sin(q)*(r+h*cos(a)),y+cos(q)*(r+h*cos(a)),z+sin(a)*h],
        [sin(q)*cos(a),cos(q)*cos(a),sin(a)]]
 }
 for(let i=0;i<rings;i++)for(let j=0;j<rim;j++){
   const a=vertex(i,j),b=vertex(i+1,j),d=vertex(i+1,j+1),e=vertex(i,j+1)
   f.quad(a[0],b[0],d[0],e[0],i%2?tint:0x7b4427,88)
   f.soften(a[1],b[1],d[1],e[1])
 }
 for(let k=0;k<7;k++){
   const a=k*tau/7
   const at=(d,w)=>[sin(a)*d,y+cos(a)*d,z,w]
   sweep(f,chrome,88,f.near?8:5,[at(.02,.014),at(.419,.01),at(.44,.017),at(.46,.017)],[0,0,1])
   if(f.near)sweep(f,brass,88,8,[at(.087,.019),at(.112,.016)],[0,0,1])
 }
 sweep(f,black,88,14,[[0,y,z+.011,.086],[0,y,z-.039,.084],[0,y,z-.047,.078]])
 sweep(f,brassTone,88,14,[[0,y,z-.036,.088],[0,y,z-.045,.088],[0,y,z-.049,.071],[0,y,z-.051,.0001]])
 if(!f.detail)return
 for(let s of [-1,1]){
   // Guard rails and a bearing compass over the gear case.
   sweep(f,chrome,1,8,[[s*.114,1.839,-3.941,.017],[s*.145,2.249,-3.945,.017],
     [s*.133,2.307,-3.951,.017],[s*.091,2.324,-3.958,.017],[0,2.324,-3.958,.017]],
     [0,0,1])
 }
 f.dome(0,2.155,-3.984,.091,.075,0x244445,55,16,6)
 f.turned(0,2.134,-3.984,[[0,.112],[.029,.109,black,7],[.037,.094,brass,1]],16)
}
