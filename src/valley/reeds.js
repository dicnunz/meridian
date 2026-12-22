import {blade,flags,flower,pad,rush} from './shore.js'
const {sin,cos,PI,max,pow}=Math
// Indexed leaf ribbons. The close model retains each keel and the
// continuous bend of the lamina. The middle one keeps the same outline.
export function inflorescence(species,lod){
 const p=[],n=[],uv=[],attr=[],index=[]
 const fine=lod===0,far=lod===2,tau=2*PI
 function v(x,y,z,nx,ny,nz,u,w,kind,tone){
   const length=Math.hypot(nx,ny,nz)
   p.push(x,y,z)
   n.push(nx/length,ny/length,nz/length)
   uv.push(u,w);attr.push(kind,tone)
   return p.length/3-1
 }
 function quad(a,b,c,d){ index.push(a,c,b,a,d,c) }
 function ribbon(angle,span,run,lift,bow,thick,twist,kind,tone,rows,keel=false){
   const ux=cos(angle),uz=sin(angle),cols=keel?3:2
   const t0=p.length/3
   for(let j=0;j<=rows;j++){
     const t=j/rows
     const curl=1-cos(t*1.571)
     const len=span+run*(t*.17+curl*.83)
     const high=lift*t+bow*sin(t*PI)
     const dl=run*(.17+sin(t*1.571)*1.303)
     const dh=lift+bow*PI*cos(t*PI)
     const normal=Math.hypot(dh,dl)
     const along=dl/normal,vertical=dh/normal
     const spin=twist*(sin(t*PI*.619)-.48)
     const qx=-uz*cos(spin)-ux*vertical*sin(spin)
     const qz=ux*cos(spin)-uz*vertical*sin(spin)
     const qy=along*sin(spin)
     const ax=-ux*vertical*cos(spin)+uz*sin(spin)
     const az=-uz*vertical*cos(spin)-ux*sin(spin)
     const ay=along*cos(spin)
     const thickness=kind===3?(t>0?.087:1):kind===5?
        .048+pow(sin(t**1.64*3.125),.608):.052+.974*pow(sin(.51*t+1.988*(1.-t)),.663)*(1.-t**5)
     for(let k=0;k<cols;k++){
       const s=k*2/(cols-1)-1
       const off=thick*thickness*s
       const dip=keel?Math.abs(off)*.315:0
       const fold=keel?s*.315:.075*s
       const id=v(ux*len+qx*off+ax*dip,high+qy*off+ay*dip,uz*len+qz*off+az*dip,
         ax-qx*fold,ay-qy*fold,az-qz*fold,s,t,kind,tone*(1.-.071*s+.183*t))
       if(j&&k)quad(id-cols-1,id-cols,id,id-1)
     }
   }
 }
 if(species===rush||species===blade){
   const b=species===blade
   const count=far?(b?4:2):fine?(b?11:6):(b?7:4)
   for(let i=0;i<count;i++){
     const seed=((i+3)*.618034)%1,y=.413+.389*seed+(b?.237:0)
     const d=1-seed,span=(b?.018:.012)*d
     const r=(b?.097:.026)+(b?.393:.226)*d
     const width=b?.0117:.0101
     const shade=.72+.22*seed+.081*(i%2)
     const a=i*2.399953+(b?.92:.17)
     if(far){
       const ux=cos(a),uz=sin(a)
       const w=width*(b?2.07:2.78)
       const id=v(ux*r,y,uz*r,-ux,.45,-uz,0,1,0,shade*1.19)
       v(uz*w+ux*span,0,-ux*w+uz*span,-ux,.02,-uz,-1,0,0,shade)
       v(-uz*w+ux*span,0,ux*w+uz*span,-ux,.02,-uz,1,0,0,shade)
       index.push(id,id+1,id+2)
     }else ribbon(a,span,r,y,(b?.262:.176)*d+.013,width*(fine?1:1.57),
        .45+sin(2.716*i+.43)*1.16,0,shade,fine?5:2,fine&&i<4)
   }
   if(!b){
     // The lower female spike has a plush blunt end under the broken-off
     // staminate tip. At distance a second plane keeps the dark seed head.
     if(fine){
       const profile=[[0,.0048,1],[.599,.0044,1],[.804,.0032,1],
         [.808,.0092,2],[.82,.011,2],[.963,.0099,2],[.974,.0078,2],
         [.979,.0027,2],[.981,.0016,3],[1.041,.00085,3]]
       let last
       for(const [y,w,kind] of profile){
         const here=p.length/3
         for(let i=0;i<7;i++){
           const a=tau*i/7,q=cos(a),s=sin(a)
           v(q*w+.074*y*y,y,s*w,q-.146*y,y>.966?.59:.012,s,q,y,kind,1.)
           const k=(i+1)%7
           if(last!=null)quad(last+i,last+k,here+k,here+i)
         }
         last=here
       }
     }else{
       for(let i=0;i<2;i++){
         const a=1.571*i+.321,u=cos(a),s=sin(a)
         for(let k=0;k<2;k++){
           const lo=k?.806:0,hi=k?.978:.807
           const w=(k?.0113:.0056)*(far?1.77:1.11)
           const id=p.length/3
           for(let j=0;j<4;j++){
             const side=j===0||j===3?-1:1,y=j<2?lo:hi
             v(.074*y*y+side*w*u,y,side*w*s,-s,.148,u,side,y,k?2:1,1.)
           }
           quad(id,id+1,id+2,id+3)
         }
       }
     }
   }
 }else if(species===flags){
   const count=fine?7:far?3:5
   for(let i=0;i<count;i++){
     const a=i*2.39995+.71,r=.219+.34*((i*.784)%1)
     const lift=1.-.623*r
     const ux=cos(a),uz=sin(a)
     const nx=-ux*.446,nz=-uz*.446
     const rows=fine?8:far?2:4
     for(let j=0;j<=rows;j++){
       const t=j/rows
       const l=r*(.379*t+.621*t*t)
       const w=(.006+max(0.,sin(max(0.,(t-.41)/.59)*PI))**.681*.091+.045*max(0.,1.-Math.abs(t-.511)*9.46))
       for(let k=0;k<=2;k++){
         const off=(k-1)*w
         const id=v(ux*l+uz*off,lift*t+.117*sin(t*PI)+.381*Math.abs(off),uz*l-ux*off,
           nx-uz*(k-1)*.312,.446+.572*t,nz+ux*(k-1)*.312,k-1,t,4,.813+.177*t)
         if(j&&k)quad(id-4,id-3,id,id-1)
       }
     }
   }
 }else if(species===pad){
   const count=fine?36:far?10:19,rows=fine?2:1
   const root=v(0,.009,0,0,1,0,0,0,6,.858)
   for(let j=1;j<=rows;j++){
     for(let i=0;i<=count;i++){
       const a=.092+(tau-.184)*i/count,t=j/rows
       const x=cos(a),z=sin(a)
       const radius=t*(.941+x*.036+.016*sin(a*6.134))
       const curl=t*t*(.093+.045*cos(3*a)+.037*sin(6*a+.4))+.032*t
       const k=v(x*radius,curl,z*radius*.927,-.19*t*x,1,-.19*t*z,x*t,t*z,6,.831+.198*t+.049*sin(3*a))
       if(!i)continue
       if(j===1)index.push(root,k,k-1)
       else quad(k-2-count,k-1-count,k,k-1)
     }
   }
 }else if(species===flower){
   const petals=fine?25:far?7:13
   for(let i=0;i<petals;i++){
     const t=i/petals,a=i*2.39995
     ribbon(a,.014,1.02-.811*t,.488+.534*t-.122*t*t,-.153*(1.-t),
         .225-.103*t,.116*sin(a),5,1.087-.029*sin(i*4.18),fine?6:2,fine)
   }
   if(!far)for(let i=0;i<(fine?33:7);i++){
     const t=i/(fine?33:7),a=i*2.39995
     ribbon(a,.004,.193*t,1.062-.177*t,.06,.039,.027,7,1.26-.22*t,2)
   }
 }
 return {p,n,uv,attr,index}
}
