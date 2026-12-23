import { contactLight } from './soft.js'
import { binnacles } from './pattern.js'
const centre = (i) =>
  'vec2(' +
  binnacles[i]
    .slice(0, 2)
    .map((x) => x.toFixed(6))
    .join(',') +
  ')'
export const castVertex = `
attribute vec4 tint;
attribute vec2 reach;
uniform vec4 marineMotion;
varying vec3 ply,roundDir,grainAxis;
varying vec4 dye;
varying vec2 clearSide,art;
mat2 rudder(float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c);
}
void main(){
 int byteId=int(tint.a*255.+.5);
 int part=byteId/40,m=byteId-part*40;
 vec3 p=position,n=normal;
 vec3 base=vec3(1.,0.,0.);
 if(part==1||part==2){
   if(part==2){
      mat2 blade=rudder(marineMotion.w);
      p.xy=blade*(p.xy+vec2(0.,.588))-vec2(0.,.588);
      n.xy=blade*n.xy;
   }
   // Positive helm turns the bow to starboard. At the transom
   // the propeller then pushes the stern in the opposite direction.
   mat2 pivot=rudder(-.394*marineMotion.x);
   p.xz=pivot*(p.xz-vec2(0.,2.336))+vec2(0.,2.336);
   n.xz=pivot*n.xz;base.xz=pivot*base.xz;
 }
 if(m>=30&&m<=32){
   vec2 at=m==30?${centre(0)}:m==31?${centre(1)}:${centre(2)};
   float rpm=marineMotion.y;
   float f=m==30?rpm:m==31?marineMotion.z*(.798+.085*rpm+.002*sin(clock*6.)):
                    marineMotion.z*(.272+.534*rpm+.004*sin(clock*11.));
   float a=2.356194*(1.-2.*f);
   mat2 fold=rudder(a);
   p.xy=at+fold*(p.xy-at);
   n.xy=fold*n.xy;
 }
 // Keep all the small features relative to the eye until after the
 // station curve. At this latitude, adding the pier origin first
 // would move every second rivet by close to two millimetres.
 vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*p;
 float a=rel.x/R,hs=sin(.5*a),r=R-rel.y-eye.y;
 vPos=vec3(r*sin(a),rel.y+2.*r*hs*hs,rel.z);
 if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
 roundDir=mat3(modelMatrix)*n;
 grainAxis=mat3(modelMatrix)*base;
 ply=position;dye=vec4(tint.rgb,float(byteId));
 clearSide=reach;
 art=uv;
}`
// Reflect a moving strip of open water below the horizon. Around the
// equator the far bank rises through the chrome instead of a black
// studio backdrop. A smaller lobe carries the film over the timber.
export const castLight = `
precision highp sampler2DArray;
uniform sampler2DArray marineScan;
uniform sampler2D marineType;
uniform vec4 marineMotion;
varying vec3 ply,roundDir,grainAxis;
varying vec4 dye;
varying vec2 clearSide,art;
float keep(float t){return clamp(t,0.,1.);}
${contactLight}
float grayMetal(vec3 c){return dot(c,vec3(.23,.694,.076));}
vec3 portGlass(vec3 ray,vec3 at,float blur){
 float p=smoothstep(-.079-blur*.566,.083+blur*.719,ray.y);
 float fleck=noise(ray.xz*6.+at.xz*.023+clock*.026);
 vec3 sea=mix(vec3(.038,.141,.153),vec3(.371,.563,.621),
   .45+.23*sin(ray.y*134.73+at.x*2.7+clock*2.322+fleck*3.));
 vec3 air=mix(vec3(.853,.903,.927),vec3(.234,.442,.619),smoothstep(.131,.932,ray.y));
 air+=.26*(fleck-.4);
 float rim=noise(ray.xz*12.357);
 float rib=1.-smoothstep(.011,.037+.18*blur,abs(ray.y-.087-.084*rim));
 return mix(sea,air,p)*(.93-.61*rib*(1.-blur));
}
vec3 polishedLight(vec3 n,vec3 V,vec3 L,vec3 f,float rough){
 vec3 h=normalize(V+L+vec3(0.,.000001,0.));
 float nv=keep(dot(n,V)),nl=keep(dot(n,L)),nh=keep(dot(n,h)),vh=keep(dot(V,h));
 float a=rough*rough;
 float b=a*a,d=nh*nh*(b-1.)+1.;
 float D=b/(3.141593*d*d+.00001);
 float G=.5/(nl*(nv*(1.-a)+a)+nv*(nl*(1.-a)+a)+.0001);
 vec3 edge=f+(1.-f)*pow(1.-vh,5.);
 return min(vec3(6.),D*G*nl*edge);
}
vec3 tooth(vec3 n,vec2 q,vec2 uvDx,vec2 uvDy,vec3 dx,vec3 dy){
 vec3 a=cross(dy,n),b=cross(n,dx);
 vec3 u=a*uvDx.x+b*uvDy.x,v=a*uvDx.y+b*uvDy.y;
 float size=max(dot(u,u),dot(v,v));
 return normalize(n+(u*q.x+v*q.y)*inversesqrt(max(size,1.e-29)));
}
void main(){
 vec3 P=ply;
 int f=int(dye.a+.5),assembly=f/40,m=f-40*assembly;
 bool wharf=assembly==3;
 vec3 dx=dFdx(vPos),dy=dFdy(vPos);
 vec3 V=normalize(-vPos);
 vec3 n=normalize(dot(roundDir,roundDir)>.044?roundDir:cross(dx,dy)+vec3(0.,1.e-14,0.));
 bool outer=dot(V,n)>0.;
 if(!outer)n=-n;
 float ao=outer?clearSide.x:clearSide.y;
 float d=length(vPos);
 vec3 c=dye.rgb;
 vec3 ink=vec3(0.);
 bool foil=m==2||m==3||m==14||m==19;
 bool coat=m==0||m==1||m==15||m==17;
 bool wood=m==4||m==5||m==10||m==13||m==33;
 bool rope=m==8||m==12;
 float metallic=foil?.91:m==11?.57:.021;
 float rough=foil?(m==14?.382:.197):wood?(wharf?.631:.301):coat?.237:.661;
 float reach=keep((ao-.034)*1.084);
 vec3 p=P;
 if(m==5)p.xz=p.zx;
 if(m==13)p.xyz=P.zyx;
 float layer=wood?8.:foil?7.:coat?4.:6.;
 vec3 normColour=wood?vec3(.428,.402,.359):foil?vec3(.374,.221,.122):coat?vec3(.232,.284,.191):vec3(.481,.460,.421);
 vec2 scratch=p.xz+vec2(.108,1.417)*p.y;
 vec2 plane=wood?(m==13?p.yx:p.xz+vec2(.17,.67)*p.y):p.xy+vec2(.613,-.778)*p.z;
 // Bookmatched teak and longitudinal grain on the two rub rails.
 vec2 uv=plane*(wood?(m==13?vec2(1.637,.732):wharf?vec2(1.332,.427):vec2(1.83,.595)):
               (m==6?vec2(7.28):foil?vec2(.823,1.911):vec2(.709)));
 if(m==33){
    // A continuous ribbon follows the three laminated hoops in the
    // rim of the wheel. Two complete repeats close under the boss.
    float a=atan(P.y,P.x);
    float bend=length(P.xy)-.202;
    uv=vec2(6.42*bend+1.086*P.z+.045*sin(4.*a),a/3.14159265);
    c*=.891+.124*cos(bend*786.+19.1*P.z);
 }
 vec2 ux=dFdx(uv),uy=dFdy(uv);
 vec4 printDye=textureGrad(marineScan,vec3(uv,layer),ux,uy);
 vec3 micro=textureGrad(marineScan,vec3(uv,layer+12.),ux,uy).rgb;
 float pale=grayMetal(printDye.rgb/normColour);
 float wet=smoothstep(.14,.71,storm)*(.39+.61*keep(n.y));
 float w=wharf?1.-smoothstep(27.,121.,d):1.-smoothstep(21.,57.,d);
 float bright=m==7?1.:0.;
 vec2 fade=scratch*vec2(.538,.876);
 float salt=texture(marineScan,vec3(fade,3.)).r;
 float wear=smoothstep(.486,.842,salt);
 if(m>=20&&m<30){
   float code=float(m-20);
   vec2 sheet=vec2(mod(code,3.),2.-floor(code/3.));
   vec4 type=texture(marineType,(sheet+.009+.982*art)/3.);
   if(type.a<.36)discard;
   c=type.rgb*(m==24?vec3(1.,.82,.558):vec3(1.));
   rough=m<=22?.19:.549;
   if(m<=22){
      vec2 r=art-.5;
      float ring=smoothstep(.262,.5,length(r));
      c*=1.-.241*ring;
      vec3 dial=c*vec3(.576,.549,.502)+vec3(.028,.034,.042);
      ink=dial*(.12*day+.779*marineMotion.z*(1.-.291*day));
      ink+=vec3(.084,.143,.146)*day*smoothstep(.261,.581,r.y);
   }
   metallic=m==24?.482:.029;
 }else{
   float contrast=wood?(wharf?.872:.568):rope?.189:foil?.117:coat?.128:.216;
   c*=mix(1.,clamp(pale,.284,1.817),contrast);
   rough=clamp(rough*(.677+.584*printDye.a+.218*(.5-micro.z)),.118,.958);
   float strength=wood?(wharf?.673:.351):foil?.106:coat?.143:.42;
   n=tooth(n,(micro.xy-.501)*w*strength,ux,uy,dx,dy);
   if(wood){
     c*=1.046-.116*wear;
     // Narrow caulk between the curved foredeck staves, following
     // the rail towards the stem. Other panels have physical seams.
     if(m==4&&!wharf&&P.z<-.752&&P.y>.906&&n.y>.533){
       float a=abs(P.x)/(1.+.103*P.z);
       float s=a*12.321;
       float g=min(.493,max(.008,fwidth(s)));
       float seam=1.-smoothstep(.024-g,.024+g,abs(fract(s+.5)-.5));
       c*=1.-.672*seam*(1.-2.*g);
     }
     if(wharf&&P.y>1.023&&P.y<1.047&&n.y>.58){
       float run=m==5?abs(P.x):abs(P.z+34.);
       float t=m==5?P.z+.5:-abs(P.x);
       float nail=m==5?2.021:1.189;
       // Flush iron heads with a ring of iron tannate in wet oak.
       float course=m==5?(P.z+58.)*(263./58.5):(abs(P.x)-2.691)*(103./23.309);
       float x=(fract(course)-.5)*.222;
       float grain=abs(x)-.058;
       float dist=length(vec2(run-nail,grain));
       float a=max(.001,min(.052,fwidth(dist)));
       float ring=(1.-smoothstep(.008-a,.008+a,dist))*w*(1.-smoothstep(.007,.022,a));
       c*=1.-.432*w*exp(-66.*dist)*(.741+.417*wear);
       c=mix(c,vec3(.229,.229,.204),ring);
       rough=mix(rough,.39,ring);
       metallic+=.32*ring;
       float walk=1.-smoothstep(.17,1.41,run);
       c*=.962+.119*walk+.184*(salt-.5);
       c=mix(c,vec3(.658,.619,.543),.251*wear*.667);
     }
   }
   if(m==6||rope||m==34||m==35||m==36){
     vec2 twill=plane*vec2(229.,361.);
     float fuzz=(1.-smoothstep(.24,.629,max(fwidth(twill.x),fwidth(twill.y))));
     c*=1.+fuzz*.073*cos(twill.x*6.283)*cos(twill.y*6.283);
   }
   if(m==34||m==35||m==36){
     float rib=1.-smoothstep(.73,1.103,abs(n.y));
     float weave=.5+.5*sin(1541.*P.y+P.x*50.);
     float z=max(abs(dFdx(P.y)),abs(dFdy(P.y)));
     c*=1.+.111*weave*rib*(1.-smoothstep(.00043,.002,z));
     rough=m==36?.32:.761;
     if(m==36)ink=c*.141*(.496+day);
   }
   if(m>=30&&m<=32)ink=vec3(1.,.156,.037)*(.274+.484*marineMotion.z);
   if(!wharf&&m==0){
      float spray=1.-smoothstep(0.,.223,abs(P.y-.179));
      c+=vec3(.066,.071,.068)*wear*spray;
   }
   if(m==11||m==14||m==17){
      float rust=smoothstep(.344,.801,wear)*(.193+.644*(1.-reach));
      c=mix(c,vec3(.469,.257,.156),rust);
      rough+=rust*.228;
   }
 }
 float nv=keep(dot(n,V)),nl=keep(dot(n,sun));
 c*=1.-wet*(wood?.212:.063);
 rough=max(.126,rough*(1.-wet*.466));
 vec3 tint=metallic>0.1?c:vec3(1.);
 vec3 spec=mix(vec3(.032),c*c,metallic);
 vec3 reflection=reflect(-V,n);
 float fres=pow(1.-nv,4.);
 vec3 ambient=portGlass(reflection,P,rough);
 float light=day*(1.-smoothstep(.116,.777,storm))*direct(vPos);
 vec3 metal=mix(c,.671*c,.816*metallic);
 float under=exp(-4.5*abs(P.y-.032));
 float ripple=.5+.5*sin(P.z*5.372+2.832*clock+P.x*3.3+salt*8.7);
 vec3 lake=vec3(.133,.287,.286)*under*(.7+.3*ripple);
 vec3 haze=mix(vec3(.343,.393,.383),vec3(.661,.731,.796),n.y*.5+.5)+lake;
 float spread=.23+.77*pow(reach,1.23);
 float openSun=.474+.526*reach;
 vec3 gilt=vec3(1.17,1.068,.963)*light;
 float room=1.,visible=1.;
 if(!wharf)armContact(vPos,room,visible);
 gilt*=visible;
 vec3 shade=metal*(spread*haze+gilt*.711*openSun*nl);
 vec3 mirror=ambient*tint;
 float film=mix(.176,.092,rough)*(.561+.439*float(wood||coat))+.19*wet;
 if(m==33)film+=.104;
 float edge=mix(film+.386*fres,.778+.196*fres,metallic)*(1.-.553*rough);
 shade=mix(shade,mirror*mix(.331,1.,reach),keep(edge));
 vec3 highlight=polishedLight(n,V,sun,spec,rough)*.572*openSun;
 shade=lit(shade)*room+gilt*highlight+ink;
 if(wharf){
    float along=clamp(-P.z,2.,47.);
    float post=2.+floor((along-2.)/15.+.5)*15.;
    if(post==32.)post=along<32.?17.:47.;
    vec3 arm=vec3(2.46,4.302,-post)-P;
    vec3 basis=vec3(-grainAxis.z,0.,grainAxis.x);
    float fall=1./(.683+dot(arm,arm));
    vec3 L=normalize(grainAxis*arm.x+vec3(0.,arm.y,0.)+basis*arm.z);
    shade+=vec3(1.,.684,.338)*(.179+1.879*(1.-day))*fall*
       (c*(.217+1.586*keep(dot(n,L)))+.72*polishedLight(n,V,L,spec,rough))*spread;
 }
 if(bright>.5)shade+=c*c*mix(1.484,.624,day);
 finish(atmos(shade,vPos),1.);
}`
