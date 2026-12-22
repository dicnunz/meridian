// Rainwater crosses the machine hall at high level. Inspection caps,
// stopcocks and the individual drippers are all on the aisle side.
import {X,Y,Z,TAU,PI,mag,add,plus,sub,norm,blend,radial,pseudo} from './casting.js'
import {M,colour,tone} from './material.js'
import {tube} from './fittings.js'
import {hoops,earthenware,troughs} from './beds.js'

const {sin,cos}=Math
const pair=[-1,1]
const iron=colour(M.iron,0x40453e),stain=colour(M.verdigris,0x447065)
const aged=colour(M.copper,0x785041)
const thread=colour(M.zinc,0x8d8770)
const earth=M.potting
const fibre=colour(M.cork,0x463423)
const bark=[0x624a2c,0x3b2e26,0x49341d,0x684830,0x76624a,0x654332].map(c=>colour(M.mire,c))
const metal=[aged,M.verdigris,M.green,stain,M.iron,M.copper,M.green,aged]
const place=(a,b,u)=>blend(a,b,u)
const header=8.627,feedX=9.796

// The feed can be isolated from either end of the hall. Old floor
// clamps and their replacements use slightly different colours.
function headerPipe(g){
 const main=colour(M.copper,0x835342)
 const first=-18.238,last=18.346
 const x=feedX
 tube(g,[[10.539,1.721,first],[x,1.721,first],[x,header,first],
    [x,header,last],[x,1.917,last],[10.414,1.917,last]],.047,main,.207,12,7)
 for(let z of [first,last]){
   const side=Math.sign(z)
   for(let y of [2.186,4.21,5.796,7.171,8.044]){
     const rusty=y===5.796
     g.box(9.978,y,z,.143,.183,.178,iron)
     g.box(9.876,y,z,.069,.078,.098,aged,12)
     g.ring([x,y,z],Y,.061,.027,.068,rusty?stain:M.zinc,13)
     g.rod([x,y,z-.079],[x,y,z+.077],.021,iron,6)
   }
   // Compression joint, stem and handwheel. Face the round towards
   // the end of the hall so a full turn clears the pier.
   const d=[0,0,side]
   g.lathe([x,2.741,z],Y,[[-.168,.047],[-.153,.078],[-.112,.086],[-.093,.082],[-.079,.058],
    [-.048,.069],[-.019,.083],[.027,.079],[.081,.056],[.096,.088],[.133,.087],[.155,.052]],M.bronze,16)
   const h=[x,2.741,z]
   g.lathe(h,d,[[.03,.058],[.083,.064],[.09,.079],[.11,.077],[.119,.036],[.141,.028],[.154,.019],[.208,.017]],M.brass,12)
   const c=plus(h,d,.203)
   const paint=side>0?M.flywheel:M.warn
   g.torus(c,d,.097,.011,paint,18,5)
   for(let j=0;j<4;j++){
     const rim=add(c,radial(X,Y,j*PI*.5+.393,.097))
     g.rod(plus(c,d,-.015),rim,.011,paint,6)
   }
   g.rod(plus(c,d,-.016),plus(c,d,.022),.024,M.iron,6,true)
 }
 for(let z of [-18,-10.8,-3.6,3.6,10.8,18]){
   g.box(9.933,header,z,.189,.221,.124,iron,3)
   g.ring([x,header,z],Z,.066,.039,.078,iron,14)
   for(let s of pair){
     const p=[x,header,z+2.577*s]
     if(Math.abs(p[2])>17.942)continue
     g.lathe(p,Z,[[-.071,.047],[-.051,.061],[-.025,.066],[.033,.066],[.054,.058],[.066,.047]],s>0?M.bronze:stain,12)
   }
 }
}

// A cantilever bracket is bolted to each brick pier. The two slings
// converge through a clevis, a wire rope and a brass tension barrel.
function cradle(g,plan,id){
 const [z0,h,x,y,z,r]=plan
 const side=Math.sign(z-z0)
 const mount=[9.963,h,z0+side*.142],crown=[x,h,z]
 const length=mag(sub(crown,mount))
 const direction=norm(sub(crown,mount))
 const cross=[-direction[2],0,direction[0]]
 const loc=(t,H=0,u=0)=>plus(plus(plus(mount,direction,t*length),Y,H),cross,u)
 g.bevel(9.998,h-.36,mount[2],.083,1.016,.232,.017,iron)
 for(let s of pair)for(let t of pair){
    const p=[9.967,h-.364+.421*t,mount[2]+.076*s]
    g.rod(p,plus(p,X,-.044),.029,M.bronze,6,true)
 }
 g.girder(loc(-.014),loc(1.058),.063,.113,iron,cross)
 for(let s of pair)g.girder(loc(-.003,.056*s),loc(1.031,.056*s),.121,.016,M.green,cross)
 const arm=[loc(-.012,-.804)]
 for(let i=0;i<=12;i++){
   const a=i/12
   arm.push(loc(.039+.843*a,-.762+.741*Math.pow(a,.711)))
 }
 g.sweep(arm,.027,iron,7)
 // Two forged counter-scrolls. Their eyes pick up the sun at sunset.
 for(let [a,b,R,sign] of [[.129,-.287,.204,-1],[.332,-.17,.104,1]]){
    const arc=[]
    for(let i=0;i<24;i++){
       const t=i/23,q=t*2.621*PI*sign+PI*.521
       const gauge=R*(1.-.73*t)
       arc.push(loc(a+cos(q)*gauge/length,b+sin(q)*gauge,0))
    }
    g.sweep(arc,.018,iron,5,true)
    g.rod(plus(arc.at(-1),cross,-.027),plus(arc.at(-1),cross,.027),.028,M.bronze,10,true)
 }
 for(const t of [.074,.859,1.019])g.rod(loc(t,0,-.075),loc(t,0,.075),.021,M.iron,7,true)
 g.torus(loc(1,-.093),cross,.061,.017,iron,16,5)
 g.torus(loc(1,-.187),direction,.051,.012,M.brass,16,5)
 const hub=[x,y+r*1.842+.492,z]
 const top=loc(1,-.219)
 g.rod(top,hub,.009,thread,7)
 const link=blend(top,hub,.647)
 g.lathe(link,Y,[[-.121,.012],[-.102,.021],[-.094,.021],[-.078,.013],[-.057,.011],
   [-.056,.026],[.071,.024],[.077,.013],[.103,.013],[.107,.021],[.128,.016],[.13,.011]],M.bronze,10)
 g.torus(hub,cross,.069,.013,M.bronze,18,6)
 const vessel=[x,y,z]
 for(let i=0;i<3;i++){
   const a=i*TAU/3+id*.53
   const spoke=radial(X,Z,a),tangent=[-spoke[2],0,spoke[0]]
   const p=plus(plus(vessel,spoke,r*.997),Y,.073)
   g.torus(p,tangent,.041,.009,M.copper,12,5)
   const lower=plus(p,Y,.025),upper=plus(hub,spoke,.036)
   g.rod(lower,upper,.006,thread,5)
   for(let t of [.036,.956]){
     g.rod(place(lower,upper,t),place(lower,upper,t+.028),.011,M.iron,7,true)
   }
 }
 // Saddle tap, delivery tube and an inverted outlet at the rim.
 const branchZ=z0+.417*side
 const port=[feedX,header,branchZ]
 g.ring(port,Z,.061,.033,.08,M.brass,12)
 const sprayer=plus(vessel,X,r*.814)
 const start=plus(port,Y,-.029)
 const bend=plus(port,Y,h-header+.146)
 const hook=loc(.93,.146)
 const nozzle=plus(sprayer,Y,.353)
 const lead=[start,bend,loc(.224,.146),hook,[sprayer[0],hook[1],z],nozzle]
 tube(g,lead,.014,aged,.084,7,5)
 g.lathe(nozzle,Y,[[-.093,.021],[-.077,.034],[-.053,.036],[-.04,.019],[0,.018],[.022,.012]],M.brass,11)
 for(let t of [.316,.646,.889]){
   const peg=loc(t,.109)
   g.girder(plus(peg,Y,-.058),plus(peg,Y,.046),.027,.031,iron)
 }
}

function mulch(g,centre,r,width=0,seed=713){
 const rng=pseudo(seed*1117+56)
 const n=Math.round(53*r+(width?22*width:0))
 const y=centre[1]
 for(let j=0;j<n;j++){
   let x,z
   if(!width){
     const a=TAU*rng(),dist=r*Math.sqrt(rng())*.916
     x=dist*cos(a);z=dist*sin(a)
   }else{x=r*(rng()-.5)*1.83;z=(rng()-.5)*width*.965}
   const axis=[rng()-.49,3.6,rng()-.5]
   const p=[x+centre[0],y-.006,z+centre[2]]
   g.rod(p,plus(p,axis,.004*(.743+rng())),.006+.039*rng(),bark[Math.floor(rng()*bark.length)],5,true,.009)
 }
}
function willow(g,p,id){
 const [,,x,y,z,r]=p,origin=[x,y,z]
 const dyed=metal[id%metal.length]
 const profile=[
   [-.844,.08],[-.843,.328],[-.818,.43],[-.72,.61],[-.512,.794],[-.275,.919],[-.041,.948],
   [.019,.926],[.044,.89],[.041,.852],[.008,.81],[-.014,.714],[-.02,0]]
 g.lathe(origin,Y,profile.map(([a,b])=>[a*r,b*r]),fibre,24)
 // The coir liner sits in a wire cradle, with three suspension lugs
 // on a rolled copper rim. Each stave turns through the eyelets.
 const at=(a,b,c)=>add(plus(origin,Y,b*r),radial(X,Z,a,c*r))
 const bands=[[-.841,.36],[-.796,.517],[-.703,.661],[-.519,.826],[-.282,.954],[-.093,1],[.091,.993]]
 for(let i=0;i<15;i++){
   const a=i*TAU/15+id*.53
   const sling=i%5===0
   const path=bands.map(([h,w])=>at(a,h,w))
   g.sweep(path,sling?.014:.009,sling?M.copper:dyed,5)
 }
 for(let j of [1,3,4,5]){
    const [h,w]=bands[j]
    g.ring(plus(origin,Y,r*h),Y,r*w,.017,j===5?.041:.012,dyed,24)
 }
 const face=plus(origin,Y,r*.083)
 g.lathe(face,Y,[[-.043,r*.933],[-.042,r*.988],[-.033,r*1.016],[.011,r*1.023],
   [.018,r*1.046],[.03,r*1.044],[.033,r*.948],[.008,r*.927],[-.05,r*.918]],dyed,30)
 g.ring(plus(face,Y,.005),Y,r*1.022,.008,.011,M.brass,30)
 const toe=plus(origin,Y,-.856*r)
 g.lathe(toe,Y,[[-.068,.041],[-.061,.054],[-.042,.051],[-.037,.064],
  [-.019,.068],[-.016,.277*r],[.014,.377*r],[.025,.331*r]],M.bronze,16)
 g.rod(plus(toe,Y,-.053),plus(toe,Y,-.083),.027,M.iron,6,true)
 // The ceramic plugs and hammered studs are intentionally uneven.
 for(let j=0;j<15;j++){
   const theta=j*TAU/15+id*.53
   const a=at(theta,.066,1.01),b=at(theta,.066,1.067)
   g.rod(a,b,j%5?.012:.019,j%5?M.bronze:iron,6,true)
 }
 g.rod(plus(origin,Y,-.038),origin,.85*r,earth,20,true)
 mulch(g,origin,r*.811,0,827+id)
}

const clay=[0x955530,0x593e2c,0x975238,0x694338,0x884329]
function pottery(g,plan,id){
 const [x,z,r,h]=plan
 const o=[x,0,z]
 const glaze=id===2||id===3||id===8
 const fabric=glaze?colour(M.green,id===3?0x546354:id===2?0x295355:0x325549):colour(M.cork,clay[id%clay.length])
 const finish=glaze?colour(M.sea,0x68806c):colour(M.cork,0x874027)
 const raised=glaze?M.cream:tone(fabric,.773)
 const china=(row,base=0)=>row.map(([v,w,mat])=>[base+h*v,r*w,mat])
 // Fired drainage saucer with a pool of condensed water in the ring.
 const dish=china([[.003,.573],[.003,.826],[.036,.854],[.117,.951],[.129,.941],[.132,.912],
  [.126,.891],[.06,.793],[.054,.587]])
 g.lathe(o,Y,dish,finish,36)
 g.ring([x,h*.077,z],Y,r*.718,r*.193,.009,colour(M.enamel,0x30342a),30)
 const foot=glaze?.574:.661
 g.lathe(o,Y,china([
  [.029,0],[.03,foot],[.062,foot+.042],[.087,foot],[.092,foot-.041],
  [.177,foot-.029],[.297,foot+.048],[.716,.902],[.754,.934],[.786,.928],
  [.792,.912],[.814,.93],[.823,.977],[.857,.994],[.942,.996],[.959,.987],
  [.967,.963],[.962,.887],[.929,.868],[.858,.874],[.748,.856],[.721,0]
 ]),fabric,38)
 const lip=h*.927
 g.ring([x,lip,z],Y,r*.998,.006,.0217,raised,38)
 if(glaze){
   for(let j=0;j<21;j++){
     const dir=radial(X,Z,j*TAU/21)
     const at=(t,u)=>plus(plus(o,Y,h*t),dir,r*u)
     g.sweep([at(.191,foot-.024),at(.305,foot+.066),at(.702,.915),at(.743,.92)],[.002,.012,.017,.004],finish,5)
   }
   g.ring([x,h*.851,z],Y,r*.992,.014,.021,M.bronze,38)
 }
 const soil=[x,.888*h,z]
 g.rod(plus(soil,Y,-.078),soil,r*.889,earth,30,true)
 mulch(g,soil,r*.837,0,id+11)
}
function windowBox(g,plan,id){
 const [x,z,L,y,d]=plan
 const bottom=2.0005,H=y-bottom+.068,mid=bottom+H*.5
 const body=metal[(id+2)%metal.length]
 const s=d*.5,e=L*.5
 // The end plates fold into a shallow V. Folded upper and lower edges
 // keep these long troughs rigid on their stone corbels.
 g.box(x,y-.087,z,d-.064,.174,L-.056,earth,47)
 g.box(x,bottom+.012,z,d-.064,.024,L-.056,body,15)
 for(let sign of pair){
    g.box(x,mid,z+sign*(e-.014),d,H,.028,body,48)
    g.box(x+(s-.016)*sign,mid,z,.032,H,L-.056,body,51)
    g.box(x,bottom+.015,z+sign*(e+.008),d-.064,.013,.016,M.iron,sign>0?2:1)
    for(let [edge,w,t] of [[bottom+H,.079,.041],[bottom+.038,.047,.031]]){
      g.box(x+s*sign,edge,z,w,t,L+.044,edge===bottom+H?M.zinc:body)
      g.box(x,edge,z+e*sign,d-w,t,.044,edge===bottom+H?M.zinc:body,12)
    }
 }
 const n=Math.round(L/.76)
 for(let i=0;i<=n;i++){
    const along=z+(L-.128)*(i/n-.5),near=x-s
    g.box(near-.009,mid,along,.031,H,.067,iron,48)
    for(let off of [-.3,.322]){
      g.rod([near-.021,mid+H*off,along],[near-.044,mid+H*off,along],.019,M.bronze,6,true)
    }
    if(i===0||i===n||i%2===0){
       // Stone reaches 570 mm past the wall centre. Upright straps
       // brace the remaining overhang without obstructing the aisle.
       g.box(10.214,bottom-.042,along,.432,.071,.099,body)
       g.girder([10.347,1.621,along],[near,.004+bottom,along],.054,.046,iron,Z)
       g.box(10.428,1.758,along,.049,.286,.094,body)
       g.rod([10.427,1.701,along],[10.37,1.701,along],.022,M.bronze,6,true)
    }
 }
 const soil=[x,y,z]
 mulch(g,soil,s-.047,L-.068,39+id)
}
export function copperhouse(g){
 g.batch('stillhouse',{sampling:.624},()=>{
   headerPipe(g)
   for(let [i,p] of hoops.entries()){
      cradle(g,p,i)
      willow(g,p,i)
   }
   for(const [i,p] of earthenware.entries())pottery(g,p,i)
   for(const [i,p] of troughs.entries())windowBox(g,p,i)
 })
}
