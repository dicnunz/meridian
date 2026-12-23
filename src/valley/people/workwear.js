// The shell and trousers each come from a single cut over the joint.
// Extra panels and binding use the same displaced edge as their support.
import {canvas,twill,denim,reed,binding,rib,brass,thread,hide,sat,station,ease,turn,signPower} from './cutting.js'
const {sin,cos,exp,abs,min,max,PI}=Math
const leg=[
 [-68,50,59,-12,.54],[-44,78,82,-9,.69],[-18,95,101,-8,.84],[39,98,107,-6,.79],
 [94,96,107,-7,.89],[185,92,104,-6,.93],[279,84,93,-3,.92],[325,77,88,-2,.97],
 [375,73,78,1,.97],[411,73,76,4,.95],[433,72,76,4,1],[476,69,71,2,.95],
 [509,71,72,-4,.96],[555,73,77,-7,.97],[616,68,71,-9,.93],[667,61,64,-6,.92],
 [715,58,61,-2,.86],[763,60,60,0,.82],[786,57,56,0,.76],[803,51,52,2,.73],[833,42,43,1,.62]
]
const sleeve=[
 [-75,17,19,-6,.85],[-61,53,61,-4,.94],[-33,75,83,-2,1],[17,84,87,0,1],[52,84,89,1,.98],
 [104,80,84,1,.99],[175,74,79,-2,.98],[215,71,76,-3,.97],[248,66,73,-4,.94],[296,66,72,-2,.96],
 [316,68,71,2,.98],[351,69,74,5,.97],[383,67,71,4,.98],[417,62,67,3,1],
 [448,58,65,2,1],[482,54,60,0,.98],[491,51,58,0,.98],[497,49,55,0,.96],
 [504,43,51,0,.8],[519,39,50,0,.71],[522,28,41,0,.6]
]
function contour(field,d){
  return [1,2,3,4].map(i=>station(field,d,i))
}
function pinch(x){
  const y=x*x
  if(y>10)return 0
  return (1-y)*exp(-.721*y)
}
function profile(field,side){
  const arm=field===sleeve
  const circumference=arm?64:73
  const order=arm?1:-1
  const seed=side<0?5.24:1.683
  let last=NaN,row
  return (a,d,h=0)=>{
    if(d!==last){
       row=contour(field,d)
       last=d
    }
    const [w,z,off,gain]=row
    const x=sin(a),f=cos(a)
    const ridge=order*f
    const bend=d-(arm?303:437)
    const elbow=1-ease(32,162,abs(bend))
    const knot=arm?1-ease(38,118,abs(d-482)):1-ease(55,131,abs(d-759))
    const thigh=arm?.73:1-ease(173,332,d)
    const twist=.37*sin(.017*d+seed)+.28*sin(.006*d-.618)
    const alignment=.43+.57*(.5+.5*cos(a*3+seed+.0145*d))
    const streak=sin(5*a+.022*d+seed+.38*sin(.009*d-a))+sin(9*a-.012*d+seed)*.56
    const pull=d+12*cos(2*a+twist+seed)+7*sin(a+.012*d)+8*x*side
    const bunched=pinch((pull-(arm?474:775))/10.1)
       -.63*pinch((pull-(arm?444:739))/15.3)
       +.56*pinch((pull-(arm?411:707))/13.7)
    const seam=d+13*x+8*f*sin(a*2+.0121*d)
    const t=bend+19*sin(a*2-d*.0073)+side*(11*f+2*x)
    const compression=pinch((t-17)*.074)-.78*pinch((t+16)*.062)
       +.67*pinch((t-51)*.057)-.68*pinch((t+61)*.042)
    const sweep=(.54+.46*cos(a*2+.15*side))*(pinch((seam-(arm?176:133))*.041)
       -.84*pinch((pull+19*x-(arm?149:92))*.041))
    const cut=cos(a*3+.031*d+.51*side)
    const fold=2.24*streak*(.491+.69*alignment)+2.35*thigh*sweep+1.32*cos(3*a+.036*d)
       +(.8+5.89*elbow)*compression*(.63+.37*ridge)+6.37*knot*bunched+.62*cut
    const welting=abs(a-side*1.539)*w
    const raised=2.42*exp(-.036*welting*welting)
    const shade=gain*max(.61,1+.019*min(0,fold)-.076*elbow*max(0,ridge)-
      .11*ease(.51,.989,-x*side)*(1-ease(123,287,d)))
    const width=h+fold+raised
    const y=-d+1.31*sin(2*a+.032*d+seed)+.85*cos(4*a+.027*d)
    return [(w+width)*signPower(x,.948),y,off+(z+width)*signPower(f,.957),a*circumference,d,shade,welting]
  }
}
function plate(g,part,kind,tint,sample,a0,a1,d0,d1,w,h,offset,bend=x=>0,side=1,lip=2.34){
  g.surface(part,kind,tint,w,h,(u,v)=>{
    const arc=(u-.5)*(a1-a0)
    const y=d0+(d1-d0)*v+bend(u,v)
    const x=side*(arc+(a0+a1)*.5)
    const dist=min(u*offset,(1-u)*offset,v*(d1-d0),(1-v)*(d1-d0))
    const thickness=.55+ease(0,6,dist)*lip+.37*pinch((dist-12)/4.6)
    const p=sample(x,y,thickness)
    p[3]=(u-.5)*offset
    p[4]=v*(d1-d0)
    p[5]*=.831+.169*ease(0,4,dist)
    p[6]=dist
    return p
  })
}
export function fieldLeg(g,k){
  const part=3+3*k,s=k*2-1
  const sample=profile(leg,s)
  g.surface(part,twill,0x444e50,34,104,(u,v)=>sample(turn*(u-.5),-68+901*v),true)
  // Double knees, slightly longer at the inside edge.
  plate(g,part,denim,0x3c484a,sample,-1.276,1.222,346,535,20,22,181,
     (u,v)=>-16*sin(u*PI)-12*(u-.5)+v*(29*sin(u*PI)-9*(1-u)),s,3.5)
  // Bellows pocket and the stitched down flap. A pen slot and a small
  // handle on the opposite leg make it possible to feel the sides apart.
  plate(g,part,denim,0x404b4b,sample,.656,2.274,141,307,14,20,143,
     (u,v)=>11*(u-.5)-12*v*cos(u*turn),s,s===1?8:6)
  plate(g,part,denim,0x505c5c,(a,d,h)=>sample(a,d,h+6.76),.614,2.291,135,187,16,8,152,
     u=>11*(u-.5)-8*cos(u*turn),s,4.22)
  for(let a of [.913,1.989]){
    const r=sample(s*a,166,13)
    g.disc(part,brass,0xa98857,r,[s*sin(a),0,cos(a)],6.1,4,12)
  }
  for(const [y,w] of [[763,6.1],[774,3.3],[793,4.7]]){
     const edge=Array.from({length:27},(_,j)=>sample(turn*(j/26-.5),y+4.9*sin(j*turn/26+.71*s),w*.31).slice(0,3))
     g.cord(part,reed,0x374447,6,edge,w*.54,[0,1,0])
  }
}
export function fieldSleeve(g,k){
  const part=9+3*k,s=k*2-1
  const sample=profile(sleeve,s)
  g.surface(part,canvas,k===0?0xb1592e:0xb55b30,36,83,(u,v)=>sample(turn*(u-.5),-75+597*v),true)
  plate(g,part,denim,0x9a4a26,sample,1.612,4.282,237,366,19,17,176,
    (u,v)=>17*cos(turn*u+.15)*(1-2*v),s,3.48)
  // Bonded band of pale fabric. A shadow line and piping wrap over
  // the sleeve seam. The outside badge is on the left arm only.
  const ring=(kind,colour,start,end,h,rows=3)=>{
    g.surface(part,kind,colour,36,rows,(u,v)=>{
      const a=(u-.5)*turn
      const d=start+(end-start)*v+.95*sin(a*3+s)+3.73*cos(a-.87)
      const point=sample(a,d,h+.34*sin(v*PI))
      point[4]=v*(end-start)
      point[6]=min(v,1-v)*(end-start)
      return point
    },true)
  }
  ring(binding,0x4c3830,184,204,2.2)
  ring(denim,0xdeba79,188,201,3.9)
  ring(binding,0x362e27,203,206,3.18)
  if(k===1)plate(g,part,denim,0x313d3b,sample,.741,1.773,47,159,14,15,82,u=>3.2*sin(turn*u),s,3.37)
  // A storm cuff overlaps both the sleeve and the lip of the glove.
  g.rings(part,rib,0x343734,32,[
    [-486,28,38,0,0,.56],[-491,45,51,0,0,.61],[-505,47,54,0,0,.78],
    [-514,48,54],[-519,47,52],[-542,42,48],[-554,40,48],[-558,35,45,0,0,.84],
    [-560,27,37,0,0,.69],[-557,19,31,0,0,.49],[-554,2,2,0,0,.37],
  ],(p,x,z,j,a)=>{
    const q=(.28+sin(j+a*3))*(j>3?1.4:2.3)
    p[0]+=q*x;p[2]+=q*z;p[1]+=1.27*cos(3*a+.37*s)
    p[3]=a*47
  })
  ring(denim,0x974526,466,494,3.172,6)
  ring(binding,0x6a3826,487,491,4.823)
  const r=sample(s*.79,478,6)
  g.disc(part,brass,0xbfa573,r,[s*.71,0,.71],5.7,3.6)
}
