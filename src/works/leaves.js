// A rolled, five-pointed blade. The same outline is rasterised for
// the window shadows, the player and the mirror in the wet tiles.
import * as T from 'three'
import {formName,cutLeaf,measuredPoint,measuredColour} from './lamina.js'
const margin=[
 [.181,-.082],[.313,-.041],[.457,.068],[.311,.135],[.396,.22],
 [.462,.296],[.55,.452],[.32,.392],[.255,.371],[.214,.45],
 [.16,.587],[.077,.713],[0,.973]
]
const rim=[...margin,...margin.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
const advance=.26
const data=[]
for(const [x,y] of [[0,0],...rim,[-.014,0],[-.012,-advance],[.012,-advance],[.014,0]]){
 const z=y>-.12?.134*Math.abs(x)+.043*Math.sin(y*4.719)*Math.sin(x*18.7):0
 data.push(x,y,z)
}
const contour=steps=>{
 const selected=[...steps,...steps.filter(i=>i!==margin.length).reverse().map(i=>margin.length*2-i)]
 const tri=[]
 for(let i=1;i<selected.length;i++)tri.push(0,selected[i-1],selected[i])
 return tri
}
const rich=contour(margin.map((_,i)=>i+1))
const simple=contour([1,3,4,7,9,13])
const stem=rim.length+1
rich.push(stem,stem+1,stem+2,stem+2,stem+3,stem)
const points=new Float32Array(data)
const order=new Uint16Array([...rich,...simple])
const normals=(()=>{
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(points,3))
 geo.setIndex(new T.BufferAttribute(new Uint16Array(rich),1))
 geo.computeVertexNormals()
 return geo.attributes.normal.array
})()

// Narrow, folded, doubly toothed leaves for the birch. The silhouette
// reduces to a four-facet kite without changing the root or colour.
const ivy={points,normals,order,cut:rich.length}
const silver=(()=>{
 const half=[[0,-.142],[.129,-.087],[.277,.011],[.303,.179],[.277,.192],
 [.296,.263],[.251,.27],[.246,.393],[.191,.444],[.147,.597],[.09,.658],[0,.971]]
 const loop=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
 const shape=[.0,.258,.081]
 for(const [x,y] of loop)shape.push(x,y,.028*Math.sin(4.21*y)+.012*Math.sin(x*17.4))
 const near=[],far=[1,4,9,12,15,20],reduced=[]
 for(let i=0;i<loop.length;i++)near.push(0,i+1,(i+1)%loop.length+1)
 for(let i=1;i+1<far.length;i++)reduced.push(far[0],far[i],far[i+1])
 const k=shape.length/3
 shape.push(-.009,-.126,-.011,-.006,-.26,-.012,.006,-.26,-.012,.009,-.126,-.011)
 near.push(k,k+1,k+2,k+2,k+3,k)
 const middle=[]
 const outline=[1,3,5,8,11,12,14,16,19,21]
 for(let i=0;i<outline.length;i++)middle.push(0,outline[i],outline[(i+1)%outline.length])
 const pos=new Float32Array(shape)
 const source=new T.BufferGeometry()
 source.setAttribute('position',new T.BufferAttribute(pos,3))
 source.setIndex(near)
 source.computeVertexNormals()
 return {points:pos,normals:source.attributes.normal.array,order:new Uint16Array(near.concat(reduced,middle)),cut:near.length,medium:middle.length}
})()
export function hedgeGeometry(part){
 const g=new T.InstancedBufferGeometry()
 g.name=part.name
 const form=part.options.blade===formName?cutLeaf:part.options.blade==='silver'?silver:ivy
 const vertices=new T.BufferAttribute(form.rungs?form.points.slice():form.points,3)
 if(form.rungs){
   g.userData.rungs=form.rungs
   vertices.setUsage(T.DynamicDrawUsage)
 }
 g.setAttribute('position',vertices)
 g.setAttribute('normal',new T.BufferAttribute(form.normals,3))
 g.setIndex(new T.BufferAttribute(form.order,1))
 g.userData.cut=form.cut
 g.userData.medium=form.medium||0
 const groups=new T.InstancedInterleavedBuffer(part.data,16,1)
 for(const [i,key] of ['leafRoot','leafAxis','leafGuide','leafTint'].entries()){
    g.setAttribute(key,new T.InterleavedBufferAttribute(groups,4,i*4,false))
 }
 g.instanceCount=part.data.length/16
 g.boundingBox=new T.Box3()
 const pt=new T.Vector3()
 for(let i=0;i<part.data.length;i+=16)g.boundingBox.expandByPoint(pt.fromArray(part.data,i))
 g.boundingBox.expandByScalar(part.options.broad?1.617:part.options.blade?.693:.552)
 g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
 detailLeaf(g,true)
 return g
}
// Per-stand topology. Store the interpolation in a 165-point outline,
// never in the thousands of instance records. Retained points are
// invariant during a merge, including every sun and mirror vertex.
export function leafPatch(geo,step,fraction){
 const u=geo.userData,patch=u.rungs[step]
 geo.setDrawRange(patch.start,patch.count)
 // The low pass uses only invariant samples. Preserve the interpolated
 // outline for the next eye pass, even if the camera has not moved.
 if(step===4)return
 if(u.cutStep===step&&u.fold===fraction)return
 const points=geo.attributes.position,interval=[1,0,2,4][step]
 for(let j=0,k=0;j<=32;j++){
   const collapse=interval&&(j&-j)===interval?fraction:0
   for(let i=0;i<=4;i++,k+=3){
     const x=i*.5-1
     points.array[k]=step===1&&(i&1)?x*(1-fraction):x
     points.array[k+2]=collapse
   }
 }
 points.needsUpdate=true
 u.cutStep=step;u.fold=fraction
}
export function detailLeaf(geo,richly){
 const {cut,medium,rungs}=geo.userData
 if(rungs)return leafPatch(geo,richly===1?3:richly?0:4,0)
 if(medium&&richly===1)geo.setDrawRange(geo.index.count-medium,medium)
 else geo.setDrawRange(richly?0:cut,richly?cut:geo.index.count-cut-medium)
}

export function leafDetailAt(g,options,eye,level,fast){
 const near=g.boundingBox.distanceToPoint(eye)
 const k=level===0?1:level===1?.731:.48
 const rich=options.broad?fast?5.14:9.84:options.canopy?fast?1.77:2.987:
    options.blade?fast?2.47:4.98:fast?5.47:9.47
 const mid=options.broad?fast?13.14:21.82:fast?5.41:10.4
 if(!g.userData.rungs||near>=mid){
   detailLeaf(g,near<rich*k||(options.blade&&near<mid?1:0))
   return
 }
 // A bed wrapping a window is often concave. The closest corner of
 // the box can lie metres in front of every leaf. Measure the actual
 // roots when a stand is close, keeping a guard for wind and arc length.
 const extra=options.broad?1.617:.693
 const group=g.attributes.leafRoot.data,roots=group.array
 let d2=(mid+extra)**2
 for(let i=0;i<roots.length;i+=group.stride){
   const x=roots[i]-eye.x,y=roots[i+1]-eye.y,z=roots[i+2]-eye.z
   d2=Math.min(d2,x*x+y*y+z*z)
 }
 const d=Math.sqrt(d2)-extra
 if(d>=mid)return leafPatch(g,4,0)
 const a=rich*k
 const low=.736*a,s0=.929*a,s1=1.146*a,s2=1.625*a
 if(d<s0)return leafPatch(g,0,T.MathUtils.smoothstep(d,low,s0))
 if(d<s1)return leafPatch(g,1,T.MathUtils.smoothstep(d,s0,s1))
 if(d<s2)return leafPatch(g,2,T.MathUtils.smoothstep(d,s1,s2))
 leafPatch(g,3,T.MathUtils.smoothstep(d,s2,mid))
}

// Wood and petioles evaluate the same field at a shared position.
// Along the bank slow gusts cross several crowns before the finer
// rustle catches the individual blades around their fixed stem.
export const branchWind=`
vec3 lakeBreeze(vec3 p,float t){
  float h=max(.0,p.y-1.89);
  float wave=t*.967+.516*p.z+.172*p.y;
  float low=sin(wave)+.471*sin(.595*wave+1.473);
  float tip=sin(2.185*t+1.144*p.z-.748*p.x+p.y);
  float wake=cos(.651*t+.396*p.z-.426*p.x);
  float weight=min(h*h*.000802,.071);
  return weight*vec3(low+.316*tip,-.139*abs(low),.728*wake-.362*tip);
}
`
export const leafProjector=`
${branchWind}
attribute vec4 leafRoot,leafAxis,leafGuide,leafTint;
${measuredPoint}
vec3 bladePoint(inout vec3 N){
 vec3 g=leafRoot.xyz;
 if(g.x>11.977||g.z< -26.7)g+=lakeBreeze(g,clock);
 if(abs(leafTint.w)>=16.)return measuredBlade(g,N);
 specimenST=position.xy;
 vec3 a=leafAxis.xyz,b=leafGuide.xyz;
 vec3 z=cross(a,b);
 float var=leafGuide.w;
 vec3 p=position;
 float h=max(.0,p.y+.26);
 float arc;
 if(leafTint.w>.0){
   float wind=sin(1.486*clock+g.z*.813+g.y*.314);
   float flutter=sin(3.14*clock+leafTint.w+g.y*4.17+g.z);
   float lean=(.033+.102*max(0.,wind))*flutter+.16*wind;
   // Bend with the weather, without moving the stem off the wood.
   arc=.117-.388*var+lean*(.37+var*.83);
   p.z+=h*h*arc;
   p.x+=h*.103*(wind+flutter*.466);
   N.y-=2.*h*arc*N.z;
 }else{
   p.z=max(.0,p.z*.616)+(.014+var*.077)*h*h;
   N.y-=h*.24*N.z;
 }
 p.x*=leafAxis.w;
 p.y=h;
 N=normalize(a*N.x+b*N.y+z*N.z);
 return g+(a*p.x+b*p.y+z*p.z)*leafRoot.w;
}
`
export const hedgeCaster=`
uniform float clock;
${leafProjector}
void main(){
 vec3 n=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(bladePoint(n),1.);
}
`
export const bladeColour=`
${measuredColour}
// Distances to the three middle nerves and their laterals. Fine
// markings fall away with the projected diameter of the blade.
float venation(vec2 p,vec2 q){
 float along=clamp(dot(p,q)/dot(q,q),.0,1.);
 float x=length(p-along*q);
 float aa=.008+fwidth(x)*.65;
 return (1.-smoothstep(.001,aa*2.,x))*(1.-along*.811)*(.012/aa);
}
void main(){
 #ifndef TEST_PLANT
 if(casting){finish(vec3(1.),1.);return;}
 #endif
 vec3 V=worksEye-wPoint;
 float dist=max(.001,length(V));V/=dist;
 vec3 n=normalize(wNormal);
 if(abs(wTex.w)>=16.){
   vec3 light=specimenLight(wPoint,V,n,dist);
   if(worksMirror){gl_FragColor=vec4(light,1.);return;}
   exposePlant(light,1.,-V,dist);
   return;
 }
 vec3 N=n*(dot(n,V)>.0?1.:-1.);
 float forward=dot(sun,N);
 float ndv=lim(dot(N,V));
 float back=lim(-forward);
 vec2 st=wTex.xy;
 vec2 p=vec2(abs(st.x),st.y);
 float a=wTex.z;
 float dried=1.-step(.0,wTex.w);
 vec3 dye=wPaint.rgb;
 float stem=step(st.y,-.012)*step(p.x,.015);
 dye=mix(dye,vec3(.483,.349,.117),stem);
 float fold=1.-.221*exp(-.53*dot(st,st))-.073*sin(st.x*23.+st.y*2.);
 float scale=1.-smoothstep(.122,.354,length(fwidth(st)));
 vec3 colour=dye*dye;
 #ifndef ECONOMY
 if(scale>.003){
    vec3 varied=texture(worksScan,vec3(st*.319+a*2.17,6.)).rgb;
    float margin=dot(varied,vec3(.33,.44,.23));
    float along=venation(p,vec2(.0,.973));
    float f=venation(p,vec2(.55,.452));
    float g=venation(p,vec2(.457,.068));
    float grain=lim((margin-.451)*2.94);
    float dimple=crease(vec2(st.x*28.+a*33.,st.y*22.));
    float side=pow(.5+.5*cos((st.y-p.x*.427)*52.+dimple*.816),9.);
    float filaments=(along+f+g)*.41+side*.087;
    colour*=1.+(.454*(margin-.692)+.146*(dimple-.51))*scale;
    colour+=vec3(.176,.183,.046)*filaments*scale;
    float lesion=lim(1.-(dimple+grain)*3.142)*scale;
    colour=mix(colour,vec3(.171,.091,.012),lesion*.67);
 }
 #endif
 float lit=directPlant(wPoint,forward>.0?N:-N,abs(forward));
 float outdoors=smoothstep(10.293,11.649,wPoint.x);
 vec3 irradiance=vec3(.58,.721,1.)*(.134+.353*outdoors)*(.431+.57*day)*(.672+.328*N.y);
 irradiance*=mix(.092,1.,day);
 vec3 specTint=mix(vec3(.393,.464,.52),vec3(1.),outdoors);
 float glint=pow(lim(dot(reflect(-sun,N),V)),38.);
 float glossy=.142*glint*max(.0,forward);
 vec3 key=tintedSun()*throughGlass(wPoint)*day*(1.-.842*storm)*lit;
 float through=.201+.736*pow(lim(dot(-V,sun)),3.);
 vec3 thin=colour*vec3(.921,1.03,.545)*(1.-dried*.834);
 vec3 solar=key*(colour*(2.56*lim(forward)+.121)+thin*back*(1.074+through*2.623));
 vec3 rgb=fold*(solar+colour*irradiance)+specTint*key*glossy;
 if(arcLight.w>.0){
    float along=dot(N,arcLight.xyz);
    vec3 strike=strikeLight(wPoint,along>.0?N:-N);
    vec3 translucent=along<.0?thin*1.613:colour*2.768;
    float wet=pow(lim(dot(reflect(-arcLight.xyz,N),V)),25.);
    rgb+=fold*(translucent*(abs(along)+.127)*strike+colour*arcTint*(.214+.291*outdoors)*arcLight.w)
       +specTint*strike*(wet*.379);
 }
 float rim=pow5w(1.-ndv)*.117;
 rgb+=vec3(.75,.834,1.)*rim*irradiance;
 #ifndef TEST_PLANT
 rgb+=photometric(vPos)*(colour*(.589+1.61*ndv)*fold+.141*glossy*specTint);
 #endif
 rgb*=1.-dried*.273;
 if(worksMirror){gl_FragColor=vec4(rgb,1.);return;}
 exposePlant(rgb,1.,-V,dist);
}
`
