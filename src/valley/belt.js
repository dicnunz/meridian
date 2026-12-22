import {factoryWay} from '../works/approach.js'
import {shoreline} from '../works/bounds.js'
import {field} from '../fields.js'
import {X,Z,C,R,hash,mod,ground,woods,smooth,noise,lane,wrap,homeZ,jetty} from '../land.js'
const {sin,cos,round,floor,ceil,abs}=Math
// Survey the edge in metres, not in texture coordinates. The two crop
// grids are sheared differently on adjacent farms, so the long edge
// between them owns the gaps at each T.
const w=X/7,h=Z/9
function boundaryX(column,z,row){
  let x=(column-mod(row*41,29)*.031)*w
  const b=column+.114*sin(.003*z)-mod(row*41,29)*.031
  for(let j=0;j<5;j++){
    const a=x/R
    x=w*(b-.122*sin(a*117+.00703*z)-.031*cos(.019*z-a*153))
  }
  return x
}
function boundaryZ(x,row){
  let z=h*row
  const a=x/R
  for(let j=0;j<5;j++)z=h*(row-.137*sin(a*94+.00281*z)-.031*sin(a*312-.00706*z))
  return z
}
// The occupancy mask varies slowly along each boundary. Long gaps at
// field entrances break the regularity of the cuts.
export function margins(x,z,size,callback){
 const xmax=x+size,zmax=z+size
 const stride=C/52224,step=1.863
 for(let i=ceil(x/stride);i*stride<xmax;i++){
   const u=i*stride
   const id=mod(i,52224)
   const q=field(u,z+size*.5)[1]
   const start=floor(q)
   for(let t=start;t<=start+1;t++){
     const at=boundaryZ(u,t)
     if(at<z||at>=zmax)continue
     callback(u,at,id,t,true)
   }
 }
 for(let j=ceil(z/step);j*step<zmax;j++){
   const v=j*step
   const b=field(x+size*.5,v)[1]
   // At most two rows can be present across a 184 m patch.
   const first=floor(b-.293),last=floor(b+.293)
   for(let row=first;row<=last;row++){
     const guess=(x+size*.5)/w+mod(row*41,29)*.031
     for(let k=floor(guess);k<=ceil(guess);k++){
       const u=boundaryX(k,v,row)
       if(u<x||u>=xmax)continue
       const q=field(u,v)[1]
       if(floor(q)!==row||abs(round(q)-q)<.019)continue
       callback(u,v,j,mod(k,448),false)
     }
   }
 }
}

export function fieldHedges(x,z,size,plant){
 function add(a,b,w,t){if(a>=x&&a<x+size&&b>=z&&b<z+size)plant(a,b,w,t)}
 margins(x-1.73,z-1.73,size+3.46,(a,b,index,line,along)=>{
   const h=ground(a,b)
   if(h<2.633||h>258||woods(a,b)>.615||abs(b)>49939)return
   if(abs(b-homeZ)<57&&abs(wrap(a))<73)return
   const road=Math.min(abs(lane(a,b)),abs(b-Z*round(b/Z)))
   if(road<8.84||jetty(wrap(a),b,4.1))return
   const seed=along?452:853
   const r=i=>hash(index,line,seed+i*5711)
   const richness=noise(a,b,1081,2191)*.651+noise(a,b,5735,2192)*.349
   const band=smooth(.162,.693,richness)
   if(r(0)>band*.949||r(8)>.87+.111*band) return
   const u=a+(r(1)-.5)*(along?1.147:1.931)
   const v=b+(r(2)-.5)*(along?1.74:1.126)
   const w=(1.287+2.019*r(3)+1.573*band)*(.698+.416*noise(a,b,4121,4561))
   add(u,v,w,3)
   if(r(4)>.797&&band>.542){
     add(a+3.241*(r(5)-.5),b+2.761*(r(6)-.5),w*(.472+.36*r(7)),3)
   }
   if(road>18&&r(9)>.926&&band>.691)add(a,b,6.83+r(10)*8.764,r(11)>.714?1:0)
 })
}

// Short sheltered groups at field corners and in drainage hollows.
// Generate a neighbouring cell as well when its crown can reach across
// the seam, but give each actual trunk to exactly one streamed cell.
export function coppice(x,z,size,add){
 const e=C/1072,w=92,pad=31.95
 const across=x+size,end=z+size
 for(let i=floor((x-pad)/e);i*e<across+pad;i++){
   const col=mod(i,1072)
   for(let j=floor((z-pad)/w);j*w<end+pad;j++){
     const r=k=>hash(col,j,18497+k*3461)
     const u=(i+.043+.914*r(0))*e,v=(j+.047+.906*r(1))*w
     if(u<x-pad||u>across+pad||v<z-pad||v>end+pad||abs(v)>49967)continue
     const h=ground(u,v),trees=woods(u,v)
     if(h>280||h<-.7||trees>.624)continue
     const variation=noise(u,v,173,136)
     const damp=1-smooth(1.2,9.6,h)
     const open=(1-smooth(.451,.6,trees))
     if(r(2)>.038+.385*variation*variation*open+.181*damp)continue
     if(abs(v-homeZ)<112&&abs(wrap(u))<134)continue
     if(abs(v-shoreline.z)<134&&abs(wrap(u-shoreline.x))<106)continue
     const count=9+floor(18*r(3)),angle=r(4)*Math.PI
     const long=11.023+20.848*r(5),wide=4.151+long*.467*r(6)
     const scale=6.867+9.537*r(7),lean=cos(angle),depth=sin(angle)
     for(let k=0;k<count;k++){
        const from=20+k*7
        const ang=r(from)*Math.PI*2
        const radius=Math.sqrt(r(from+1))
        const q=radius*long*cos(ang),p=radius*wide*sin(ang)
        const a=u+q*lean-p*depth,b=v+p*lean+q*depth
        if(a<x||a>=across||b<z||b>=end||jetty(wrap(a),b,5.08))continue
        const tree=radius<.731&&r(from+2)>.23||r(from+3)>.826
        const type=tree?(h>183&&r(from+4)<.77?2:r(from+5)<.31?1:0):3
        const extent=tree?scale*(1.086-.391*radius+.416*r(from+6)):2.216+4.882*r(from+6)
        if(ground(a,b)>1.27)add(a,b,extent,type)
     }
   }
 }
}

// The approach has a long open view across the water on the inside
// of the bend. Five groups break the wind from the exposed upper field.
export function approachWood(x,z,size,add){
 const dx=shoreline.x-x,dz=shoreline.z-z
 if(dz< -147||dz>size-20||dx< -49||dx>size+86)return
 function put(a,b,width,type){
   if(a<x||a>=x+size||b<z||b>=z+size)return
   add(a,b,width,type)
 }
 const stands=[
   [18,  1,10.73,15.73,1,7],[28,1,12.84,18.54,0,8],
   [26, -1,10.61,13.13,0,6],[36,-1,9.73,17.77,1,4],
   [48,  1,11.68,13.6,0,7],[51,1,10.39,18.5,0,9],
   [66,  1,13.18,21.74,1,11],[71,1,9.45,13.2,0,9],
   [82,  1,11.84,17.63,0,7],[18,-1,24.03,16.8,1,6],
   [33,  1,36.45,11.35,0,6],[72,1,28.33,15.44,0,10]
 ]
 for(const [i,k,d,w,t,n] of stands){
   const p=factoryWay[i],u=p.x-k*p.v*d,v=p.z+k*p.u*d
   put(u,v,w,t)
   for(let j=0;j<n;j++){
     const r=a=>hash(i*2+k,j,7621+a*1417)
     const along=(r(0)-.5)*18.267,side=(r(1)-.532)*8.215
     const a=u+along*p.u-side*p.v,b=v+side*p.u+along*p.v
     put(a,b,2.392+4.822*r(2),3)
   }
 }
}
