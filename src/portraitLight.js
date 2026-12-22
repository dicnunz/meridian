import { neckLight } from './valley/people/throat.js'
import { skinLight } from './valley/people/skin.js'
// Work in the undeformed head's metre coordinates so details such as
// freckles, the lip furrows and the hair grain follow facial animation.
// Derivative fades retire detail before it moves by a pixel at a time.
export const portraitLight = `
#ifndef STREET_CAST
float portraitPatch(vec2 q,vec2 centre,vec2 scale){
  vec2 p=(q-centre)/scale;
  return exp(-dot(p,p));
}
float fleck(vec2 s,float seed,float pixel){
  vec2 at=floor(s);
  float p=hash(at+vec2(seed,9.54));
  vec2 f=fract(s)-.24-.52*vec2(hash(at+seed),hash(at+seed+.34));
  float r=.065+.143*hash(at+11.76);
  return smoothstep(.64,.945,p)*(1.-smoothstep(r*.58,r+pixel,length(f)));
}
vec3 portraitBounce(vec3 col,vec3 n,vec3 cam,vec3 pt,float id,vec2 tex,vec4 identity,float dist){
  float near=1.-smoothstep(3.6,7.4,dist);
  if(near<.001||id<8.||id>13.)return col;
  vec2 q=vec2(abs(pt.x),pt.y);
  vec2 plane=pt.xy+pt.z*vec2(.357,.116);
  float pixel=clamp(.708*length(fwidth(plane)),.000013,.0071);
  float focus=near*(1.-smoothstep(.00054,.00277,pixel));
  vec3 result=col;
  float side=clamp(dot(cam,n),.0,1.);
  float edge=1.-side;
  float lum=dot(col,vec3(.272,.55,.178));
  float fill=smoothstep(.017,.263,lum+.137*day);
  vec3 key=normalize(vec3(-.41,.738,.16)+cam*.653+sun*.503);
  float sheen=max(.0,dot(n,normalize(key+cam)));
  if(id==8.){
    // The clear film sees a wide, cool sky and the much sharper key.
    // The small secondary patch tracks gaze in the local cornea. The
    // primary reflection moves independently when the viewer turns.
    vec2 h=pt.xy-vec2(sign(pt.x)*.0315,.1235);
    vec2 line=optical(h,tex);
    vec2 axis=eyeAxis(sign(pt.x));
    vec2 centre=h-.0147*axis;
    float wetted=smoothstep(-.00031,.0012,min(line.x,line.y));
    float iris=1.-smoothstep(.00543,.0061+pixel,length(centre));
    vec3 reflected=reflect(-cam,n);
    float roof=smoothstep(.031,.46,reflected.y);
    float post=.621+.379*smoothstep(.026,.103,abs(fract(reflected.x*4.73)-.5));
    float top=1.-smoothstep(.053,.168,abs(reflected.y-.292));
    float glare=pow(max(.0,dot(reflected,sun)),138.)*day*(1.-.88*storm);
    float keyPoint=pow(max(.0,dot(reflected,key)),227.);
    float cap=1.-smoothstep(.413,.872,expression.x);
    float irisLight=portraitPatch(centre,vec2(.00033,-.00283),vec2(.00361,.00231));
    vec3 indirect=vec3(.086,.062,.027)*iris*irisLight;
    vec2 focusSpot=h-.0051*axis;
    float horizontal=portraitPatch(focusSpot,vec2(-.00194,.0017),vec2(.00245,.00097));
    float spark=portraitPatch(focusSpot,vec2(-.00191,.00182),vec2(.00041+pixel*.37,.00048+pixel*.159));
    float water=portraitPatch(focusSpot,vec2(.00239,.00105),vec2(.00029+pixel*.4,.00038+pixel*.21));
    float crescent=(1.-smoothstep(.000065,.000327+.311*pixel,abs(line.x-.000078)))*smoothstep(.0008,.004,line.y);
    float sideLight=smoothstep(.14,.62,reflected.x*.613+reflected.z*.316+.264);
    vec3 film=vec3(.146,.206,.268)*(.723*horizontal+post*(roof*.361+top*.438));
    film+=vec3(1.,.974,.898)*(.45*spark+.84*glare+.37*keyPoint+.265*water);
    film+=vec3(.234,.263,.292)*(.22+sideLight)*crescent*(1.-smoothstep(.00015,.0014,pixel));
    film*=.382+.618*wetted;
    result+=(indirect+film)*cap*fill*(.317+.683*focus);
  }else if(id==9.&&tex.x>.0001){
    ${skinLight}
  }else if(id==12.){
    float angle=mix(.458,1.93,smoothstep(.017,.061,q.x));
    float fibre=noise(vec2(q.x-pt.y*angle,pt.y*.27)*1340.+identity.x);
    float tufts=.5+.5*sin(q.x*783.-pt.y*angle*59.);
    result=mix(col,col*(1.084+.53*fibre+.227*tufts)+vec3(.049,.028,.023)*fill,.73*focus*(1.-.761*smoothstep(.153,.362,lum)));
  }else if(id==11.){
    // Broad anisotropic reflection on the combed locks.
    float slope=dot(n,cam);
    float glimmer=pow(max(.0,1.-abs(slope-.641)),5.);
    float band=glimmer*max(.0,n.y+.231);
    float filament=texture2D(locks,tex).r;
    float curls=atan(pt.x,pt.z);
    float grain=noise(vec2(172.*curls+pt.y*66.,pt.y*59.));
    float body=noise(vec2(65.*curls,pt.y*91.));
    result*=1.+.22*(.63*grain+.37*body-.5)*focus;
    result+=fill*(.23+.864*filament+.341*grain)*vec3(.115,.091,.073)*band;
    result+=vec3(.024,.026,.031)*fill*edge*edge;
  }
  ${neckLight}
  return mix(col,result,near);
}
#endif
`
export const portraitPass = `
#ifndef STREET_CAST
colour=portraitBounce(colour,n,view,restPoint,id,portraitUV,variation,d);
#endif
`
