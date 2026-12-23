// The quay is exposed to the lake. Crown axes lean toward the water,
// the heavy side branches arch back down and the new shoots reach up.
// One skeleton supports the leaves in direct light and in reflection.
import {orchard} from './bounds.js'
import {M,tone,colour} from './material.js'
import {X,Y,Z,PI,TAU,norm,plus,mul,blend,cross,mag,radial,pseudo} from './casting.js'
const azimuth=2.39996322973
const bark=colour(M.timber,0x493d2d)
const wood=colour(M.timber,0x69472e)
const sapling=colour(M.timber,0x7b6240)
const soil=colour(M.mire,0x4e3823)
const band=colour(M.bridge,0x2d4341)
const rim=colour(M.bronze,0x877456)
const greens=[0x627728,0x607b35,0x48591b,0x7a8c39,0x7a8831,0x385d2b,0x52722b,0x6d7d29]
const ochres=[0xa9922a,0x9d7622,0x827327,0xb57818,0xd6a133,0xa18325,0xb6781e,0x937426]
const young=[0xacc343,0x9ca430,0xb9ae38,0x81a138,0x85a636,0xb2b442]
const set=(a,r)=>a[Math.floor(a.length*r())]
const color=(t,d)=>[(t>>16)*d/255,(t>>8&255)*d/255,(t&255)*d/255]
const arc=(p,q,a)=>norm(radial(p,q,a))
const radialY=a=>radial(X,Z,a)
function tub(g,root,i){
 const v=[M.stone,M.keystone,M.mire][i%3]
 const c=colour(v,[0x9d896f,0xb9a98e,0x857060,0x908068,0x978574,0x927359,0x948571,0x987256,0xb2a793,0x75634d][i])
 g.place(root,()=>{
   g.lathe([0,0,0],Y,[[-.012,.598],[.097,.638],[.12,.637],[.132,.598],
     [.693,.724],[.706,.773],[.789,.775],[.805,.752],[.806,.665],
     [.789,.652],[.687,.643]],c,32)
   g.rod([0,.695,0],[0,.751,0],.661,soil,24,true,.655)
   for(let y of [.181,.605]){
     const r=.598+(y-.132)*.2246
     g.lathe([0,y,0],Y,[[-.028,r-.008],[-.028,r+.004],[.028,r+.016],[.028,r+.005]],band,32)
     for(let j=0;j<16;j++){
       const r0=radialY(TAU*(j+.5)/16)
       g.rod(plus([0,y,0],r0,r+.003),plus([0,y,0],r0,r+.019),.0125,rim,6,true)
     }
   }
   g.ring([0,.773,0],Y,.776,.009,.011,rim,32)
 })
}
function tree(g,x,z,h,i){
 const r=pseudo(21190737+2107*i),between=(a,b)=>a+(b-a)*r()
 const phase=TAU*r(),breeze=between(-.247,.34)
 const root=[x,.738,z],crown=[],ochre=i===1||i===5||i===8
 const scale=Math.min(1.1,h*.132)
 const leaf=(p,b,N,w,tint,shade)=>{
   let a=norm(cross(b,N))
   if(mag(a)<.99)return
   const n=norm(cross(a,b))
   a=arc(a,n,between(-.638,.621))
   crown.push(...p,w,...a,between(.73,1.162),...b,r(),...color(tint,shade),1+TAU*r())
 }
 const at=t=>[
    x+(.232+.123*Math.sin(t*5.172+phase))*t*t+.084*Math.sin(9.713*t)*t,
    root[1]+t*h,
    z+breeze*t+.143*t*Math.sin(t*8.42+phase)
 ]
 const path=[],radii=[]
 const wide=.119*scale
 for(let j=0;j<=22;j++){
   const t=j/22
   path.push(at(t))
   radii.push(wide*((1.-t)*.94+.065+Math.exp(-t*26)*.68))
 }
 g.sweep(path,radii,tone(M.betula,.847+r()*.211),11)
 for(let j=0;j<7;j++){
   const u=TAU*(j+r()*.29)/7,v=radialY(u)
   g.sweep([plus(root,Y,.319),plus(plus(root,Y,.116),v,.092),
    plus(plus(root,Y,.021),v,.23),plus(plus(root,Y,-.018),v,.449)],[.052,.067,.045,.019],bark,6)
 }
 const growth=[],fronds=[]
 for(let j=0;j<20;j++){
    const t=.265+.708*(j+r()*.732)/20
    const a=phase+j*azimuth+between(-.286,.322)
    const reach=between(1.142,1.798)*(Math.max(.0,Math.sin((t-.214)*PI*1.166))**.58+.183)*scale
    const ext=radialY(a),side=radialY(a+PI/2)
    const foot=at(t)
    const q=between(.24,.83),bend=between(-.443,.441)
    const rise=between(.78,1.514)*scale
    const wind=between(.131,.581)
    const core=b=>{
       const height=rise*b*(1.+q*(1.-b))
       const p=plus(plus(foot,Y,height),ext,reach*b*(.76+.24*b))
       p[0]+=wind*b*b
       return plus(p,side,b*(.063*Math.sin(b*11.74)+bend))
    }
    const trunk=Array.from({length:7},(_,k)=>core(k/6))
    const diameter=between(.191,.511)*wide*(1.102-t*.56)
    g.sweep(trunk,trunk.map((v,k)=>diameter*(1.-.884*k/6)),j%3?M.betula:bark,6)
    for(let k=0;k<7;k++){
       const u=(k+.847)/7
       const b=core(u)
       const l=between(.426,.864)*scale*(1.29-.558*u)
       const direction=radialY(a+(k%2?1:-1)*between(.553,1.24))
       const prominence=between(-.091,.708)
       const drift=between(-.181,.132)
       const elbow=plus(plus(b,direction,.563*l),Y,l*(prominence*.659+.196))
       const tip=plus(plus(b,direction,l),Y,prominence*l)
       tip[0]+=l*drift
       growth.push([[b,elbow,tip],l])
       for(let s=0;s<3;s++){
         const base=s===2?tip:blend(elbow,tip,s===0?-.173:.559)
         const sideA=a+between(-1.476,1.517)
         const axis=radialY(sideA),broad=radialY(sideA+PI/2)
         const len=between(.231,.538)*scale
         const climb=between(-1.14,1.21)
         const fall=between(.27,.778)
         const up=plus(plus(base,axis,.498*len),Y,len*(climb*.498+fall*.546))
         const head=plus(plus(base,axis,len),Y,len*(climb-.223*fall))
         fronds.push([base,up,head])
         const tint=ochre&&r()>.18?ochres:greens
         const shade=(.632+.261*u+.159*t)*between(.89,1.08)
         for(let m=0;m<9;m++){
            const n=(m+r()*.773)/9
            const p=n>.5?blend(up,head,2*n-1):blend(base,up,n*2)
            const spin=(m%2?1:-1)
            const b=norm(plus(plus(mul(axis,.193+n*.612),broad,spin*between(.448,1.024)),Y,between(-.664,.642)+.116*climb))
            const face=norm(plus(Y,axis,between(-1.81,.16)))
            const width=between(.106,.194)*(.821+.187*scale)
            const ink=set(!ochre&&m>=7&&r()<.636?young:tint,r)
            leaf(p,b,face,width,ink,shade*between(.827,1.16))
         }
       }
    }
 }
 // The fine twigs are lit by the local sky and cast on the static
 // geometry. Keep their UV footprint out of the irradiance atlas.
 g.batch('sprays'+i,{noBake:true,sway:true},()=>{
   for(let [branch,len] of growth)g.sweep(branch,[.014*len,.009*len,.005*len],wood,4)
   for(let frond of fronds)g.sweep(frond,[.005,.0036,.0022],sapling,3)
 })
 // Ivy and grasses catch the water coming off the crown.
 for(let j=0;j<13;j++){
    const a=(j+r()*.815)*TAU/13
    const first=radialY(a)
    const begin=plus(plus(root,first,between(.221,.472)),Y,.009)
    const h=between(.13,.43)
    for(let k=0;k<12;k++){
       const out=radialY(a+between(-2.63,2.63))
       const b=norm(plus(out,Y,between(.193,2.27)))
       const face=norm(plus(Y,out,-.391))
       leaf(begin,b,face,Math.min(.309,h*between(.532,1.117)),set(greens,r),between(.56,.984))
    }
 }
 return new Float32Array(crown)
}
export function birches(g){
 for(let [i,[x,z,h]] of orchard.entries()){
   g.batch('birch'+i,{sampling:.761,lowLight:true,sway:true},()=>{
     tub(g,[x,0,z],i)
     g.current.foliage=[['canopy'+i,tree(g,x,z,h,i),'silver']]
   })
 }
}
