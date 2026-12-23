import { boot,hide,thread,rubber,brass,reed,station,ease,turn,blend } from './cutting.js'
const {abs,max,min,pow,sin,cos,PI}=Math
// Outside dimensions of a pair of worn 29 cm field boots. Each lift
// contains level, half width, half length, lateral drift and toe centre.
const last=[
 [-69,56,131,0,58,.72,0,.794],[-65,59,137,0,59,.89,0,.747],
 [-53,58,138,0,59,.98,0,.754],[-41,57,136,0,59,1,0,.739],
 [-32,55,134,0,59,1,0,.741],[-25,54,129,0,55,1,0,.788],
 [-20,52,117,0,44,1,0,.844],[-17,51,104,0,32,1,0,.859],
 [-10,50,88,0,18,.97,0,.934],[0,50,80,0,10,.97,0,.943],
 [17,51,73,0,3,1],[34,51,69,0,0,.96],[45,51,68,0,-2,.93],
 [62,52,67,0,-2,.91],[84,54,69,0,-3,.88],[102,57,70,0,-3,.92],
 [108,56,69,0,-3,.96],[111,54,64,0,-3,.82],[109,51,59,0,-3,.59],[90,50,54,0,-3,.42]
]
const brassEye=0x92765b
const tongue=0x503022
function eye(y,i){
  return station(last.slice(0,18),y,i)
}
export function fieldBoot(g,k){
  const part=5+3*k,s=k*2-1
  const upper=(p,x,z,j,a)=>{
    const u=ease(48,179,p[2])
    const heel=ease(-52,94,p[2])
    const lip=ease(123,205,p[2])
    const b=1-.16*(1-heel)-.128*ease(.22,.73,-s*x)*(1-ease(49,108,p[2]))*ease(-41,1,p[2])
    const bend=1.38*sin(p[2]*.241+1.7*x)*ease(49,109,p[2])*(1-ease(124,152,p[2]))*ease(-62,-25,p[1])
    p[0]=p[0]*b-s*u*u*13
    p[1]+=lip*8.7+bend
    p[3]=a*(70+15*(1-ease(-36,20,p[1])))
    p[4]=p[1]-(p[2]-76)*.61
    p[6]=p[2]
  }
  // The tread leaves a slight rocker at the toe. A separate soft
  // midsole and mud guard curl up over the end of the vamp.
  g.rings(part,rubber,0x282522,32,[
    [-86,49,133,0,61,.87,0,.728],[-86,57,138,0,61,.8,0,.713],
    [-82,61,141,0,61,.81,0,.717],[-78,62,142,0,61,.86,0,.726],
    [-73,62,142,0,61,.92,0,.741],[-71,59,140,0,60],[ -66,57,138,0,59]
  ],upper)
  g.rings(part,reed,0x79583c,32,[
    [-76,60,141,0,61,.71,0,.753],[-73,61,143,0,61,.94,0,.732],
    [-70,62,143,0,61,1,0,.73],[-67,62,142,0,61,1,0,.737],
    [-65,61,141,0,61,.87,0,.724],[-63,57,138,0,60,.73,0,.742]
  ],upper)
  g.rings(part,boot,0x5b3827,36,last,upper)
  g.rings(part,hide,0x342c25,27,[
    [74,50,59,0,-2,.57],[92,54,68,0,-2,.8],
    [104,56,71,0,-3,.94],[113,58,71,0,-3,1],
    [118,54,66,0,-4,.88],[117,50,60,0,-4,.61],[99,44,56,0,-4,.54]
  ])
  // Taper into the padded portion at the ankle. The tie runs over
  // the tongue and back through recessed metal eyelets in the sides.
  function front(t,x,h=0){
    const y=station([[-1,-28],[0,-18],[1,-13],[2,-6],[3,5],[4,25],[5,49],[6,72],[7,106],[8,111]],t)
    const a=eye(y,1),b=eye(y,2),z=eye(y,4)
    const c=pow(1-pow(min(1,abs(x/a)),2.32),.431)
    return [x-s*ease(48,179,z+c*b)**2*13,y+.473*h,z+c*b+h]
  }
  g.surface(part,hide,tongue,12,17,(u,v)=>{
     const x=(u-.5)*(54+13*v)
     const p=front(-.32+v*7.64,x,4.6-.007*x*x)
     return [...p,x,v*136,.78+.22*sin(PI*v),min(u,1-u)*56]
  })
  for(const dir of [-1,1]){
    g.surface(part,hide,0x5d3b29,6,16,(u,v)=>{
       const x=dir*(13.126+27*u+5*sin(v*PI))
       const p=front(-.56+v*7.09,x,5.1+3*(1-u))
       return [...p,u*27,v*154,.83+.17*sin(PI*u),27*min(u,1-u)]
    })
    const laces=[]
    for(let j=0;j<=5;j++){
       const x=(24+6*sin(j*.498))*dir
       const pos=front(j,x,9.87)
       laces.push(pos)
       const n=[x/51,max(0,2-j*.51),1]
       g.disc(part,brass,brassEye,pos,n,5.31,3,10)
       if(j===5)continue
       const dest=-(24+6*sin((j+1)*.498))*dir
       const pass=[]
       for(let i=0;i<=8;i++){
          const t=i/8
          const line=front(j+t,blend(x,dest,t),11.6+(dir===1?4.7:1.27)*sin(t*PI))
          line[1]+=4.38*sin(t*PI)
          pass.push(line)
       }
       g.cord(part,thread,0xb8905d,6,pass,2.084,[0,1,0])
    }
    const knot=laces[5]
    const end=[knot[0]*1.31,knot[1]-48,knot[2]+10]
    g.cord(part,thread,0xbc955f,6,[knot,[dir*4,52,85],[dir*24,60,89],[dir*41,51,81],
      [dir*40,31,80],[dir*23,36,83],[dir*4,53,86],[dir*12,46,91],end],2.05,[0,0,1])
  }
  // Raised welt around the cap, individually modelled at the top where
  // the camera sees it in foreshortening. The welt turns down at edges.
  const vamp=[]
  for(let i=0;i<=22;i++){
     const t=i/11-1
     const x=t*56.1
     const z=139-18*t*t
     const y=-11.79-4.1*abs(t)-13*t**4-29*abs(t)**11
     vamp.push([x-s*8.3,y,z])
  }
  g.cord(part,thread,0xa87c54,6,vamp,1.018,[0,1,0])
  for(let i=0;i<8;i++){
    const z=-58+34*i
    const w=i===0?41:i===7?47:i===3?47:52
    const top=ease(121,196,z)*6
    g.rings(part,rubber,0x282a27,10,[[-87+top,w-3,10,0,z,.79,0,.4],
      [-86+top,w,12,0,z,1,0,.412],[-81+top,w,13,0,z,.84,0,.42]],upper)
  }
}
