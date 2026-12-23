import {Shed, F,sides,add,mul,norm,plus,sub,blend,X,Y,Z,at,lerp,soft,min,max,round,abs,
   steel,teak,honey,nickel,deep,navy,brass,gold,white,black,lead,red,leaf,indigo,
   ivory,sin,cos,PI,TAU,list,zero,tone} from './draw.js'
import {cleats,sheer,binnacles,screenAt,bladeSpindle,bladeTilt} from '../../../src/valley/keel/pattern.js'
import {envelope as skiff} from '../../../src/valley/keel/pattern.js'
import {bridge} from './bridge.js'
import {horn,coil,marker} from './fittings.js'
const stain=0x703419,seat=0xf0e3cb
// Smooth the joins inside the rub rail. A convex hull with a flat
// transom lets the sailing code use the same envelope all the way to
// the end of the bow fitting.
export function half(s){
 const rise=i=>(skiff[i+1][1]-skiff[i][1])/(skiff[i+1][0]-skiff[i][0])
 let v=skiff[0][1]+rise(0)*(s+2.26)
 for(let i=1;i+1<skiff.length;i++){
   const x=s-skiff[i][0]
   const a=i===1?.173:.27
   v+=(rise(i)-rise(i-1))*(x>a?x:x< -a?0:(a+x)**2/(4*a))
 }
 return v
}
const beam=(s,k,y=0,inset=0)=>[k*(half(s)-inset),sheer(s)+y,-s]
function sideshell(B,k){
 // Fine red boot top below the paint, three stages of tumblehome,
 // a laminated shear strake and two separate guard bands.
 const rows=[
   [-.884,.024,black,F.tyre],[-.633,.583,0x463531,F.iron],[-.263,.844,0x68291f,F.shell],
   [.021,.911,0x711e1a,F.shell],[.097,.922,0x641e19,F.shell],[.124,.924,white,F.ink],
   [.197,.931,navy,F.shell],[.248,.957,0x213b48,F.ink],[.273,.959,nickel,F.chrome],
   [s=>sheer(s)-.334,.965,navy,F.shell],[s=>sheer(s)-.212,.974,navy,F.shell],
   [s=>sheer(s)-.196,.975,brass,F.bronze],[s=>sheer(s)-.116,.979,0x104b60,F.shell],
   [s=>sheer(s)-.101,.997,deep,F.tyre],[s=>sheer(s)-.052,1,deep,F.tyre],
   [s=>sheer(s)-.019,.98,stain,F.teak],[sheer,.956,honey,F.teak],
   [sheer,s=>max(.012,half(s)-.234),teak,F.teak],
   [s=>sheer(s)-.053,s=>max(.011,half(s)-.227),stain,F.teak],
   [s=>sheer(s)-.063,s=>max(.011,half(s)-.202),steel,F.chrome],
   [.547,s=>max(.011,half(s)-.158),white,F.hide],[.298,.819,white,F.hide]
 ]
 // Additional knots on each side of the transom shoulder keep the
 // guard line curved where it leaves the flat after end.
 const station=i=>-2.26+6.34*i
 function point(s,j){
    const [y,r]=rows[j]
    return [k*(typeof r==='number'?r*half(s):r(s)),typeof y==='number'?y:y(s),-s]
 }
 for(let j=1;j<rows.length;j++){
   const [,,c,m]=rows[j]
   B.patch(56,1,(u,v)=>point(station(u),v?j:j-1),c,m)
   for(const s of [-2.26,4.08]){
     if(j>16)continue
     const a=point(s,j-1),b=point(s,j)
     B.quad(a,b,[0,b[1],-s],[0,a[1],-s],c,m)
   }
 }
 B.patch(49,1,(u,v)=>{
    const s=lerp(.648,4.08,u)
    return [v*k*half(s)*.938,sheer(s)+.017*(1-v)+.0018,-s]
 },0xa45c2b,F.teak)
 B.detail(1,()=>{
   const strip=list(44,t=>{
      const s=station(t)
      return beam(s,k,-.071,.0016)
   })
   B.rope(strip,.008,nickel,F.chrome,8)
   B.rope(list(43,t=>beam(station(t),k,.0023,.056*half(station(t)))),.0035,brass,F.bronze,6)
   for(let j=0;j<10;j++){
     const s=-1.911+j*.56,h=sheer(s)
     B.screw(beam(s,k,-.073,-.006),.0087,mul(X,k),steel,F.chrome,j+.074)
     if(j<5){
       B.screw(beam(s,k,.001,.168),.0073,Y,brass,F.bronze,.843*j+.313)
       const p=beam(s,k,-.333,.19)
       B.round(p,[.017,.076,.03],.44,lead,F.iron,8,6)
     }
   }
   // Keep the boarding well free. A grab bar covers the engine box
   // and a separate, raised stainless pulpit wraps around the stem.
   const pipe=[[.752,.011],[.717,.076],[.683,.101],[.631,.109],
   [.064,.109],[.029,.092],[.013,.059],[0,.011]].map(([v,h])=>beam(-1.741+v,k,h,.092))
   B.rope(pipe,.019,nickel,F.chrome,9)
   for(let s of [-1.741,-.989]){
     B.rod(beam(s,k,-.004,.092),beam(s,k,.015,.092),.041,nickel,F.chrome,11,.029)
   }
   const raised=s=>{
     const t=max(0,min(1,(s-.91)/.623))
     return beam(s,k,.082+.173*t*t*(3-2*t)+.088*Math.sin(PI*(s-.893)/3.203),.074*half(s)+.032)
   }
   const bow=list(34,u=>raised(lerp(.928,4.073,u)))
   bow.push([0,sheer(4.08)+.252,-4.08])
   B.rope(bow,.0176,nickel,F.chrome,11)
   for(let s of [.929,1.48,2.433,3.449,3.914]){
     const a=raised(s),b=[a[0]*.963,sheer(s),-s]
     B.rod(b,a,.0157,steel,F.chrome,10,.0138,false)
     B.rod(b,at(b,.034),.038,nickel,F.chrome,14,.025)
     B.bead(...a,.0224,.0238,.0267,nickel,F.chrome,9,5)
   }
   marker(B,beam(1.668,k,.002,.151),k)
   for(const [s,r,y] of cleats)horn(B,[r*k,y,-s])
   // The name is signwritten in leaf just under the capping rail.
   B.patch(12,1,(u,v)=>{
     const s=lerp(1.69,2.592,k<0?u:1-u)
     const w=(.965+.009*v)*half(s)+.0036
     return [k*w,sheer(s)-.333+.117*v,-s]
   },gold,F.cheek)
 })
}
function cockpit(B){
 B.box(0,.184,.771,1.814,.286,3.047,deep,F.tyre)
 for(let i=-8;i<=8;i++){
   const w=.104,x=w*i
   B.box(x,.318,.459,w-.0036,.028,2.418,tone(honey,.764+.067*cos(i*2.73)),F.teak)
 }
 B.box(0,.607,2.199,1.799,.434,.122,white,F.hide)
 B.box(0,.828,2.187,1.848,.037,.163,teak,F.oak)
 // Double cushions with a rolled welt and a stitched channel over
 // each webbing strap. Separate seat and back panels meet under it.
 B.round([0,.502,1.637],[.854,.162,.383],.196,indigo,F.hide,26,12)
 B.round([0,.615,1.572],[.867,.079,.333],.298,seat,F.hide,36,14)
 B.round([0,.742,1.936],[.871,.197,.109],.342,seat,F.hide,32,16)
 B.detail(1,()=>{
    for(const [y,z,w,d] of [[.668,1.578,.854,.322],[.582,1.578,.863,.332],[.887,1.942,.848,.093]]){
      B.rope(list(60,t=>[soft(cos(t*TAU),.362)*w,y,z+soft(sin(t*TAU),.372)*d]),
       .007,0xa28358,F.stitch,6,Y)
    }
    for(let j=-5;j<=5;j++){
      const x=j*.155
      B.round([x,.685,1.572],[.0763,.018,.319],.524,seat,F.hide,12,6)
      B.round([x,.748,1.849],[.076,.157,.024],.562,seat,F.hide,12,8)
      B.bead(x,.823,1.823,.008,.008,.005,honey,F.stitch,8,4)
    }
    for(let k of sides){
      const x=.752*k
      B.round([x,.447,1.215],[.071,.071,.033],.264,lead,F.iron,12,6)
      for(let j=-2;j<=2;j++)B.box(x,.447+j*.018,1.175,.103,.009,.022,black,F.tyre)
      B.rod([x,.327,1.065],[x,.347,1.065],.061,nickel,F.chrome,15)
      for(let i=0;i<6;i++){
        const t=TAU*i/6
        B.rod([x+.038*cos(t),.346,1.065+.038*sin(t)],
          [x+.038*cos(t),.348,1.065+.038*sin(t)],.005,black,F.tyre,6)
      }
    }
 })
}
function foredeck(B){
 const z=-1.979
 B.round([0,1.065,z],[.584,.068,.593],.167,stain,F.teak,32,12)
 B.round([0,1.109,z],[.559,.037,.569],.192,nickel,F.chrome,32,10)
 B.box(0,1.131,z,1.051,.033,1.078,black,F.tyre)
 for(let i=-4;i<=4;i++){
   const x=i*.115
   B.box(x,1.142,z,.1113,.031,1.047,tone(honey,.782+.103*cos(i*2.199)),F.teak)
 }
 B.detail(1,()=>{
   for(let i=-4;i<=4;i++){
     const x=i*.115
     for(let s of sides)B.screw([x,1.158,z+.461*s],.0086,Y,brass,F.bronze,i*.771+.342)
   }
   B.round([0,1.162,-1.529],[.083,.011,.047],.373,steel,F.chrome,16,6)
   B.round([0,1.173,-1.529],[.061,.006,.037],.281,deep,F.tyre,16,6)
   B.rod([0,1.18,-1.529],[0,1.188,-1.529],.026,brass,F.bronze,16)
   B.rope(list(17,t=>[.042*cos(t*TAU),1.188,-1.554+.029*sin(t*TAU)]),.0063,steel,F.chrome,8)
   for(let s of sides){
     const x=.318*s
     B.box(x,1.159,-2.488,.119,.013,.077,brass,F.bronze)
     B.rod([x-.067,1.167,-2.521],[x+.067,1.167,-2.521],.0135,nickel,F.chrome,12)
     for(let k of sides)B.screw([x+.047*k,1.165,-2.476],.007,Y,nickel,F.chrome,s*k*.731)
   }
   coil(B,[.203,1.159,-2.073],.217,.013)
   // Dual foredeck ventilators and a guilloche bow lamp on a teak pad.
   for(let s of sides){
     const a=[s*.351,1.081,-2.937]
     B.turn(a,Y,[[0,.069],[.057,.067],[.06,.061],[.068,.058,deep,F.tyre],[.071,.081],
       [.091,.079],[.126,.058],[.137,0]],nickel,F.chrome,18)
   }
   const p=[0,sheer(3.624)+.012,-3.624]
   B.turn(p,Y,[[-.018,.079],[.037,.094],[.049,.089,nickel,F.chrome],
     [.109,.067,white,F.glow],[.125,.081,nickel,F.chrome],[.157,.064],[.16,0]],
      honey,F.teak,21)
   for(let s of sides){
     const line=list(31,u=>{
       const t=lerp(1.321,3.981,u)
       return beam(t,s,.0059,max(.044,.14*half(t)))
     })
     B.rope(line,.0058,stain,F.teak,6)
   }
 })
}

function instrument(B,i){
 const [x,y,z,r]=binnacles[i],p=[x,y,z],o=F.gauge+i
 B.turn(p,Z,[[-.081,r*1.141],[-.034,r*1.141],[-.029,r*1.061,nickel,F.chrome],
  [-.011,r*1.061],[-.006,r*1.103,gold,F.bronze],[0,r*1.114,gold,F.bronze],
  [.014,r*1.094,nickel,F.chrome],[.016,r,nickel,F.chrome],[.009,r*.96,black,F.tyre],
  [.002,r*.96,black,F.tyre],[0,0,deep,F.tyre]],lead,F.iron,32)
 // Avoid sampling a square of ink past the inner shoulder of the ring.
 const start=B.p.length/3
 B.patch(48,1,(u,v)=>[x+cos(TAU*u)*r*v,y+sin(TAU*u)*r*v,z+.0017],white,o)
 for(let j=start;j<B.p.length/3;j++){
    B.st[2*j]=.5+.5*(B.p[3*j]-x)/r
    B.st[2*j+1]=.5+.5*(B.p[3*j+1]-y)/r
 }
 B.turn(p,Z,[[.003,.131*r],[.009,.132*r],[.012,.11*r,brass,F.bronze],
   [.014,.07*r,nickel,F.chrome],[.014,0,brass,F.bronze]],deep,F.tyre,20)
 B.quad([x-r*.043,y-r*.218,z+.006],[x+r*.043,y-r*.218,z+.006],
   [x+r*.011,y+r*.889,z+.006],[x-r*.011,y+r*.889,z+.006],red,F.hand+i)
 for(let k of sides){
    const pin=[x+r*k*1.019,y,z+.016]
    B.screw(pin,.0027,Z,nickel,F.chrome,.827*k)
 }
}
function crashPad(B){
 // Form the raised dash binnacle with a tooled leather brow. The
 // wheel obscures the original panel, especially at short eye heights.
 B.round([-.258,1.208,-.758],[.346,.062,.084],.392,deep,F.tyre,36,14)
 for(const [x,y,z,r] of binnacles){
    B.turn([x,y,z],Z,[[-.233,.72*r],[-.201,r*1.026],[-.083,r*1.179],
       [-.074,r*1.21,brass,F.bronze],[-.063,r*1.177],[-.024,r*1.167],
       [-.016,r*1.127],[-.016,r]],deep,F.tyre,32)
    const brow=list(24,t=>{
      const a=PI*t
      return [x+r*1.166*cos(a),y+r*1.166*sin(a),z-.018+.042*sin(a)]
    })
    B.rope(brow,.006,teak,F.oak,9,Z)
 }
 const rim=list(46,t=>screenAt((2*t-1)*2.373,1))
 B.rope(rim,.013,nickel,F.chrome,9,Y)
 B.rope(list(46,t=>screenAt((2*t-1)*2.373,0)),.021,deep,F.tyre,10,Y)
 B.rope(list(46,t=>screenAt((2*t-1)*2.373,.04)),.009,honey,F.bronze,8,Y)
 for(let k of sides){
   for(let t of [1.247,2.373]){
     const a=screenAt(k*t,0),b=screenAt(k*t,1)
     B.rod(a,b,t>2?.017:.012,steel,F.chrome,10)
     B.bead(...b,.021,.022,.019,nickel,F.chrome,10,7)
     B.turn(a,Y,[[-.049,.034],[.019,.034],[.033,.024],[.034,0]],lead,F.lead,10)
   }
   for(let j=0;j<4;j++){
     const q=screenAt(k*(1.653-.432*j),0)
     B.screw(at(q,.021),.009,Y,nickel,F.chrome,.79*j+.453)
   }
 }
 const n=[0,-sin(bladeTilt),cos(bladeTilt)]
 B.turn(bladeSpindle,n,[[-.052,.014],[.022,.014],[.023,.011],[.031,.01],[.031,0]],lead,F.lead,14)
 B.plate([-.649,1.185,-.733],mul(X,.174),mul(Z,-.131),F.warning)
}
function dash(B){
 B.round([0,.646,-.731],[.85,.311,.214],.222,white,F.hide,28,12)
 B.round([0,.992,-.696],[.862,.164,.17],.26,teak,F.oak,42,18)
 B.box(0,.991,-.584,1.647,.278,.131,stain,F.oak)
 B.round([0,1.146,-.756],[.89,.037,.246],.237,tone(teak,.714),F.oak,34,14)
 B.rod([-.859,1.141,-.509],[.859,1.141,-.509],.0087,honey,F.bronze,12)
 B.rod([-.86,.877,-.517],[.86,.877,-.517],.012,brass,F.bronze,12)
 B.turn([.46,1.172,-.78],Y,[[0,.096],[.019,.102],[.033,.094,brass,F.bronze],
    [.036,.088,nickel,F.chrome],[.047,.086],[.093,.078],[.098,.072,gold,F.bronze],
    [.101,.064,deep,F.tyre],[.1,0]],navy,F.ink,26)
 B.detail(1,()=>{
   for(let i=0;i<binnacles.length;i++) instrument(B,i)
   crashPad(B)
   for(let j=-4;j<=4;j++){
     const x=j*.185
     B.screw([x,.883,-.506],.006,Z,nickel,F.chrome,.598*j+.27)
     B.screw([x,1.184,-.609],.009,Y,brass,F.bronze,j*.79+.7)
   }
   for(const k of sides){
     const x=k*.89
     B.rope([[x,.812,-.58],[x,.863,-.552],[x,1.057,-.557],[x,1.119,-.571],
      [x,1.177,-.617],[x,1.198,-.679],[x,1.211,-.826],[x,1.173,-1.048],
      [x,1.095,-1.189],[x,.965,-1.319]],.023,nickel,F.chrome,12,X)
     B.round([k*.637,.646,-.503],[.129,.136,.012],.391,lead,F.tyre,18,8)
     for(let j=-4;j<=4;j++)B.box(k*.637,.653+j*.026,-.481,.203,.008,.027,deep,F.tyre)
   }
   B.round([.682,1.021,-.509],[.096,.098,.018],.228,lead,F.iron,16,8)
   B.plate([.682,1.07,-.489],X.map(v=>v*.164),Y.map(v=>v*.061),F.tag)
   for(let j=-1;j<=1;j++){
      const x=.684+j*.048
      B.rod([x,1.011,-.505],[x,1.01,-.484],.019,nickel,F.chrome,14,.017)
      B.rod([x,1.01,-.481],[x,1.026,-.449],.005,lead,F.chrome,9,.0075)
      B.bead(x,1.028,-.446,.009,.016,.011,j?black:red,F.ink,8,5)
      B.rod([x,.968,-.494],[x,.968,-.487],.0078,j?leaf:red,F.glow,10)
   }
   B.turn([-.446,1.042,-.523],Z,[[0,.022],[.011,.026],[.021,.021],[.032,.015],
     [.041,.015,red,F.ink],[.043,0,red,F.ink]],steel,F.chrome,15)
   for(let j=0;j<3;j++){
      const x=-.691+j*.068,y=.934,z=-.504
      B.rod([x,y,z-.036],[x,y,z],.0167,lead,F.iron,14,.014)
      B.rod([x,y,z],[x,y+.021,z+.018],.007,nickel,F.chrome,12)
      B.bead(x,y+.023,z+.021,.009,.011,.007,red,F.ink,11,7)
   }
 })
}
function engine(B){
 // Pair of sealed tilt rams, transom clamps and the flexible rigging
 // conduit. The motor then steers around the pin at z=2.336.
 for(let k of sides){
   const x=.214*k
   B.box(x,.623,2.291,.083,.383,.124,lead,F.iron)
   for(let y of [.541,.741])B.rod([x,y,2.321],[x,y,2.366],.024,steel,F.chrome,6)
   B.rod([x,.383,2.26],[x,.221,2.44],.037,deep,F.iron,11)
   B.rod([x,.221,2.44],[k*.082,.106,2.546],.02,steel,F.chrome,10)
 }
 const loom=list(29,u=>[.134+.497*u,.725+.21*sin(PI*u)+.097*u,2.379-.297*u])
 B.rope(loom,.028,deep,F.tyre,12)
 const m=F.motor
 B.round([0,.444,2.569],[.331,.283,.293],.429,navy,m+F.ink,28,16)
 B.round([0,.749,2.561],[.343,.266,.31],.517,0x253b4b,m+F.shell,34,18)
 B.round([0,.659,2.554],[.348,.128,.321],.339,deep,m+F.tyre,28,12)
 B.round([0,.678,2.548],[.353,.076,.329],.309,0xc8cbbe,m+F.ink,34,12)
 B.box(0,.481,2.847,.461,.167,.032,deep,m+F.tyre)
 B.box(0,.389,2.862,.422,.033,.033,red,m+F.ink)
 B.round([0,.133,2.522],[.178,.23,.233],.394,0x192934,m+F.shell,17,10)
 B.round([0,-.258,2.609],[.07,.34,.201],.377,deep,m+F.iron,16,10)
 B.round([0,-.346,2.71],[.179,.021,.291],.296,navy,m+F.ink,18,6)
 B.detail(1,()=>{
   B.plate([0,.681,2.879],mul(X,.431),mul(Y,.142),m+F.model)
   B.plate([0,.854,2.855],mul(X,.196),[0,.09,-.028],m+F.rating)
   for(let i=-7;i<=7;i++)B.box(i*.029,.499,2.868,.011,.114,.021,lead,m+F.iron)
   for(let s of sides){
     for(let j=-3;j<=3;j++){
       const z=2.496+j*.037
       B.bar([s*.26,.912,z],[s*.289,.874,z+.019],.017,.032,Z,black,m+F.tyre)
     }
     B.plate([.354*s,.678,2.536],mul(Z,-s*.341),mul(Y,.138),m+F.model)
   }
   const p=[0,-.588,2.74]
   B.turn(p,Z,[[-.311,.01],[-.211,.067],[.027,.073],[.097,.039,brass,m+F.bronze],[.157,0]],
      deep,m+F.iron,16)
   for(let k=0;k<3;k++)B.patch(12,8,(u,v)=>{
      const r=.035+.183*soft(sin(PI*v),.556)*u
      const angle=TAU*k/3+.661*v-.348*u
      return [cos(angle)*r,p[1]+sin(angle)*r,p[2]+.098+.086*v-.051*u]
   },honey,F.prop+F.bronze)
 })
}
export function launch(){
 const B=new Shed()
 for(let k of sides)sideshell(B,k)
 cockpit(B)
 foredeck(B)
 dash(B)
 bridge(B)
 engine(B)
 return B.made()
}
