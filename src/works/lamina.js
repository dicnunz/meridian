// Cross sections, albedo, tangent normals, coverage and roughness share
// a single coordinate frame, generated from the isolated plant blades.
import * as T from 'three'
import {contours} from './venation.js'
export const formName='herbarium'
export async function plantMaps(url,level=0){
 const im=new Image()
 im.src=url('underleaf.webp')
 await im.decode()
 if(im.width!==2048||im.height!==3072)throw Error('Check blade atlas size')
 let source=im
 if(level===2){
   source=document.createElement('canvas')
   source.width=1024
   source.height=1536
   const ctx=source.getContext('2d',{alpha:false})
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(im,0,0,1024,1536)
   im.removeAttribute('src')
 }
 const petals=new T.Texture(source)
 // Row zero in the file is the point nearest the stem.
 petals.flipY=false
 petals.anisotropy=level===0?8:3
 petals.needsUpdate=true
 const sections=new T.DataTexture(contours,34,36,T.RGBAFormat,T.FloatType)
 sections.needsUpdate=true
 return {nurseryBook:{value:petals},nurseryCuts:{value:sections}}
}

function outline(){
 // All species use the same topology, with the area at every cut
 // taken from its measured left and right edge. Keep a midrib even
 // with the reflected and shadow meshes.
 const flat=[],normal=[]
 for(let j=0;j<=32;j++)for(let i=0;i<=4;i++){
   flat.push(i*.5-1,j,0)
   normal.push(0,0,1)
 }
 const patch=(m,n)=>{
   const faces=[]
   for(let i=0;i<4;i+=m)for(let j=0;j<32;j+=n){
     const a=j*5+i,b=a+m,c=a+5*n,d=c+m
     faces.push(a,b,d,d,c,a)
   }
   return faces
 }
 // Each reduction merges one axis. Collapsing the extra cross sections
 // onto the retained ones leaves exactly the next list, including winding.
 const order=[],rungs=[]
 for(const [m,n] of [[1,1],[1,2],[2,2],[2,4],[2,8]]){
   const cut=patch(m,n)
   rungs.push({start:order.length,count:cut.length})
   order.push(...cut)
 }
 return {points:new Float32Array(flat),normals:new Float32Array(normal),
   order:new Uint16Array(order),rungs,cut:rungs[0].count,medium:rungs[3].count}
}
export const cutLeaf=outline()

export const measuredPoint=`
uniform highp sampler2D nurseryCuts;
vec2 specimenST;
vec3 measuredBlade(vec3 root,inout vec3 N){
 float signedId=leafTint.w;
 float id=abs(signedId);
 int tile=int(floor(id))-16;
 int row=int(position.y+.5);
 vec4 section=texelFetch(nurseryCuts,ivec2(row,tile),0);
 if(position.z>0.){
   // Interpolate the measured edges, rib, arc length and plate UVs
   // together, so neither the tip nor its venation can detach.
   int previous=row-(row&(-row));
   section=mix(section,texelFetch(nurseryCuts,ivec2(previous,tile),0),position.z);
 }
 vec4 ref=texelFetch(nurseryCuts,ivec2(33,tile),0);
 float across=mix(section.x,section.y,position.x*.5+.5);
 // Measured UVs are relative to the colour plate. The second plate
 // is stacked directly underneath, with matching dimensions.
 float sampleRow=position.y-position.z*float(row&(-row));
 specimenST=(ref.xy+ref.zw*vec2(across,sampleRow/32.))*vec2(1.,.5);
 vec3 a=leafAxis.xyz,b=leafGuide.xyz;
 vec3 Z=cross(a,b);
 float t=section.z;
 float x=across*leafAxis.w;
 float r=(across-section.w)*leafAxis.w;
 float phase=fract(id)*6.28318531;
 float age=leafGuide.w;
 float wave=sin(phase);
 if(signedId<.0){
   // Dried laminae curl upwards at different rates. Neither the midrib
   // nor the turned-up margin is allowed under the water or the stone.
   float s=sign(r);
   float cup=.082+.378*age;
   float ridge=.042+.133*age;
   float curl=(.011+.093*age+.028*wave)*t*t+.022*t;
   float fan=r*r*cup+abs(r)*ridge+curl;
   vec3 q=a*x+b*t+Z*max(.0,fan);
   N=normalize(Z-a*(2.*r*cup+s*ridge)-b*(2.*curl+.022));
   return root+q*leafRoot.w;
 }
 float w=.914*clock+root.z*.784+phase;
 float stir=.083*sin(w)+.058*cos(w*1.692+.493*root.y);
 float angle=max(.03,age+stir);
 float turn=(.321*wave+.413*stir)*t;
 float theta=t*angle;
 float u=sin(theta),v=cos(theta);
 // An inextensible arc with a small twist gives each edge its own
 // elevation, while preserving the length of the central rib.
 vec3 spine=(b*u-Z*(1.-v))/angle;
 vec3 way=b*v-Z*u,up=b*u+Z*v;
 vec3 sideways=a*cos(turn)+up*sin(turn);
 up=up*cos(turn)-a*sin(turn);
 float ribs=.00625*cos(44.7*(t-.56*abs(r))+phase)*smoothstep(.0,.13,abs(r));
 float roll=abs(r)*(.161-.047*wave)-r*r*(.712+.211*wave)+ribs;
 N=normalize(up-sideways*(sign(r)*(.161-.047*wave)-r*(1.424+.422*wave))-way*((.321*wave+.413*stir)*x));
 return root+(spine+sideways*x+up*roll)*leafRoot.w;
}
`
export const measuredColour=`
uniform sampler2D nurseryBook,millPond;
vec3 specimenLight(vec3 p,vec3 V,vec3 normal,float d){
 vec2 st=wTex.xy;
 float id=abs(wTex.w);
 float seed=fract(id);
 bool dry=wTex.w<.0;
 vec2 dx=dFdx(st),dy=dFdy(st);
 vec3 base=textureGrad(nurseryBook,st,dx,dy).rgb;
 vec3 detail=textureGrad(nurseryBook,st+vec2(.0,.5),dx,dy).rgb;
 float small=smoothstep(.0018,.027,max(length(dx),length(dy)));
 // The contour carries the bulk silhouette at distance. Only rely on
 // opacity for the fine slits between serrations and the missing tips.
 if(detail.b<.41-.397*small)discard;
 vec3 T=normalize(normal);
 vec3 D=normalize(plantFrame(T,dFdx(p),dFdy(p),dx,dy)[0]);
 vec3 B=normalize(cross(T,D));
 vec2 slope=(detail.rg-.5)*(1.481-.97*small);
 float outside=smoothstep(10.341,11.617,p.x);
 float glisten=(!dry?.231:.0)+(.337+.376*outside)*storm;
 float soak=.0;
 if(dry){
   vec3 surface=textureLod(millPond,p.xz/vec2(22.,52.)+.5,.0).rgb;
   soak=smoothstep(.422,.619,mix(surface.r,surface.b,storm))*(1.-smoothstep(.0,.096,p.y));
   glisten+=soak*.917;
 }
 // Water beads on waxy areas, with a narrow rim and a highlight
 // crossing the rounded side as the observer moves. Fade at a pixel.
 float close=1.-smoothstep(.000176,.00092,max(length(dx),length(dy)));
 vec2 drop=vec2(.0);
 float lens=.0;
 #ifndef ECONOMY
 if(close*glisten>.001){
    vec2 sampleAt=st*vec2(118.,189.)+seed*46.;
    vec2 tile=floor(sampleAt);
    float ratio=grit(tile.yx+seed);
    float size=.073+.146*ratio;
    vec2 b=(fract(sampleAt)-.5+.492*(vec2(grit(tile),grit(tile+.385))-.5))/size;
    float r=dot(b,b);
    float cover=(1.-smoothstep(.55,1.15,r))*smoothstep(.759-.377*glisten,.861-.29*glisten,ratio)*close;
    lens=cover*clamp(.313+.912*r,.0,1.);
    drop=cover*b*1.63;
    slope=mix(slope,drop,cover);
 }
 #endif
 vec3 N=normalize(T+D*slope.x+B*slope.y);
 vec3 face=dot(V,N)>.0?N:-N;
 float view=lim(dot(face,V));
 float front=dot(face,sun);
 float back=max(.0,-front);
 float facing=max(.0,front);
 float visible=directPlant(p,front>.0?face:-face,abs(front));
 float canvas=lim((detail.b-.62)*2.63);
 float rough=clamp(.131+.724*canvas-.252*glisten-lens*.611,.093,.814);
 float warm=day*(1.-.89*storm)*visible;
 vec3 rgb=base*wPaint.rgb;
 // Oxidation starts at the damaged margins, with creases preserving
 // little islands of colour. A recent fall keeps a brighter surface.
 if(dry){
   float age=crease(st*vec2(53.64,71.11)+seed*7.31);
   float spot=mix(crease(st*321.19+age*.41),.514,small);
   float decay=smoothstep(.646,.857,age*.561+.232*seed+.391*spot);
   vec3 umber=vec3(.913,.704,.473)*luminaire(rgb);
   rgb=mix(rgb,umber,.193+.761*decay);
   rgb*=.824+.214*age+.181*spot-.291*decay;
 }
 rgb=rgb*rgb;
 float fleck=crease(st*2507.);
 // A damp leaf is darkest where it is pressed against the floor.
 float edge=smoothstep(.0,.068,p.y);
 float fibre=.951+.097*fleck;
 float vein=lim((base.g-.141)*1.57);
 vec3 key=tintedSun()*warm;
 vec3 indirect=mix(vec3(.021,.037,.048),vec3(.261,.332,.419),day)*(.711+.322*face.y);
 indirect+=vec3(.123,.071,.017)*(1.-day);
 indirect*=mix(.813,2.164,outside);
 if(dry)indirect*=.423+.512*sqrt(edge);
 float forward=lim(-dot(sun,V));
 float transmitted=(dry?.288:.731)*back*(.722+.798*forward*forward*forward);
 vec3 membrane=vec3(1.174,1.333,.746)*(.821+.543*vein);
 vec3 col=rgb*fibre*(indirect+key*(.177+2.271*facing+2.38*transmitted*membrane));
 vec3 H=normalize(V+sun);
 float exponent=3.7/(rough*rough);
 float glitter=pow(lim(dot(H,face)),exponent);
 float glint=glitter*(.117+.219*glisten+2.364*lens)*facing;
 col+=key*glint+indirect*(.117+.294*glisten)*pow5w(1.-view);
 if(glisten>.1){
   vec3 R=reflect(-V,face);
   vec3 wet=min(skyWorks(R),vec3(.831+1.417*visible));
   float open=smoothstep(.483,.957,R.x)*smoothstep(-.11,.611,R.y);
   col+=wet*(.11+open*.71)*(.452*soak+.37*glisten+.941*lens)*(.026+.871*pow5w(1.-view));
   col+=indirect*(.264+.58*max(0.,R.y))*(lens*lens);
 }
 #ifndef TEST_PLANT
 if(lampPower.x+lampPower.y+lampShape.z+lampShape.w>.001){
    vec3 flux=photometric(vPos);
    col+=flux*((.427+2.06*view)*rgb+.061*pow(view,17.));
 }
 #endif
 return col;
}
`
