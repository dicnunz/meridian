import { fibreShader } from './valley/people/fibre.js'
import { neckLight } from './valley/people/throat.js'
import { skinLight } from './valley/people/skin.js'
// Work in the undeformed head's metre coordinates so details such as
// freckles, the lip furrows and the hair grain follow facial animation.
// Derivative fades retire detail before it moves by a pixel at a time.
export const portraitLight = `
#ifndef STREET_CAST
${fibreShader}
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
  if(near<.001||id<8.||id>14.)return col;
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
    float iris=1.-smoothstep(.00569,.00626+pixel,length(centre));
    vec3 reflected=reflect(-cam,n);
    float roof=smoothstep(.031,.46,reflected.y);
    float post=.621+.379*smoothstep(.026,.103,abs(fract(reflected.x*4.73)-.5));
    float top=1.-smoothstep(.053,.168,abs(reflected.y-.292));
    float glare=pow(max(.0,dot(reflected,sun)),138.)*day*(1.-.88*storm);
    float keyPoint=pow(max(.0,dot(reflected,key)),227.);
    float cap=1.-smoothstep(.413,.872,expression.x);
    float irisLight=portraitPatch(centre,vec2(.00033,-.00283),vec2(.00361,.00231));
    vec3 indirect=vec3(.084,.061,.031)*iris*irisLight;
    vec2 focusSpot=h-.0051*axis;
    float horizontal=portraitPatch(focusSpot,vec2(-.00194,.0017),vec2(.00245,.00097));
    // The small rectangular glint of a divided pane moves a little
    // with the eye. The reflected sky above it follows the head.
    vec2 lobe=focusSpot-vec2(-.00192,.001861);
    vec2 aperture=vec2(.00067,.00057);
    vec2 sd=abs(lobe)-aperture;
    float pane=1.-smoothstep(-.00012-pixel*.481,.00019+pixel*.58,max(sd.x,sd.y));
    float rail=smoothstep(.000041,.000137+pixel*.42,min(abs(lobe.x+.000061),abs(lobe.y-.00018)));
    float spark=portraitPatch(lobe,vec2(-.000121,.000086),vec2(.00039+pixel*.43,.000422+pixel*.237));
    spark=.649*spark+.692*pane*(.359+.641*rail);
    float water=portraitPatch(focusSpot,vec2(.00239,.00105),vec2(.00029+pixel*.4,.00038+pixel*.21));
    float crescent=(1.-smoothstep(.000065,.000327+.311*pixel,abs(line.x-.000078)))*smoothstep(.0008,.004,line.y);
    float sideLight=smoothstep(.14,.62,reflected.x*.613+reflected.z*.316+.264);
    vec3 film=vec3(.146,.206,.268)*(.781*horizontal+post*(roof*.364+top*.291));
    film+=vec3(1.,.974,.898)*(.593*spark+.86*glare+.404*keyPoint+.26*water);
    film+=vec3(.234,.263,.292)*(.22+sideLight)*crescent*(1.-smoothstep(.00015,.0014,pixel));
    film*=.382+.618*wetted;
    result+=(indirect+film)*cap*fill*(.317+.683*focus);
  }else if(id==9.&&tex.x>.0001){
    ${skinLight}
  }else if(id==14.){
    float hair=exp(-fibreAngles.x*fibreAngles.x*23.)*day*(1.-.84*storm);
    float bounce=exp(-fibreAngles.y*fibreAngles.y*13.);
    float split=1.-abs(tex.x*2.-1.);
    vec3 warm=vec3(1.,.861,.753);
    result+=warm*fill*((hair*.064+.051*bounce)*(.673+.345*pt.x)*(.462+.467*split));
  }else if(id==11.||id==12.){
    result=locksLight(col,pt,n,cam,tex,key,fill,id,dist,identity);
  }
  ${neckLight}
  return mix(col,result,near);
}
#endif
`
export const portraitPass = `
#ifndef STREET_CAST
// Light returning from the pavement is broader and a little cooler
// than the sunlight. Lift the underside of a cheek and the hollow
// below a brow without bleaching the lit side of a face.
float intimate=1.-smoothstep(3.41,7.51,d);
float ambientShade=1.-smoothstep(.539,.958,initialKey);
float openAir=day*(1.-.59*storm)*(1.-.91*aboard)*intimate;
if(id==9.&&openAir>.001){
  float diffuse=dot(colour,vec3(.238,.581,.181));
  float sheenMask=smoothstep(.012,.156,diffuse)*(1.-smoothstep(.341,.66,diffuse));
  float bounce=(.432+.442*ambientShade)*(.832-.471*n.y)*openAir*sheenMask;
  float face=smoothstep(-.074,.089,restPoint.y);
  colour+=bounce*(.37+.63*face)*(.084*c+vec3(.036,.043,.052));
}
if(id==17.||(materialTint.w>1.1&&materialTint.w<1.4)){
  // Skin on the back of a hand takes the same open-sky colour as the
  // knuckles, including the cast shadow from a canopy or balcony.
  float root=1.-smoothstep(.19,.43,restPoint.y);
  colour*=1.-openAir*root*(.051+.148*ambientShade);
}
colour=portraitBounce(colour,n,view,restPoint,id,portraitUV,variation,d);
#endif
`
