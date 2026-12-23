import {M} from './material.js'
// A point at a corner of a flat convex four-sided face has two zero
// distances to its four edges. Only the distances to the OTHER edges
// need storing. After interpolation each distance is still linear in
// the tangent plane, including on both triangles of a tapering block.
//
// Use this only where the scan coordinates can be recovered from the
// original stonecutting projection. Keep lettering, printed UVs, curves,
// animation, light addresses and the size of the vertex record intact.
const materials=[M.masonry,M.spall,M.stone,M.keystone,M.lime,M.mire]
export const sizing=new Float32Array(256)
for(let m of materials)sizing[m.id]=1/m.repeat
const {min,max,abs,sqrt,round}=Math
export function dressStone({data:p,ink,facing:n},options,stats){
 if(options.animated||options.leaf||options.custody||options.polished||
      options.liquid||options.glass||options.proxy||options.siding||options.levels)return 0
 const vertices=ink.length/4
 if(vertices%4!==0)return 0
 // Quantisation here identifies coincident vertices. It does not move
 // them. Tolerance below a quarter mm excludes even a thin mortar joint.
 const point=k=>((round(p[k]*4096)*131072+round(p[k+1]*4096))*524288+round(p[k+2]*4096))
 const neighbours=new Map()
 const names=[],widths=new Float64Array(8)
 let dressed=0,shared=0
 outer:for(let i=0;i<vertices;i+=4){
   const mat=ink[i*4+3],scale=sizing[mat]
   if(!scale)continue
   const a=i*7,k=i*3
   const nx=n[k],ny=n[k+1],nz=n[k+2]
   const axis=abs(nx)>abs(ny)&&abs(nx)>abs(nz)?0:abs(ny)>abs(nz)?1:2
   for(let j=0;j<4;j++){
      const t=k+j*3
      if(n[t]!==nx||n[t+1]!==ny||n[t+2]!==nz||ink[(i+j)*4+3]!==mat)continue outer
      const u=a+j*7
      const x=axis===0?p[u+2]:p[u],y=axis===1?-p[u+2]:p[u+1]
      if(abs(p[u+3]-x*scale)>.000015||abs(p[u+4]-y*scale)>.000015)continue outer
   }
   const len=sqrt(nx*nx+ny*ny+nz*nz)
   if(len<32760)continue
   for(let j=0;j<4;j++){
      const u=a+7*j,v=a+7*((j+1)&3)
      const x=p[v]-p[u],y=p[v+1]-p[u+1],z=p[v+2]-p[u+2]
      const side=sqrt(x*x+y*y+z*z)
      if(side<.012||side>=63)continue outer
      // A ruled strip can have one nominal normal but a twisted
      // corner. Preserve its original coordinates without smoothing.
      if(abs(nx*x+ny*y+nz*z)>.00017*len)continue outer
      const s=1/(len*side)
      const dx=(ny*z-nz*y)*s,dy=(nz*x-nx*z)*s,dz=(nx*y-ny*x)*s
      for(let far=2;far<=3;far++){
         const q=(j+far)&3,h=a+7*q
         const d=dx*(p[h]-p[u])+dy*(p[h+1]-p[u+1])+dz*(p[h+2]-p[u+2])
         // Skip concave quads, duplicate corners and tiny mouldings.
         if(d<.011||d>62.99)continue outer
         widths[2*q+(3-far)]=d
      }
      names[j]=point(u)
   }
   // In the unused upper bits of u, record the projection. The upper
   // bits of v select hidden sides. Neither reaches a 0.1 mm error.
   for(let j=0;j<4;j++){
      const u=a+7*j
      p[u+3]=64*(2+axis)+widths[2*j]
      p[u+4]=widths[2*j+1]
   }
   // A masonry arch is built from wedges. Suppress internal sides of
   // adjacent coplanar faces, along with re-entrant corners. Projecting
   // edges catch light, the flat divisions of an arch do not.
   for(let j=0;j<4;j++){
      const u=names[j],v=names[(j+1)&3]
      const key=min(u,v)+'/'+max(u,v)
      const prior=neighbours.get(key)
      if(prior===undefined){neighbours.set(key,i+j);continue}
      const back=prior&~3,t=back*3
      const parallel=nx*n[t]+ny*n[t+1]+nz*n[t+2]>1.042e9
      const at=a+7*((j+2)&3),ref=back*7+7*(prior&3)
      const inside=n[t]*(p[at]-p[ref])+n[t+1]*(p[at+1]-p[ref+1])+n[t+2]*(p[at+2]-p[ref+2])>12
      if(!parallel&&!inside)continue
      for(const edge of [prior,i+j]){
        const off=(edge&~3)*7+4,bit=1<<(edge&3)
        if((Math.floor(p[off]/64)&bit)!==0)continue
        for(let u=0;u<4;u++)p[off+7*u]+=64*bit
        shared++
      }
   }
   dressed++
 }
 if(stats)Object.assign(stats,{dressed,shared})
 return dressed
}

export const stoneProjection=`
  #if !defined(POLISHED) && !defined(STORES) && !defined(SIDING)
  setbacks=vec4(120.);
  if(uv.x>=128.){
    int code=int(pigment.a+.5);
    float rate=${materials.map(m=>'code=='+m.id+'?'+(1/m.repeat).toFixed(9)+':').join('')}.0;
    if(rate>.0){
      vec2 h=floor(uv/64.);
      vec2 dist=uv-h*64.;
      vec2 m=h.x<2.5?position.zy:h.x<3.5?vec2(position.x,-position.z):position.xy;
      wTex.xy=m*rate;
      int at=gl_VertexID&3,mask=int(h.y);
      setbacks=vec4(.0);
      setbacks[(at+1)&3]=dist.x;
      setbacks[(at+2)&3]=dist.y;
      setbacks=mix(setbacks,vec4(120.),notEqual(ivec4(mask)&ivec4(1,2,4,8),ivec4(0)));
    }
  }
  #endif
`
