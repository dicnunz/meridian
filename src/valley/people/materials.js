// The garment is a continuous sweep over a two-link chain. Integrating
// the tangent between links keeps the mid-section full during a crouch.
// A small convex addition at the bony side keeps the cap over the knee.
export const fieldSweep=`
uniform mat4 joints[15];
// The same inner surface belongs to the hand in front of the eye,
// to its sun shadow and to the image seen below the wet floor.
vec3 crankGrip(float piece,float load,vec3 p){
  if(piece!=27.||load<1.5)return p;
  vec2 offset=p.xz-vec2(.023,.005);
  float d=length(offset),depth=smoothstep(.031,.057,-p.y);
  float clear=mix(.029,.0187,clamp(load-2.,.0,1.));
  // Positive slope on the compressed surface prevents a fold through
  // the inside edge of a finger as pressure comes on.
  float room=max(.0,clear-.00127-.91*d);
  p.xz+=offset*(depth*room/max(.0001,d));
  return p;
}
vec3 jointSweep(int bone,vec3 p,inout vec3 n){
  mat4 a=joints[bone];
  bool leg=bone==3||bone==6;
  bool arm=bone==9||bone==12;
  if(!arm&&!leg)return (a*vec4(p,1.)).xyz;
  float l=leg?.437:.303;
  float span=leg?.101:.079;
  vec3 v=p+vec3(.0,l,.0);
  mat4 b=joints[bone+1];
  if(v.y<=-span){
    n=mat3(b)*normal;
    return (b*vec4(v,1.)).xyz;
  }
  if(v.y>=span)return (a*vec4(p,1.)).xyz;
  float w=.5-.5*v.y/span;
  float u=1.-w;
  vec3 y=normalize(mix(a[1].xyz,b[1].xyz,w));
  vec3 z=normalize(cross(mix(a[0].xyz,b[0].xyz,w),y));
  vec3 x=cross(y,z);
  vec3 center=b[3].xyz+span*(a[1].xyz*u*u-b[1].xyz*w*w);
  float flex=1.-clamp(dot(a[1].xyz,b[1].xyz),-1.,1.);
  float tendons=sin(w*3.14159265);
  float bend=flex*tendons*tendons;
  float show=leg?1.:-1.;
  // Outer shell stretches over the patella. Gather material on the
  // inside without thinning the profile on the sides of the joint.
  float side=smoothstep(-.061,.053,v.z*show);
  v.z+=show*bend*mix(.0046,.0182,side);
  v.x*=1.+.026*bend;
  n=mat3(x,y,z)*normal;
  return center+x*v.x+z*v.z;
}
`
export const fittingVertex=`
${fieldSweep}
uniform vec4 fieldGear;
attribute vec4 shadeCode,stitch;
attribute float piece;
varying vec4 cut;
varying vec3 clothNormal;
varying vec3 bodyPoint;
varying vec4 pigment;
flat varying float clothPart;
void main(){
  bool holding=fieldGear.y>.5;
  if(mirroring||(piece==11.&&holding)||(piece>15.&&!holding)||(piece>31.&&fieldGear.y>1.5)){
    gl_Position=vec4(.0,.0,2.,1.);depth=1.;return;
  }
  int bone=int(mod(piece,16.)+.01);
  clothPart=float(bone);
  mat3 pose=mat3(joints[bone]);
  vec3 n=pose*normal;
  vec3 q=jointSweep(bone,crankGrip(piece,fieldGear.y,position),n);
  if((piece==11.||piece==14.)&&position.y<-.099){
     // Curl the fingers of the free hand as effort builds, leaving
     // the thumb, wrist and saddle of the glove fixed.
     float s=piece==11.?-1.:1.;
     float d=max(.0,-position.y-.099);
     float tip=smoothstep(.0,.059,d);
     float grip=fieldGear.w*(1.-smoothstep(.044,.064,position.z));
     float phi=s*grip*(.119+.568*tip)*smoothstep(.0,.018,d);
     mat2 curl=mat2(cos(phi),-sin(phi),sin(phi),cos(phi));
     vec2 local=vec2(position.x-.006*s,-d);
     q+=pose*vec3(curl*local-local,.0);
     n=pose*vec3(curl*normal.xy,normal.z);
  }
  bodyPoint=q;
  cut=stitch;
  pigment=vec4(shadeCode.rgb,floor(shadeCode.w*255.+.5));
  // Only the root position bends around the axis. Everything on the
  // body moves in a tangent frame without mm rounding against chart Z.
  vec3 delta=mat3(modelMatrix)*q;
  vec3 norm=mat3(modelMatrix)*n;
  float angle=(modelMatrix[3].x-eye.x)/R;
  mat2 tangent=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vPos=bend(modelMatrix[3].xyz)+vec3(tangent*delta.xy,delta.z);
  clothNormal=vec3(tangent*norm.xy,norm.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=gl_Position.w+1.;
  placeDepth();
}
`

export const fittingFragment=`
uniform vec4 fieldGear;
uniform float civicHour;
uniform highp sampler2DShadow sleeveSun;
uniform mat4 sleeveFrame;
float millExposure(vec3 local,vec3 normal,float ndl){
   vec3 s=(sleeveFrame*vec4(local+normal*(.008+.009*(1.-ndl)),1.)).xyz;
   if(any(greaterThan(abs(s-.5),vec3(.499))))return 1.;
   s.z-=.000025;
   vec3 axis=vec3(.000319,.000104,.0);
   float a=texture(sleeveSun,s)*.352;
   a+=.162*(texture(sleeveSun,s+axis)+texture(sleeveSun,s-axis));
   axis=vec3(-axis.y,axis.x,0.);
   return a+.162*(texture(sleeveSun,s+axis)+texture(sleeveSun,s-axis));
}
varying vec4 cut;
varying vec3 clothNormal;
varying vec3 bodyPoint;
varying vec4 pigment;
flat varying float clothPart;
const float fullTurn=6.2831853;
float seamLine(float d,float w,float f){
   return 1.-smoothstep(max(.0,w-.35*f),w+.69*f,abs(d));
}
float needle(float x,float d,float f){
   float n=abs(fract(x*.213+.153)-.5);
   float top=1.-smoothstep(.233,.394+.13*f,n);
   return seamLine(d,.458,f)*mix(top,.589,smoothstep(.94,2.35,f));
}
float pointer(vec2 q,float angle,float run,float width,float f){
   vec2 a=vec2(sin(angle),cos(angle));
   vec2 h=q-a*clamp(dot(q,a),-1.967,run);
   return seamLine(length(h),width,f);
}
vec3 dialFace(vec2 p,float f){
   float t=civicHour*fullTurn;
   float phi=atan(p.x,p.y);
   float rad=length(p);
   float tick=seamLine(fract(phi*60./fullTurn+.5)-.5,.044,f*.617);
   float hour=seamLine(fract(phi*12./fullTurn+.5)-.5,.051,f*.16);
   float top=smoothstep(11.5,12.3,p.y)*(1.-smoothstep(.4,2.1,abs(p.x)));
   vec3 luminous=vec3(.934,.936,.816);
   vec3 under=vec3(.086,.105,.112)+.032*sin(phi*19.)*smoothstep(1.,12.,rad);
   under=mix(under,luminous,max(top,max(.759*tick*smoothstep(13.4,14.3,rad),hour*smoothstep(11.1,11.8,rad))));
   float hands=max(pointer(p,t/12.,8.432,.93,f),pointer(p,t,12.36,.693,f));
   under=mix(under,vec3(.876,.889,.792),hands);
   under=mix(under,vec3(.994,.346,.138),pointer(p,t*60.,13.791,.412,f));
   under=mix(under,vec3(.743,.695,.51),1.-smoothstep(.61,1.34,rad));
   return under;
}
void main(){
   vec2 uv=1000.*cut.xy;
   vec3 view=normalize(-vPos);
   vec3 n=normalize(clothNormal);
   if(dot(n,view)<.0)n=-n;
   float id=floor(pigment.a+.5);
   vec3 c=pigment.rgb;
   float ao=clamp(cut.z,.119,1.21);
   float salt=fieldGear.x;
   float part=clothPart;
   vec2 dx=dFdx(uv),dy=dFdy(uv);
   float foot=clamp(max(length(dx),length(dy)),.061,9.);
   float stride=1.-smoothstep(.34,1.87,foot);
   float medium=1.-smoothstep(1.87,4.9,foot);
   float detail=1.-smoothstep(.11,.76,foot);
   vec2 roll=uv+.557*vec2(sin(.143*uv.x+.019*uv.y),cos(.17*uv.y+.071*uv.x));
   float dye=noise(.0421*roll+vec2(part,11.2))-.5;
   float saltMask=noise(.124*uv+vec2(11.8,part))-.5;
   float pore=noise(.51*roll)-.5;
   float grain=noise(1.73*roll)-.5;
   vec3 left=cross(dFdy(vPos),n),down=cross(n,dFdx(vPos));
   vec3 du=left*dx.x+down*dy.x,dv=left*dx.y+down*dy.y;
   float basis=inversesqrt(max(max(dot(du,du),dot(dv,dv)),1.e-20));
   du*=basis;dv*=basis;
   float edge=.0;
   float shine=.038,focus=16.,fuzz=.03,reflection=.0;
   bool woven=id<2.5||id==8.||id==14.||id==16.||id==17.||id==18.;
   bool metal=id==5.||id==6.||id==19.||id==20.;
   bool leather=id==3.||id==13.||id==15.;
   vec3 specTint=vec3(.99,.917,.787);
   vec2 tooth=vec2(.0);
   if(woven){
      // Offset the over-two under-one rhythm on adjacent warp threads.
      // Dampen the stitches before they fall below the pixel footprint.
      float scale=id==2.?1.93:id==8.?1.29:id==17.?.738:.847;
      vec2 tex=uv/scale;
      float bias=cos(2.0943951*(tex.x+tex.y));
      float warp=sin(fullTurn*tex.x);
      float fill=sin(fullTurn*tex.y);
      float weft=mix(fill,warp,.5+.41*bias)*detail;
      float broad=id==2.?.218:id==8.?.167:.059;
      float ridge=sin(3.67*tex.x+.13*sin(.14*uv.y));
      float stretch=id==2.?stride:detail;
      float wear=id==17.?.064:.048;
      float scrim=1.+(.119*dye+.118*saltMask)*(.63+.37*medium)
         +.161*pore*medium+.289*grain*stride+.176*weft+.119*bias*stride+broad*ridge*stretch;
      c*=scrim;
      c+=wear*max(.0,dye+saltMask*.792);
      shine=.031;focus=12.;fuzz=id==18.?.177:.095;
      if(id==0.||id==1.||id==17.||id==8.||id==16.){
        float a=cut.w;
        float close=1.-smoothstep(.0,1.79+foot,a);
        float seam=max(needle(uv.y,a-3.71,foot),.707*needle(uv.y+.561,a-7.72,foot));
        float burnish=seamLine(a-2.021,.747,foot);
        c*=1.-.308*close+.21*burnish;
        c+=vec3(.273,.224,.148)*seam;
        edge+=.034*seam-.017*close;
      }
      if(part==3.||part==6.){
        float brush=smoothstep(.111,.457,uv.y*.001-.231);
        c+=brush*max(.0,.084*dye+.032*saltMask+.024)*vec3(.692,.577,.492);
      }
      tooth=.131*vec2(weft,detail*fill)+.17*grain*stride+.092*pore*medium;
      tooth.x+=ridge*broad*stretch+edge;
   }else if(leather){
      // A stretched hide has clustered short pores and much longer
      // pressure marks. The toepiece darkens and picks up road dust.
      float draw=uv.y+4.142*dye+saltMask*1.284+.63*cos(uv.x*.331+uv.y*.23);
      float lap=sin(draw*.876+.127*uv.x);
      float fine=sin(draw*1.372-.243*uv.x+1.87*pore)*stride;
      float ridge=smoothstep(.791,1.114,.66*lap+.38*fine);
      c*=1.+.213*dye+.158*saltMask+.176*pore*medium+.231*grain*stride-.126*ridge;
      tooth=vec2(.177*grain*stride+.092*pore,.032*lap*medium+.064*fine);
      tooth.y+=.097*grain*stride+.102*noise(1.319*uv.yx)-.051;
      float wrinkles=sin(uv.y*.341+2.861*dye+.14*uv.x);
      tooth.y+=.044*max(.0,wrinkles)*sin(uv.y*.91);
      c+=vec3(.064,.05,.036)*max(.0,wrinkles-.651);
      if(id==3.||id==15.){
        float seam=needle(uv.y,cut.w-2.78,foot);
        c+=vec3(.292,.242,.198)*seam;
      }
      if(id==13.)c+=vec3(.119,.095,.068)*smoothstep(119.,196.,cut.w)*(.72+.92*saltMask);
      shine=id==15.?.192:.111;focus=id==15.?33.:24.;fuzz=.026;reflection=.072;
   }else if(metal){
      vec2 k=vec2(uv.x-.061*uv.y,uv.y);
      float rub=hash(floor(k*vec2(.136,2.3)))-.5;
      c*=.853+.13*pore+.042*dye+.191*stride*rub;
      if(id==20.){
         float link=fract(.229*uv.y+.371*sign(uv.x));
         c*=.661+.417*smoothstep(.0,.28,link);
         rub+=1.117*medium*cos(6.283*link);
      }
      specTint=mix(vec3(.91,.926,.934),c*1.37,.638);
      shine=id==19.?.433:.842;focus=id==19.?142.:91.;fuzz=.003;
      reflection=id==19.?.23:.476;
      tooth=vec2(.057*rub,.051*pore)*stride;
   }else if(id==10.){
      c=dialFace(uv,foot);
      shine=.933;focus=296.;reflection=.151;fuzz=.0;
   }else if(id==7.){
      float twist=sin(uv.x*2.8-uv.y*2.39+.55*pore);
      c*=.911+.173*twist*stride+.164*grain*stride;
      tooth=vec2(.139,-.131)*twist*stride;
      shine=.066;
   }else{
      c*=1.+.127*dye+.132*grain*stride+.12*pore*medium;
      shine=.066;reflection=.068;focus=42.;fuzz=.009;
      tooth=vec2(pore,grain)*.123;
   }
   salt*=smoothstep(.088,.75,.482+saltMask+1.173*salt);
   c*=1.-salt*(woven?.229:leather?.183:.069);
   reflection+=salt*(woven?.018:.097);
   n=normalize(n+tooth.x*du+tooth.y*dv);
   float ndl=max(.0,dot(n,sun));
   float nv=clamp(dot(n,view),.0,1.);
   float grazing=pow(1.-nv,3.);
   vec3 halfRay=normalize(sun+view);
   float aperture=dot(n,halfRay);
   float spark=pow(max(.0,aperture),focus)*shine;
   spark+=salt*.241*pow(max(.0,aperture),116.);
   vec3 ray=reflect(-view,n);
   float reflectedLight=smoothstep(-.116,.312,ray.y);
   float window=pow(max(.0,dot(ray,vec3(-.724,.661,.191))),14.);
   float key=direct(vPos+n*.0093);
   float sunlit=clamp(1.-(1.-key)/max(.12,.494*(1.-.76*storm)*(.6+.4*day)),.0,1.);
   vec3 at=(eye-vec3(39.,2.96,-25831.))+vPos;
   float shed=1.-smoothstep(26.,31.,max(max(abs(at.z),abs(at.x+3.)*1.42),abs(at.y-6.)*1.93));
   if(shed>.0&&day>.0001){
      sunlit=mix(sunlit,millExposure(at,n,ndl),shed);
   }
   float sky=.661+.308*n.y;
   float gap=.85+.15*clamp(1.84*abs(bodyPoint.x)+.75*bodyPoint.z,.0,1.);
   float room=fieldGear.z;
   vec3 fill=vec3(.724,.814,.913)*sky*gap*(.854-.151*room);
   float through=shed*smoothstep(-.6,.8,room)*day;
   vec3 side=normalize(vec3(at.x< -10.7?-1.:1.,.616,-.021));
   float facing=dot(side,n);
   fill+=through*vec3(.297,.342,.388)*max(.0,facing+.193);
   float cutLight=max(.0,dot(ray,side))*(.428+.572*max(.0,ray.y));
   vec3 bounce=vec3(.133,.103,.079)*(1.-.389*n.y);
   vec3 light=mix(vec3(1.024,.946,.829),vec3(1.226,.889,.613),gold);
   float keyPower=day*(1.-.807*storm)*sunlit;
   vec3 face=c*(fill+bounce+light*(.783*ndl+.066)*keyPower);
   vec3 rim=(vec3(.403,.413,.447)+c*.578)*grazing*fuzz*(.676+ndl*sunlit);
   vec3 reflected=mix(vec3(.094,.072,.052),vec3(.561,.633,.719),reflectedLight)+
      window*vec3(.961,.81,.682);
   reflected+=through*vec3(.937,.944,1.)*pow(cutLight,3.)*2.27;
   vec3 wet=(.194+.811*grazing)*reflected*reflection;
   vec3 glint=light*specTint*spark*keyPower;
   vec3 rgb=lit(ao*(face+rim+wet+glint));
   rgb*=1.-.079*room*(1.-sunlit);
   rgb+=streetFace(c,n,.176)*(1.-room)*ao;
   rgb+=room*vec3(.019,.013,.008)*ao;
   // The diffuse light coming back from a nearby floor and the
   // frosted seal around the lens follow the very same moving hand.
   if(torch.w>.0){
      vec3 r=torch.xyz-vPos;
      float spread=dot(r,r);
      vec3 to=r*inversesqrt(max(spread,.000001));
      float scatter=.209+.813*max(.0,dot(n,to));
      float bounce=1./(1.+9.49*spread);
      float edgeLight=(.014+.152*grazing)*smoothstep(-.67,.59,dot(n,to));
      vec3 rimLight=vec3(.631,.816,1.131)*torch.w*ao*bounce;
      float ground=.157*max(.0,-torchRay.y);
      rgb+=rimLight*(edgeLight*1.381+c*.637*scatter)+
         (ground*torch.w)*vec3(.761,.849,1.)*(.017+c)*ao*(.831-.357*n.y);
   }
   if(id==11.)rgb+=vec3(.673,.849,1.)*torch.w;
   if(id==10.)rgb+=c*(1.-day)*.23;
   finish(max(vec3(.0),rgb),1.);
}
`
