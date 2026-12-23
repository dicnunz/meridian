// Leather mechanic's gloves. The little finger starts below the line
// of the other knuckles. Thumb and forefinger form a saddle around the
// handle in the second pose, with the lens carried ahead of the hand.
import { brass, brassRim, dial, steel, enamel, wax, hide, reed, rubber, soot, thread, lamp, rib, turn, ease, blend } from './cutting.js'
const {PI,max,min,abs,sin,cos,sqrt}=Math
const bark=0x634532, sole=0x342b25, tan=0x805639, honey=0x936646, umber=0x71492f
const slate=0x343a39
function band(g,part,s){
  g.rings(part,hide,sole,19,[
     [51,1,1,0,0,.42],[48,14,17,0,0,.51],[38,26,32,0,0,.61],
     [31,31,39,0,0,.71],[16,33,44],[6,34,43],[-14,34,42],[-23,31,39],[-30,23,33,0,0,.61]
  ])
  g.rings(part,wax,part===14?0x342b22:umber,24,[
    [11,31,41,0,0,.87],[8,34,44,0,0,.941],[6,35,45],[-10,35,45],
    [-14,34,45],[-16,31,41,0,0,.846]
  ],(p,x,z,j,a)=>{p[3]=a*38;p[4]=p[1];p[6]=min(9-p[1],p[1]+14)})
  if(part===14){
    // The crown sits under the edge on the thumb side. Align the
    // watch to the strap, never to the display or the sun.
    const f=[.833,.091,.546],axis=[.55,0,-.835]
    const at=d=>[s*(27+f[0]*d),-4+f[1]*d,26+f[2]*d]
    g.disc(part,steel,slate,at(1),f,21.74,11.6,25,axis)
    g.disc(part,brass,0xb99c71,at(6),f,20.8,4.8,28,axis)
    g.disc(part,enamel,0x252b2a,at(8),f,18.63,4,32,axis)
    g.disc(part,dial,0x25302d,at(10),f,16.98,2.16,36,axis)
    g.disc(part,brassRim,0xc2a072,[21,-4,45],[-.481,0,.876],3.73,6.3,10)
  }else{
    const at=[s*30,-3,22],n=[s*.851,.0,.532]
    g.disc(part,brass,0xa68256,at,n,6.87,4.19,14)
    g.disc(part,steel,0x4c3928,[s*31.4,-3,23.3],n,4.23,2.77,10)
  }
}
// Resample the centre-line without flattening the knuckle where the
// fingers fold over the handle. Taper the leather through both folds.
function leatherCurve(nodes,sub){
  const out=[]
  for(let i=0;i<nodes.length-1;i++){
    const a=nodes[Math.max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[Math.min(i+2,nodes.length-1)]
    for(let j=0;j<sub;j++){
      const t=j/sub
      out.push(b.map((v,k)=>{
         const u=.5*(c[k]-a[k]),w=.5*(d[k]-b[k]),e=c[k]-v
         return v+t*(u+t*(3*e-2*u-w+t*(u+w-2*e)))
      }))
    }
  }
  out.push(nodes.at(-1))
  return out
}
function finger(g,part,s,path,colour,seed,thick=false){
  const width=path[1][3]
  const grip=part===27,thumb=grip&&seed===4
  const coarse=path.map(([x,y,z,r,h,a])=>[s*x,y,z,r,h||.937*r,a||.943])
  const nodes=leatherCurve(coarse,grip?3:2)
  const count=nodes.length
  const id=thumb?28:grip?24:16
  const shell=[]
  const rows=id+1
  g.cord(part,hide,colour,id,nodes,width,thick?[0,0,1]:[1,0,0],(p,a,d,j)=>{
     const tip=j/(count-1)
     const v=cos(a+(thumb?.39:0))
     const guard=sin(a)*s
     p[5]*=.853+.07*(.86+guard)+.076*tip
     p[6]=abs(v)*width
     p[4]+=seed*87
     // A folded and stitched edge on both sides of the glove.
     const ridge=max(0,1-abs(v)*3.91)
     p[0]+=ridge*sin(a)*.576
     p[1]+=ridge*.197*cos(d*.313)
     if(j===count-3)p[5]*=1.123
     // Pressure bunches the palm-side leather where the fingers bend.
     // A smaller band of grain gathers at each joint on the outer side.
     const at=thumb?58:40+2*seed
     const l=d-at+.787*sin(a*2)+.776*cos(a+.22*seed)
     const far=d-at-29.43+.513*cos(a*3)
     const mark=k=>max(0,1-k*k)
     const rumple=mark(l/6.38)+mark(far/5.214)
     const centre=nodes[j]
     const fold=rumple*(1.161*cos(.72*l+.423*sin(a*3))-.481)
     const h=(fold+.334*abs(guard)*sin(.33*d+.41*cos(4*a)))/width
     p[5]*=1.+.146*fold
     for(let k=0;k<3;k++)p[k]+=(p[k]-centre[k])*h
     if(thumb)shell.push(p)
  })
  if(thumb){
     // A small piece of harder hide sewn around the base of the thumb.
     // Form two folded edges directly over its cut, after the bunching.
     const saddle=(a,b,lo,hi,colour)=>{
        const w=b-a,h=hi-lo
        g.surface(part,wax,colour,w,h,(u,v,i,j)=>{
           const row=lo+j
           const q=shell[row*rows+i+a]
           const centre=nodes[row]
           const depth=min(min(u,1-u)*37,min(v,1-v)*36)
           const extra=(.629+.529*ease(.0,3.,depth)+.31*cos(min(1,depth/4)*turn))/centre[3]
           return [q[0]+extra*(q[0]-centre[0]),q[1]+extra*(q[1]-centre[1]),
             q[2]+extra*(q[2]-centre[2]),q[3],q[4],q[5],depth-1.5*(2*u-1)**4*(2*v-1)**4]
        })
     }
     saddle(10,21,4,12,0x684832)
     saddle(10,21,17,24,0x866044)
  }
}
export function fieldGlove(g,k){
  const s=k*2-1,part=11+3*k
  // Flatten the palm, retain a convex back and thicken the heel
  // at the thumb. A separate piece bears the wear across knuckles.
  g.rings(part,hide,tan,24,[
     [17,21,31,0,1,.69],[-2,30,38,0,0,.75],[-16,28,38,0,0,.79],
     [-24,26,39,0,0,.89],[-43,24,45,0,2,1,0,.873],
     [-60,23,47,0,1,1,0,.77],[-80,21,46,0,0,1,0,.763],
     [-92,20,45,0,1,.973,0,.722],[-103,18,44,0,1,.918,0,.824],
     [-111,13,41,0,1,.753],[-117,7,32,-3*s,1,.614]
  ],(p,x,z,j,a)=>{
    p[0]+=s*(.973*sin(j*2.37+2.84*x)+.81*sin(a*7-.31*j))
    p[1]+=3.1*sin(2*a+1.6)
    p[6]=25*abs(x)
  })
  const tabs=[34.2,11.3,-11.8,-33.9]
  for(let i=0;i<4;i++){
    const z=tabs[i],width=[11.91,12.37,11.8,10.49][i]
    const curl=[.783,1.04,1.188,1.251][i],away=[.9,.324,-.13,-.833][i]
    const y0=[99.6,104.6,101.3,93.9][i],length=[81,85,79,65][i]
    const path=[]
    for(const [u,b,r,ao] of [
      [-.179,-.02,.87,.771],[0,.012,1.11,.927],[.104,.031,1.067,1],
      [.241,.097,.987,.97],[.356,.171,1.021,1],[.442,.254,.913,.843],
      [.523,.337,.953,.991],[.667,.54,.878,.983],[.743,.65,.806,.876],
      [.831,.79,.807,1],[.91,.919,.675,1],[.938,.966,.447,.976],[.956,1,.139,.919]
    ]){
      path.push([5.4-28*curl*b,-y0-length*(u-.083*b*curl),z+away*u*7.92,
        r*width,0,ao])
    }
    finger(g,part,s,path,i===3?0x7f5537:tan,i)
    g.cord(part,wax,umber,10,[[s*23,-62,z*.83,2.6,1.21,.817],
      [s*23,-76,z*.889,6.71,3.12,.954],[s*22,-91,z*.91,7.61,3.48],
      [s*19,-101,z*.935,6.61,3.11],[s*13,-112,z*.961,3,1.81]],6,[0,0,1])
  }
  finger(g,part,s,[
     [-6,-32,22,14,19],[-10,-45,34,19,21],[-14,-59,41,19,18],
     [-24,-68,51,17,16],[-32,-74,58,15,14],[-39,-81,63,14,14],
     [-45,-89,67,13,12],[-47,-97,70,11.4,12],[-47,-103,71,8.6,9.6],
     [-47,-106,70,3.2,4]
  ],0x88593b,4)
  g.surface(part,wax,bark,6,8,(u,v)=>{
     const x=31.3-4.9*v-4.9*(2*u-1)**2-5.3*(1-ease(0,8,min(u,1-u)*57))
     return [s*x,-15-62*v,58*(u-.5)*(1+.263*v),u*59,v*54,1,min(59*min(u,1-u),54*min(v,1-v))]
  })
  band(g,part,s)
}
export const handleCenter=[23,5]
export const emitY=-206
function barrel(g,part){
  const [x,z]=handleCenter
  const profile=(kind,dye,sections,count=28,tweak)=>{
     g.rings(part,kind,dye,count,sections.map(([d,r,value=1])=>[-d,r,r,x,z,value]),(p,s,c,j,a)=>{
       p[3]=20*a
       p[6]=j===0||j===sections.length-1?0:Math.min(9,Math.min(p[1]+sections.at(-1)[0],-p[1]-sections[0][0]))
       if(tweak)tweak(p,s,c,j,a)
     })
  }
  // A brushed shell, rubber gasket, tail switch, and two raised rails.
  profile(enamel,0x3e4648,[[2,6],[3,16],[6,19],[10,20],[132,20],[137,22],[151,21]])
  profile(brassRim,0x968060,[[13,20],[14,21],[22,21],[23,20]])
  profile(rubber,0x333130,[[25,19],[26,21],[118,21],[121,19]],36)
  g.disc(part,steel,0x434743,[x,-2.71,z],[0,1,0],15.8,3.47,24)
  g.disc(part,brass,0x866948,[x,-1.36,z],[0,1,0],13.41,2.67,24)
  g.disc(part,rubber,0x282727,[x,-.484,z],[0,1,0],10.19,2.81,18)
  profile(steel,0x595852,[[6,18],[8,20.35],[10.481,20.6],[11,19]],30)
  for(let d of [27,110]){
     profile(enamel,0x252727,[[d-1,20],[d,21.42],[d+5,21.49],[d+6,20]],36)
  }
  profile(steel,0x3b4141,[[115,19],[119,22],[124,23],[129,23],[135,21]])
  profile(brassRim,0x927450,[[122,22],[123,23.83],[128,23.83],[129,22]])
  profile(enamel,0x364143,[[128,20],[136,23],[149,32],[157,34],[168,36],[176,35],[194,34],[198,34]])
  for(let d of [134,141,148,155,162]){
     const h=min(34,20+.53*(d-132))
     profile(steel,0x394245,[[d-2,h-1],[d,h+3],[d+2.7,h+3],[d+4,h-.6]],36)
  }
  profile(brass,0xb79764,[[170,35],[171,36.25],[174,36.25],[175,35]],38)
  profile(steel,0x344549,[[177,34],[179,36],[192,36],[194,33]],108,(p,s,c,j,a)=>{
    const ridge=1.019*cos(a*18)
    p[0]+=s*ridge;p[2]+=c*ridge
  })
  profile(enamel,0x263134,[[191,34],[194,36],[198,37],[204,37],[206,35],[205,32],[198,31]],60)
  profile(steel,0x787e76,[[191,34],[192,37],[193,37],[195,34]],60)
  profile(enamel,0x242928,[[164,35],[165,36.21],[167,36.34],[168,35]],56)
  profile(brass,0x8d744f,[[197,36],[197.4,37.31],[198,37.46],[199,36.62]],60)
  // Countersunk set screws outside the brass collar and a captive
  // ring just behind the rubber seal of the spent battery cap.
  for(let a=.257;a<turn;a+=turn/7){
    const sn=sin(a),cs=cos(a)
    const at=r=>[x+r*sn,-185.5,z+r*cs]
    const radial=[sn,0,cs],perpendicular=[cs,0,-sn]
    g.disc(part,rubber,0x151d21,at(36.24),radial,2.822,2.27,12,perpendicular)
    g.disc(part,steel,0x877e6c,at(37.08),radial,1.95,1.76,10,perpendicular)
    g.disc(part,soot,0x241e19,at(37.967),radial,.897,.221,6,perpendicular)
  }
  g.disc(part,lamp,0xc6e6ee,[x,emitY+4,z],[0,-1,0],33,1,32)
  // The light pipes and the cool rim are just visible past the thumb.
  g.disc(part,rubber,0x302920,[x,-138,z+24],[0,.47,.887],8.63,4,16)
  g.disc(part,lamp,0x60929d,[x,-137,z+25],[0,.47,.887],3.11,2,16)
}
export function gripLamp(g){
  const part=27
  // Keep the grip and the torch on wrist 11. A second material group
  // on the same bone lets a hand close over a separate moving tool.
  barrel(g,part+16)
  g.rings(part,hide,tan,24,[
    [17,23,32,0,0,.911],[5,30,39,0,0,.91],[-14,31,40,-2,2,.923],
    [-27,28,41,-5,2,.996],[-46,22,42,-8,2,1,0,.819],
    [-65,21,42,-11,2,.997,0,.812],[-83,21,40,-12,3,.99,0,.817],
    [-104,18,37,-11,4,.94,0,.829],[-114,15,31,-10,4,.81],
    [-123,11,26,-8,7,.61],[-125,4,12,-8,8,.47]
  ],(p,x,z,j,a)=>{
    p[0]+=.87*sin(j*1.9+x)
    p[6]=abs(x)*32
    p[1]+=1.76*cos(3*a+.46*j)
  })
  const [x,z]=handleCenter
  for(let i=0;i<4;i++){
    const width=[11.91,12.4,11.74,10.21][i]
    const y=[-110,-85.1,-61.7,-40.2][i]
    const path=[]
    for(const [a,w,aw,rr] of [
      [-.33,.891,.747,39],[-.061,1.18,.946,41],[.33,1.103,1,40],
      [.699,1.17,.983,36],[1.021,.971,.954,32.7],[1.343,1.049,.938,32.2],
      [1.73,.984,1,32.8],[2.119,.941,.954,32.1],[2.462,.836,.814,31.5],
      [2.736,.867,.957,31.9],[3.041,.811,1,31.1],[3.178,.764,.953,30.91],[3.318,.618,.991,30.34],[3.404,.431,.971,30.45],[3.451,.101,.941,30.1],
    ]){
      path.push([rr*cos(a)-x,y-2.14*sin(a)-i*.714*cos(a),z-rr*sin(a),w*width,w*width*.987,aw])
    }
    finger(g,part,-1,path,tan,i,true)
  }
  // The thumb rests over the switch. The heel of the hand stays
  // connected to the cuff as the wrist rolls during the lift.
  finger(g,part,-1,[
    [14,-24,18,15,18],[8,-41,28,20,19],[-4,-56,35,19,17],
    [-17,-68,38,17.1,16.1],[-25,-78,38,15.3,15.1],
    [-30,-89,38,14.6,14.28],[-30,-101,37,13.89,14],
    [-28,-110,36,13.83,13.597],[-25,-122,36,12.37,12.46],
    [-23,-129,36,8.7,8.82],[-22,-132,35,1.7,2.1]
  ],honey,4)
  g.surface(part,wax,bark,10,8,(u,v)=>[-33+7.7*(u-.5)**2+2.8*cos(v*5.43),
     -24-76*v,29+48*(u-1),u*48,v*76,1,min(min(u,1-u)*48,min(v,1-v)*76)])
  band(g,part,-1)
}
