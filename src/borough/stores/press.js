import { mask } from '../shops/boards.js'
import { remap } from '../../bell/iron.js'
export const PRESS = 122
export const sheet = (tile, range = 1, part = 0) => (tile << 16) | (range << 8) | part
export function print(B, x, y, z, w, h, tile, range = 1, part = 0) {
  mask(B, x, y, z, w, h, PRESS, sheet(tile, range, part))
}
export function page(B, x, y, z, w, d, tile, range = 1, part = 0) {
  const l = x - w * 0.5,
    r = x + w * 0.5,
    b = z + d * 0.5,
    t = z - d * 0.5
  B.quad([l, y, b], [r, y, b], [r, y, t], [l, y, t], sheet(tile, range, part), PRESS)
  remap(B, 0, 1, 1, 1, 1, 0, 0, 0)
}
export const bookplateShader = `
uniform sampler2D printer;
#ifdef MACRO_PRESS
uniform vec4 proofsA,proofsB;
uniform float sheetGrid;
#endif
uniform vec3 gardenHands;

float handStroke(vec2 p,float angle,float reach,float width){
   vec2 along=vec2(sin(angle),-cos(angle));
   float t=clamp(dot(p,along),-.047,reach);
   float sd=length(p-t*along);
   float feather=max(.0017,min(.078,.444*fwidth(sd)));
   return 1.-smoothstep(max(.0,width-feather),width+feather,sd);
}
vec3 showTime(vec3 c,vec2 uv,float face) {
   vec2 p=uv-.5;
   float minute=handStroke(p,gardenHands.y,.348,.0114);
   float hour=handStroke(p,gardenHands.x,.233,.0151);
   float seconds=handStroke(p,gardenHands.z,.421,.0048);
   bool dark=mod(face,2.)>.5;
   vec3 hand=dark?vec3(1.,.851,.571):vec3(.089,.093,.086);
   float knob=1.-smoothstep(.014,.024,length(p));
   c=mix(c,hand,max(minute,hour));
   c=mix(c,vec3(.84,.194,.123),seconds);
   return mix(c,vec3(.86,.643,.317),knob);
}
vec3 sheetInk(vec2 uv,float number,vec4 crop){
   #ifdef MACRO_PRESS
   float k=.0;
   for(int j=0;j<4;j++){
      if(number==proofsA[j])k=float(j);
      if(number==proofsB[j])k=4.+float(j);
   }
   vec2 start=vec2(mod(k,sheetGrid),floor(k/sheetGrid))*256.;
   vec2 coord=(start+crop.xy+clamp(uv,.0,1.)*crop.zw)/(256.*sheetGrid);
   #else
   vec2 start=vec2(mod(number,8.),floor(number/8.))*256.;
   vec2 coord=(start+crop.xy+clamp(uv,.0,1.)*crop.zw)*vec2(1./2048.,1./2304.);
   #endif
   coord.y=1.-coord.y;
   return texture(printer,coord).rgb;
}
vec3 printFace(vec3 key,vec2 u,float sequence,inout float gloss,inout vec3 emission){
   vec3 bits=floor(key*255.+.5);
   float plate=bits.x+mod(floor(sequence),max(1.,bits.y));
   float type=bits.z;
   vec4 crop=vec4(5.,5.,246.,246.);
   if(type==1.)crop=vec4(8.,8.,174.,240.);
   if(type==2.)crop=vec4(194.,8.,54.,240.);
   if(type==3.)crop=vec4(7.,7.,242.,201.);
   if(type==4.)crop=vec4(7.,7.,242.,242.);
   if(type==5.)crop=vec4(8.,9.,240.,54.);
   if(type==6.)crop=vec4(7.,11.,242.,74.);
   if(type==7.)crop=vec4(7.,91.,242.,74.);
   if(type>=16.)crop=vec4(7.,6.+40.*(type-16.),242.,39.);
   if(type==9.)crop=vec4(8.,170.,240.,74.);
   if(type==10.)crop=vec4(7.,6.+60.*mod(floor(sequence),2.),242.,57.);
   if(type==11.)crop=vec4(9.,9.,238.,238.);
   if(type==12.)crop=vec4(7.,126.+60.*mod(floor(sequence),2.),242.,57.);
   if(type==13.)crop=vec4(5.,9.,1.,205.);
   if(type==14.){
      crop=vec4(5.+128.*mod(plate,2.),7.,118.,242.);
      plate=64.+floor(plate*.5);
   }
   vec3 printColour=sheetInk(u,plate,crop);
   if(type==4.)printColour=showTime(printColour,u,plate);
   gloss=type==4.||type==6.?.297:type==3.?.133:type==11.?.052:.088;
   if(type==6.||type==7.)emission=printColour*(type==6.?.27:.112);
   return printColour;
}`
