const stripAttributes = `
attribute vec4 startPoint, endPoint, leftEdge, rightEdge;
`
export const trackVertex =
  stripAttributes +
  `
attribute vec4 steering;
varying vec4 trace;
varying vec2 treadPosition;
void main(){
  float f=uv.y;
  vec4 q=mix(startPoint,endPoint,f);
  vec4 width=mix(leftEdge,rightEdge,f);
  float fade=(clock-q.w)/steering.w;
  vec3 pos=q.xyz+width.xyz*uv.x;
  float farZ=abs(startPoint.z-eye.z);
  float ink=width.w*(1.-smoothstep(.537,1.,fade));
  if(clock<startPoint.w-.001||clock>endPoint.w+steering.w||farZ>132.){gl_Position=vec4(0.,0.,3.,1.);return;}
  pos.y+=.013;
  trace=vec4(uv.x,mix(steering.x,steering.y,f),steering.z,ink);
  treadPosition=pos.xz;
  project(pos);
}
`
export const trackColour = `
varying vec4 trace;
varying vec2 treadPosition;
void main(){
 float d=length(vPos);
 float reach=1.-smoothstep(37.,98.,d);
 if(reach<.001)discard;
 float wet=step(.5,trace.z)-step(1.5,trace.z);
 float soil=step(1.5,trace.z)-step(2.5,trace.z);
 float powder=step(2.5,trace.z);
 float aa=clamp(fwidth(trace.x)*.367,.003,.521);
 float along=fwidth(trace.y);
 float fine=1.-smoothstep(.018,.072,along);
 float grain=noise(treadPosition*54.);
 float irregular=noise(treadPosition*18.3);
 float cut=abs(trace.x)+(.132+.16*soil)*(irregular-.5)+.089*(grain-.5);
 float edge=1.-smoothstep(.718-.217*wet-aa*.53,1.16+aa,cut);
 float ridge=abs(abs(cut-.469)-.206);
 float groove=1.-smoothstep(.011,.068+aa,ridge);
 float ribs=fract(trace.y*14.63-.37*cut);
 float lug=1.-smoothstep(.031,.091+aa,abs(ribs-.47));
 float scratches=.767+.389*grain+.248*(irregular-.5);
 float tread=1.-fine*(.492*groove+.246*lug*smoothstep(.146,.78,cut));
 float alpha=edge*reach*trace.w*scratches*tread;
 float rim=smoothstep(.814,1.04,cut)*(1.-smoothstep(1.043,1.214,cut));
 vec3 tyre=vec3(.048,.043,.041);
 vec3 colour=mix(tyre,vec3(.116,.136,.149),wet);
 colour=mix(colour,vec3(.142,.097,.061),soil);
 colour=mix(colour,vec3(.174,.193,.207),powder);
 colour*=.223+.777*day;
 colour+=vec3(.514,.522,.528)*rim*(.391*wet+.16*soil+.54*powder)*(.146+.874*day);
 if(alpha<.001)discard;
 finish(colour,min(.827,alpha));
}
`
export const throwVertex =
  stripAttributes +
  `
uniform mat4 lampFrame;
uniform vec4 lampShape;
uniform vec3 lampTail;
varying vec4 pellet;
varying vec4 bendUV;
varying vec3 glint;
void main(){
  float t=clock-startPoint.w;
  float kind=leftEdge.x,rand=leftEdge.w,r=rightEdge.w;
  float age=t/endPoint.w;
  float dx=startPoint.x-eye.x;
  dx-=round(dx/C)*C;
  if(age>=1.||t<0.||abs(dx)>118.||abs(startPoint.z-eye.z)>118.){
    gl_Position=vec4(0.,0.,2.,1.);return;
  }
  float size=leftEdge.y;
  float alpha=leftEdge.z;
  vec3 pos=startPoint.xyz;
  vec3 velocity=endPoint.xyz;
  vec2 grade=rightEdge.yz;
  float h=startPoint.y-rightEdge.x;
  float launch=velocity.y-dot(velocity.xz,grade);
  bool haze=kind<3.5;
  bool drop=kind>3.5&&kind<4.5;
  bool streak=kind>5.5&&kind<6.5;
  float angle=rand*6.283;
  if(haze){
    float drag=1.791+.617*r;
    float decay=exp(-t*drag);
    float life=(1.-decay)/drag;
    float wave=6.344*t+angle;
    float swirl=sin(wave)*.128;
    vec2 roll=vec2(cos(angle),sin(angle));
    vec2 path=velocity.xz*life+(swirl*roll+vec2(.343,-.117))*t;
    pos.xz+=path;
    pos.y+=dot(grade,path)+launch*life+.49*t*t*(.17+.33*rand)+.052*age*sin(5.6*wave+rand);
    size*=.814+age*(kind<.5?7.281:kind<1.5?7.519:kind<2.5?5.37:6.85);
    alpha*=smoothstep(0.,.079,age)*(1.-smoothstep(.218,1.,age));
    angle+=t*(r-.5)*2.08;
  }else{
    // Flight through first contact. Loss at each bounce is strongest
    // for small glass fragments. After the final hop they stay put.
    float vertical=sqrt(max(.0,launch*launch+19.62*h));
    float touch=(vertical+launch)*.1019368;
    float flight=min(t,touch);
    float height=h+(launch-4.905*flight)*flight;
    float rest=max(.0,t-touch);
    float bounce=vertical*(.248+.149*r);
    float returns=min(bounce*.203874,rest);
    height+=max(.0,returns*(bounce-4.905*returns));
    float stop=max(0.,rest-returns);
    float second=min(.067* bounce,stop);
    height+=max(.0,second*(.329*bounce-4.905*second));
    vec2 path=velocity.xz*(flight+.515*returns+.226*second);
    pos.xz+=path;
    pos.y=rightEdge.x+max(.017,height)+dot(grade,path);
    velocity.y-=9.81*flight;
    float live=1.-smoothstep(.011,.14,rest);
    if(drop)alpha*=live*(1.-smoothstep(.419,1.,age));
    else alpha*=1.-smoothstep(.726,1.,age);
    angle+=(flight+returns+second)*(11.+46.*r);
  }
  vec3 view=bend(pos);
  float distance=length(view);
  if(distance<.166||distance>93.||alpha<.00065){
    gl_Position=vec4(0.,0.,2.,1.);return;
  }
  vec3 forward=view/distance;
  vec3 right=normalize(vec3(forward.z,.0001,-forward.x));
  vec3 up=normalize(cross(forward,right));
  float turn=sin(angle),rot=cos(angle);
  vec3 side=right*rot+up*turn;
  vec3 lift=up*rot-right*turn;
  alpha*=smoothstep(.179,.591,distance)*(1.-smoothstep(33.,85.,distance));
  float radius=max(size,distance*.00089);
  float shined=0.;
  if(haze){
    // A trailing cloud rolls into the slipstream. Project its velocity
    // onto the image plane before stretching it and conserving its mass.
    vec3 path=velocity-forward*dot(velocity,forward);
    float shift=length(path);
    vec3 drift=path/max(.0001,shift);
    float pull=smoothstep(1.,12.,shift)*(.96+.32*r)*(1.-.481*age);
    vec3 volume=side*uv.x+lift*uv.y;
    pos+=(volume+drift*(dot(volume,drift)*pull))*radius;
    alpha/=1.+.869*pull;
  }else if(drop||streak){
    vec3 path=velocity-forward*dot(velocity,forward);
    vec3 dir=normalize(path+.0011*right);
    pos+=normalize(cross(dir,forward))*radius*uv.x+(dir*radius+path*(streak?.0083:.00093))*uv.y;
    shined=.167+.538*pow(max(.0,dot(sun,-forward)),5.)+.276*rand;
  }else{
    float lay=smoothstep(.57,.736,t);
    float tumble=max(.138,abs(sin(angle*1.791)));
    vec3 plate=mix(side*uv.x+lift*(tumble*uv.y),vec3(uv.x,.0,uv.y),lay);
    pos+=plate*radius;
    shined=pow(max(.0,cos(angle*2.11)),24.)*(.483+1.718*day);
  }

  float tail=.0;
  if(lampShape.z+lampShape.w>.001){
    vec3 coordinates=(lampFrame*vec4(view,1.)).xyz;
    vec3 contact=coordinates-lampTail*vec3(sign(coordinates.x),1.,1.);
    float brightness=coordinates.x<0.?lampShape.z:lampShape.w;
    tail=brightness/(.558+dot(contact*vec3(1.44,1.,.566),contact));
  }
  glint=vec3(shined,.0,tail);
  pellet=vec4(kind,age,alpha,rand);
  bendUV=vec4(uv,r,angle);
  project(pos);
}
`
export const throwColour = `
varying vec4 pellet;
varying vec4 bendUV;
varying vec3 glint;
void main(){
 vec2 s=bendUV.xy;
 float r=dot(s,s);
 float kind=pellet.x;
 float alpha=pellet.z;
 vec3 c;
 float sky=.176+.824*day;
 if(kind<3.5){
   if(r>1.)discard;
   float t=pellet.y;
   vec2 drift=s*2.27+vec2(3.04*t,pellet.w*18.29+1.36*t);
   float tuft=noise(drift+vec2(.621*t,-.373*t));
   float foam=noise(2.84*drift+.869*tuft);
   float aerosols=.143+.634*tuft+.361*foam;
   float cap=max(0.,1.-r);
   float body=kind<.5?1.103:kind<1.5?1.52:1.;
   alpha*=cap*cap*(.32+1.822*aerosols)*body;
   c=kind<.5?vec3(.731,.546,.376):kind<1.5?vec3(.739,.806,.848):kind<2.5?vec3(.681,.697,.698):vec3(.924,.963,.983);
   c*=sky*(.834+.351*aerosols);
 }else if(kind<4.5){
   if(r>1.)discard;
   float cap=1.-r;
   alpha*=cap*cap*(.46+.346*day+.169*bendUV.z);
   c=(vec3(.333,.407,.479)+glint.x)*sky;
 }else if(kind>5.5&&kind<6.5){
   if(r>1.)discard;
   c=mix(vec3(3.421,1.666,.698),vec3(1.282,.174,.031),pellet.y);
   alpha*=(1.-r);
 }else{
   float edge=max(max(s.x*.793+s.y*.62,-s.y*.782-.428*s.x),abs(s.x-1.146*s.y)*.729);
   if(edge>(kind<5.5?.811:.716))discard;
   c=kind<5.5?vec3(.296,.212,.129):kind<7.5?vec3(.453,.502,.513):vec3(.113,.111,.14);
   c*=sky*mix(.568,1.392,bendUV.z);
   c+=glint.x*(kind<5.5?.124:.813);
 }
 c+=vec3(1.,.049,.013)*glint.z*(kind<3.5?.718:kind<4.5?.464:.957);
 if(alpha<.0004)discard;
 finish(atmos(c,vPos),alpha);
}
`
