// Copper return below the inspection lamps. Eccentric saddles hold
// the pipe against the stone without passing a bar through its bore.
import {X,Y,Z,PI,TAU,add,plus,mul,norm,radial,pseudo} from './casting.js'
import {M,colour,tone} from './material.js'
import {nut} from './fittings.js'
import {length as L,bearings,tail} from './bounds.js'
import {delivery} from './delivery.js'

const pair=[-1,1]
const dark=colour(M.iron,0x34403c)
const aged=colour(M.bronze,0x71623b)
const oxide=colour(M.verdigris,0x41655c)
const patina=[0x8c452d,0x8a422a,0x994e37,0x864236,0x84402c].map(x=>colour(M.copper,x))
const h=-.326
const gap=.102
const radius=.049

function clip(g,x,s,z,kind){
 const p=[x,h,z]
 const frame=kind===0?aged:kind===1?M.bronze:dark
 const aim=mul(X,-s)
 g.ring(p,Z,.053,.01,.045,frame,14)
 for(const j of pair){
   const t=h+j*.076
   const q=[x+.069*s,t,z]
   // Masonry shoe at the wall and two ears with captured fasteners.
   g.box(q[0],t,z,.046,.053,.059,dark)
   g.box(x+.021*s,t,z,.052,.033,.042,frame)
   g.box(x,h+j*.062,z,.012,.047,.044,frame)
   nut(g,[x-.007*s,t,z],aim,.012,kind===1?M.steel:M.brass)
 }
}

function joint(g,x,z,n){
 const rim=n%5===3?oxide:n%3===1?M.bronze:M.iron
 const direction=n%2===0?M.copper:M.brass
 const p=[x,h,z]
 // A dissimilar metal collar surrounds the gasket, with a pair
 // of regular clamping rings and accessible socket caps.
 g.lathe(p,Z,[[-.129,.049],[-.122,.054],[-.114,.054],[-.113,.061,direction],
   [-.082,.061],[-.078,.054],[-.046,.054],[-.039,.081],[-.016,.081],
   [-.014,.073],[.014,.073,M.rubber],[.019,.081],[.044,.081],
   [.052,.054],[.092,.054],[.096,.06,direction],[.121,.06],
   [.124,.055],[.137,.05]],rim,16)
 for(let j=0;j<5;j++){
    const v=add(p,radial(X,Y,(j+.084)*TAU/5,.069))
    g.rod(plus(v,Z,-.047),plus(v,Z,.044),.006,aged,6)
    for(let s of pair)nut(g,plus(v,Z,s<0?-.04:.044),mul(Z,s),.008,M.brass)
 }
}
function bleeder(g,x,s,z,i){
 const p=[x,h,z]
 const A=norm([-s,.161,0])
 const v=t=>plus(p,A,t)
 g.ring(p,Z,.054,.013,.146,i?M.bronze:oxide,15)
 g.lathe(p,A,[[.044,.036],[.071,.041],[.073,.034],[.123,.033],[.134,.039],
    [.152,.039],[.163,.022],[.167,.026,M.brass],[.177,.026,M.brass],[.181,.011],
    [.224,.011,M.steel]],dark,14)
 g.rod(v(.213),v(.234),.023,M.copper,8,true)
 g.rod(v(.232),v(.24),.013,M.brass,6,true)
 const u=v(.218)
 const b=norm([.161*s,1,0])
 for(let k=0;k<3;k++)g.rod(u,add(u,radial(b,Z,k*TAU/3,.061)),.006,M.flywheel,7)
 g.torus(u,A,.065,.008,M.flywheel,18,8)
 g.lathe(v(.101),[0,-1,0],[[.018,.025],[.049,.025],[.056,.019],
    [.068,.016],[.073,.02],[.08,.02],[.084,.011],[.046,.011,M.soot]],M.bronze,11)
}

export function returnPipe(g,edge,s){
 const x=edge-s*gap
 const rng=pseudo(s*814+3371)
 const crossings=tail.ports
 const seat=Array.from({length:31},(_,j)=>(j-15)*1.606)
 const ends=[-L]
 for(let i=-7;i<8;i+=1){
    const z=(i+.5)*3.212
    if(z>L-.562||z< -L+.562)continue
    if(s<0&&Math.abs(z+4.911)<.72||crossings.some(q=>Math.abs(q-z)<1.364))continue
    ends.push(z)
 }
 ends.push(L)
 for(let j=1;j<ends.length;j++){
    const a=ends[j-1],b=ends[j]
    g.rod([x,h,a],[x,h,b],radius,patina[Math.floor(rng()*patina.length)],18)
    if(j<ends.length-1)joint(g,x,b,j)
 }
 const taps=[]
 if(s<0)for(const [i,z0] of bearings.entries()){
    const z=z0+delivery.z-.28
    if(ends.some(t=>Math.abs(t-z)<.261))continue
    bleeder(g,x,s,z,i)
    taps.push(z)
 }
 for(let z of seat){
    const shade=rng()
    if(s<0&&Math.abs(z+4.911)<.664)continue
    if(taps.some(v=>Math.abs(v-z)<.131))continue
    if(crossings.some(q=>Math.abs(Math.abs(z-q)-1.17)<.158))z+=.261
    clip(g,x,s,z,Math.floor(4.73*shade))
 }
}
