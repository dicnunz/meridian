// Hand woven runner from upstairs. Heights are relative to the oak
// floorboards. The mat has settled flat at the feet of the desk chair,
// but the bindings are wavy and the west corner is beginning to turn.
import {M,colour,tone} from './material.js'
import {Y,Z,norm,sub,cross,pseudo,plus} from './casting.js'
import {labelUV} from './folio.js'

const width=3.061,length=2.241
const edge=colour(M.cork,0x432a26)
const flax=colour(M.paper,0xaf9060)
const {min,exp,cos,sin}=Math
const grid=38,rows=28
export const rugFaces=grid*rows
export const rug=[-14.047,.003,21.956]
export const angle=-.0431
const square=z=>z*z
function surface(u,v){
 const l=min(u,1-u),w=min(v,1-v)
 const rise=exp(-min(l,w)*22)
 const fold=exp(-square((u-.065)*8.3)-square((v+.013)*19))
 const x=width*(u-.5)+rise*(.004*sin(13*u+19*v)+.009*sin(21*v))-.018*fold
 const z=length*(v-.5)+rise*(.005*sin(17*v+14*u)+.007*sin(32*u))+.058*fold
 const wave=.0037*sin(35*u+27*v)+.002*cos(61*u-33*v)
 const y=.0114+rise*(.0028+wave)+fold*.063
 return [x,y,z]
}
export function rugAt(x,z){
 const a=x-rug[0],b=z-rug[2]
 const u=(a*cos(angle)-b*sin(angle))/width+.5
 const v=(a*sin(angle)+b*cos(angle))/length+.5
 if(u<0||u>1||v<0||v>1)return 0
 return surface(u,v)[1]+rug[1]
}
function weave(g){
 const [lo,,hi]=labelUV('loom',5)
 const uvs=(u,v)=>[lo[0]+(hi[0]-lo[0])*u,hi[1]-(hi[1]-lo[1])*v]
 const sample=(i,j,d=.003)=>{
   const a=i/grid,b=j/rows,p=surface(a,b)
   const du=sub(surface(a+d,b),surface(a-d,b))
   const dv=sub(surface(a,b+d),surface(a,b-d))
   return [p,norm(cross(dv,du)),uvs(a,b)]
 }
 for(let i=0;i<grid;i++)for(let j=0;j<rows;j++){
    const a=sample(i,j),b=sample(i,j+1),c=sample(i+1,j+1),d=sample(i+1,j)
    g.face(a[0],b[0],c[0],d[0],M.tuft,[a[1],b[1],c[1],d[1]],[a[2],b[2],c[2],d[2]])
    // The turned edge backs onto the coarse foundation. An irregular
    // selvedge keeps the pile just off the worn surface of the boards.
    function bind(t,s){
       const x=plus(t[0],Y,-.01023),y=plus(s[0],Y,-.01023)
       g.face(s[0],t[0],x,y,edge)
    }
    if(!i)bind(a,b)
    if(!j)bind(d,a)
    if(i===grid-1)bind(c,d)
    if(j===rows-1)bind(b,c)
    if(i<9&&j<5){
       const reverse=p=>plus(p[0],Y,-.01023)
       g.face(reverse(b),reverse(a),reverse(d),reverse(c),edge)
    }
 }
}
function threads(g){
 const rng=pseudo(531)
 // Knot clusters on the two short ends. Each pair shares a root,
 // finishing in two separate tapered hanks flattened underfoot.
 for(let s of [-1,1])for(let i=0;i<134;i++){
    const u=(s+1)*.5,v=(i+.937+.084*rng())/135
    const h=surface(u,v),a=plus(h,Y,-.0041)
    a[0]-=.006*s
    const b=[h[0]+s*(.015+rng()*.01),.0051,h[2]+.0016*Math.sin(i*.218)+.0009*(rng()-.5)]
    const r=.0055+.00061*rng()
    const shade=tone(flax,.832+.368*rng())
    const ribbon=(a,b,m,n,mat)=>{
       // Winding is constant on the two sides of the mat.
       const up=norm([-.113*s,1.,-.471]),down=norm([.141*s,1.,.533])
       g.face(plus(a,Z,-s*m),plus(a,Z,s*m),plus(b,Z,s*n),plus(b,Z,-s*n),mat,[up,down,down,up])
    }
    ribbon(a,b,r,.0057,shade)
    for(let side of [-1,1]){
       const x=plus(b,Z,side*.0032)
       const worn=(i<26&&s===-1)||rng()<.081
       const y=[x[0]+s*(.022+rng()*.021)*(worn?.413:1),.0017+.0022*rng(),
          x[2]+.0024*Math.sin(.192*i+s)+.0012*(rng()-.5)+.00061*side]
       ribbon(x,y,.00271,.00173,tone(shade,.851+rng()*.211))
    }
 }
}
export function floorCloth(g){
 g.yaw(rug,angle,()=>g.batch('watchOffice',()=>{weave(g);threads(g)}))
}
