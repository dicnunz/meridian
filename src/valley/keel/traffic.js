import {wrap,piers,X,Z} from '../../land.js'
import {passage,wind} from './course.js'
import {courses} from './lanes.js'

const {sin,cos,abs,max,min,floor}=Math
const key=(i,j)=>((i&63)*64+j+32)
const cells=new Map()
const docks=[]
function catalogue(){
  let id=0
  for(const line of courses){
    const [x,z,w,h,,k,b,,phase,count,paint]=line
    const index=key(floor(x/X),floor(z/Z))
    const list=cells.get(index)||[]
    const fleet=[]
    for(let i=0;i<count;i++){
      const code=paint+813*i
      fleet.push({id:id++,phase:phase+i/count,pattern:code%5,
         scale:paint ? .901+((code>>>3)%14)*.011:1,raised:true})
    }
    list.push({x,z,line,span:max(w,h)*(1+abs(k)+abs(b)),fleet})
    cells.set(index,list)
  }
  for(const d of piers)for(let i=0;i<4;i++){
    const u=i<2?26.764:41.236,v=i%2?15.27:-15.27
    const x=d.x+u*d.u-v*d.v,z=d.z+u*d.v+v*d.u
    docks.push({x,z,id:id++,pattern:i+1,scale:.806,raised:false,speed:0,
       radius:Infinity,swing:d.yaw+(i<2?Math.PI:0),heel:0,side:0})
  }
}
// Positions are deterministic for any viewer, wet or dry. Entries passed
// to the visitor are reused. Trim the search by centre before integrating.
export function fleetNear(x,z,time,r,visit){
  if(!cells.size)catalogue()
  for(const o of docks){
    if((o.x-x)**2+(o.z-z)**2>r*r)continue
    o.heading=o.swing+.029*sin(o.id+time*.321)
    o.dx=sin(o.heading);o.dz=-cos(o.heading)
    visit(o)
  }
  const reach=r+610
  const start=max(-32,floor((z-reach)/Z)),end=min(31,floor((z+reach)/Z))
  for(let i=floor((x-reach)/X),l=floor((x+reach)/X);i<=l;i++)for(let j=start;j<=end;j++){
    const cell=cells.get(key(i,j))
    if(!cell)continue
    for(const c of cell){
      if(wrap(c.x-x)**2+(c.z-z)**2>(r+c.span)**2)continue
      const track=(c.track??=passage(c.line))
      for(const o of c.fleet){
        o.track=track;o.time=time+o.phase*track.period
        track.sample(o.time,o)
        o.x=x+wrap(o.x-x)
        if((o.x-x)**2+(o.z-z)**2>r*r)continue
        o.side=wind(o.heading)
        o.heel=o.side*(.117+.022*sin(o.id+time*.517)+.009*cos(time*1.433-o.id))-
          o.speed**2/(9.18*o.radius)*.42
        visit(o)
      }
    }
  }
}
