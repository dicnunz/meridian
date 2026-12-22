// Continuous distance to the fitted street, with no scene-space atlas
// filtering. All arithmetic after cell selection is local. The end caps
// are important: otherwise a stub would have an infinite strip of paint
// across the street it feeds. The same chart evaluates the vertex bed.
import { propertySurvey } from '../lanes/lookup.js'
import { sideSurvey } from '../lanes/shader.js'
import { walkMask } from '../ribbon/shader.js'
import { spread } from './headland.js'
import { stepX, stepZ, frames } from './frame.js'
import { dirScale, locScale, unitScale, refStart, signStart } from './book.js'
import { hScale, bScale, gScale } from './grade.js'
export const crossings = `
#ifndef MERIDIAN_STREETS
#define MERIDIAN_STREETS
uniform highp sampler2D towns;
vec4 siteAt(vec2 v){
   ivec2 p=ivec2(vec2(fract(v.x),clamp(v.y,.00005,.99995))*1024.);
   return texelFetch(towns,p,0);
}
ivec4 atlasEntry(int i){
  return ivec4(texelFetch(towns,ivec2(i & 2047,i >> 11),0)*255.+.5);
}
int atlasIndex(ivec4 v){ return v.r+(v.g<<8)+(v.b<<16); }
int atlasWord(ivec2 v){ return v.x+(v.y<<8); }
ivec2 streetCell(vec2 p,out vec2 local,out int page,out int garden){
  const vec2 cellSize=vec2(${stepX},${stepZ});
  ivec2 tile=ivec2(floor(p/cellSize));
  tile.y=clamp(tile.y,-512,511);
  // The whole and fractional metres of a column multiply separately.
  // Across the hoop seam, the whole part remains exactly representable.
  vec2 idx=vec2(tile)+.5;
  local=p-idx*vec2(${Math.floor(stepX)}.,${stepZ});
  local.x-=idx.x*${stepX - Math.floor(stepX)};
  ivec2 id=ivec2(((tile.x+512)&1023)+1024,tile.y+512);
  ivec4 entry=ivec4(texelFetch(towns,id,0)*255.+.5);
  garden=0;page=0;
  if((entry.a&64)!=0){
    garden=atlasIndex(entry);
    if(entry.a==64)return ivec2(0);
    entry=atlasEntry(garden);
  }
  if(entry.a>=128){
    page=atlasIndex(entry);
    if(entry.a==128)return ivec2(0);
    entry=atlasEntry(page);
  }
  return ivec2(atlasIndex(entry),entry.a);
}
ivec2 roadCell(vec2 p,out vec2 local){
  int page,garden;
  return streetCell(p,local,page,garden);
}
struct Road {
  vec2 pos;
  vec2 ends;
  int first;
  int flags;
  int centre;
  float h;
  float phase;
};
Road roadFrom(int index,vec2 cell){
  ivec4 a=atlasEntry(index);
  ivec4 b=atlasEntry(index+1);
  ivec4 c=atlasEntry(index+2);
  int mode=a.a&3;
  vec2 uv=mode==0?cell:mode==1?cell.yx:
    (mode==2?vec2(cell.x+cell.y,cell.y-cell.x):vec2(cell.x-cell.y,cell.x+cell.y))*.707106781186548;
  vec2 ends=(vec2(atlasWord(b.rg),atlasWord(b.ba))-32768.)/${unitScale}.;
  float h=mode==0?${frames[0].h}:mode==1?((a.a&4)!=0?${frames[1].h * 0.25}:${frames[1].h}):${frames[2].h};
  return Road(uv,ends,atlasIndex(a),a.a,atlasWord(c.ba),h,float(atlasWord(c.rg))/65535.);
}
vec2 knotXY(int index,int centre){
  ivec4 a=atlasEntry(index);
  int value=((atlasWord(a.rg)-centre+32768)&65535)-32768;
  return vec2(float(value)/${locScale}.,float(atlasWord(a.ba)-32768)/${dirScale}.);
}
vec3 knotY(int index){
  ivec4 v=atlasEntry(index);
  return vec3(3.+float(atlasWord(v.rg))/${hScale}., float(v.b-128)/${gScale}., float(v.a-128)/${bScale}.);
}
// Ordinate, slope and change of slope in the local chart.
vec3 surveyCurve(Road a,float u,out int at,out float t,out vec2 rate){
  float j=u/a.h+a.phase;
  t=fract(j);
  at=a.first+int(floor(j))*2;
  vec2 left=knotXY(at,a.centre);
  vec2 right=knotXY(at+2,a.centre);
  if((a.flags&4)!=0){ left.x*=2.;right.x*=2.; }
  rate=vec2(left.y,right.y);
  float r=1.-t;
  float d=right.x-left.x;
  float y=left.x+d*t*t*(3.-2.*t)+a.h*r*t*(left.y*r-right.y*t);
  float b=d/a.h;
  float slope=b*6.*r*t+left.y*(1.+t*(3.*t-4.))+right.y*t*(3.*t-2.);
  float change=(b*(6.-12.*t)+left.y*(6.*t-4.)+right.y*(6.*t-2.))/a.h;
  return vec3(y,slope,change);
}
vec3 surveyCurve(Road a,float u){
 int id;float t;vec2 rate;
 return surveyCurve(a,u,id,t,rate);
}
float between(Road a,float u){ return clamp(u,a.ends.x,a.ends.y); }
float nearestPoint(Road a){
  float u=between(a,a.pos.x);
  if((a.flags&4)==0){
    vec3 s=surveyCurve(a,u);
    float v=between(a,u+(a.pos.x-u+s.y*(a.pos.y-s.x))/(1.+s.y*s.y));
    // On a paved frontage the final projection also chooses which
    // side of a transverse joint the shoe is on.
    if(abs(v-u)<3.91&&((a.flags&128)==0||abs(v-u)<.21))return v;
    s=surveyCurve(a,v);
    float d=a.pos.y-s.x;
    float k=1.+s.y*s.y;
    return between(a,v+(a.pos.x-v+s.y*d)/max(.521*k,k-s.z*d));
  }
  float lo=max(a.ends.x,a.pos.x-36.51),hi=min(a.ends.y,a.pos.x+36.51);
  if(hi<=lo)return u;
  for(int i=0;i<6;i++){
    vec3 s=surveyCurve(a,u);
    vec2 delta=a.pos-vec2(u,s.x);
    float tangent=delta.x+s.y*delta.y;
    if(abs(tangent)<.0001)break;
    float k=1.+s.y*s.y;
    float rate=k-s.z*(delta.y-s.y*delta.x)/k;
    if(tangent>0.)lo=u;else hi=u;
    float v=u+tangent/max(.127*k,rate);
    u=v>=lo&&v<=hi?v:.5*(lo+hi);
  }
  return u;
}
float surfaceY(int at,float t,vec2 rate,float h,float side,float extension){
  vec3 p=knotY(at+1);
  vec3 q=knotY(at+3);
  vec2 g=vec2(p.y,q.y)*sqrt(vec2(1.)+rate*rate);
  float r=1.-t;
  float curve=p.x+(q.x-p.x)*t*t*(3.-2.*t)+h*r*t*(g.x*r-g.y*t);
  float slope=(q.x-p.x)*6.*r*t/h+g.x*(1.+t*(3.*t-4.))+g.y*t*(3.*t-2.);
  return curve+side*mix(p.z,q.z,t)+extension*slope;
}
float embankment(vec2 p,float y){
  if(y<2.7)return y;
  vec2 local;
  ivec2 head=roadCell(p,local);
  if(head.y==0)return y;
  float shift=0.,sum=0.,amount=0.;
  for(int j=0;j<head.y;j++){
     Road a=roadFrom(head.x+3*j,local);
     float u=nearestPoint(a);
     int at;float t;vec2 rate;
     vec3 s=surveyCurve(a,u,at,t,rate);
     vec2 d=a.pos-vec2(u,s.x);
     float dd=dot(d,d);
     if(dd>625.)continue;
     float k=1.+s.y*s.y;
     float signum=(a.flags&3)==1?-1.:1.;
     float side=signum*(d.y-d.x*s.y)*inversesqrt(k);
     float extension=(d.x+d.y*s.y)/k;
     float grade=surfaceY(at,t,rate,a.h,side,extension);
     float crown=.0059*min(dd,16.)/(sqrt(dd+.64)+.8);
     float move=grade-y-crown*smoothstep(3.35,6.2,grade);
     float apron=0.;
     if((a.flags&96)!=0)apron=7.84*(1.-smoothstep(27.,55.,(a.flags&32)!=0?u-a.ends.x:a.ends.y-u));
     float extent=min(24.96,13.4+min(10.8,abs(move)*2.13)+apron);
     float w=1.-smoothstep(5.59+apron,extent,sqrt(dd));
     shift+=w*move;
     sum+=w;
     amount=max(amount,w);
  }
  return sum>0.?y+smoothstep(2.7,4.42,y)*shift*amount/sum:y;
}
// Signed offset and distance from a true junction. Maintain the
// north/east channel convention used by the road painter.
// Sign at the head of the approaching lane, measured distance to
// its teeth, width of the rounded corner, and change in priority.
// The roadbed, rural paint and elevated deck read one survey.
vec4 turnout=vec4(0.);
float medianLine(float original){
  if(turnout.w<.5)return original;
  float t=turnout.y-24.;
  float path=length(vec2(turnout.x,min(0.,t)));
  return path-${spread.toFixed(2)}*(1.-smoothstep(0.,28.,t));
}
// The inward yellow stripe follows the whole way around. A diagonal
// washed-out hatch occupies the tapered nose of the median.
void taper(inout vec3 paint,float path,float pixel,float grain){
 if(turnout.w<.5)return;
 vec2 p=turnout.xy;
 float y=turnout.y;
 float aa=clamp(pixel*.55,.016,.95);
 float s=abs(mod(y-abs(p.x)*.752+.875,1.75)-.875);
 float bar=1.-smoothstep(.087-aa,.117+aa,s);
 float arrow=smoothstep(26.9,28.,y)*bar*(1.-smoothstep(.106,.48,aa));
 float hatched=1.-smoothstep(-.496,-.208,path);
 paint=mix(paint,vec3(.904,.661,.198)*(.683+.457*grain),.83*arrow*hatched);
 float terrace=smoothstep(4.43-aa,4.77+aa,path)*smoothstep(.042,.51,turnout.z);
 float joint=abs(mod(y+.981,2.22)-1.11);
 float saw=1.-smoothstep(.014-aa,.024+aa,joint);
 vec3 walk=vec3(.569,.548,.507)*(.73+.52*grain);
 paint=mix(paint,walk*(1.-.55*saw*(1.-smoothstep(.022,.124,aa))),terrace);
}
vec4 giveWay = vec4(0.);
${walkMask}
${sideSurvey}
int privatePage=0;
vec2 frontagePoint=vec2(0.);
${propertySurvey}
vec2 pavement(vec2 p){
  giveWay=vec4(0.);
  turnout=vec4(0.);
  walkStation=vec2(0.,-1.);
  vec2 local;
  int page;
  ivec2 head=streetCell(p,local,page,privatePage);
  frontagePoint=local;
  localSurvey(page,local,p.x);
  if(head.y==0)return vec2(36.);
  float best=36.*36.,other=best,side=36.,junction=36.,end1=36.,end2=36.;
  bool alongZ=false;
  int index=-1,wallKnot=-1;
  float phaseKnot=0.;
  bool lower=false;
  float terminal=100.;
  float hand=1.;
  for(int j=0;j<head.y;j++){
    int id=head.x+3*j;
    Road a=roadFrom(id,local);
    float u=nearestPoint(a);
    int at;float t;vec2 rate;
    vec3 s=surveyCurve(a,u,at,t,rate);
    vec2 d=a.pos-vec2(u,s.x);
    float dist=dot(d,d);
    if(dist>=other)continue;
    vec2 ends=vec2(u-a.ends.x,a.ends.y-u);
    float margin=min(ends.x,ends.y);
    if(dist>=best){other=dist;end2=margin;continue;}
    other=best;end2=end1;end1=margin;
    best=dist;
    alongZ=(a.flags&3)==1;
    side=(d.y<s.y*d.x?-1.:1.);
    vec2 bound=vec2((a.flags&8)!=0?ends.x:36.,(a.flags&16)!=0?ends.y:36.);
    junction=min(bound.x,bound.y)*sqrt(1.+s.y*s.y);
    index=id;
    wallKnot=(a.flags&128)!=0?at:-1;
    phaseKnot=t;
    lower=bound.x<bound.y;
    terminal=(a.flags&32)!=0?ends.x:(a.flags&64)!=0?ends.y:100.;
    hand=(a.flags&32)!=0?1.:-1.;
  }
  float r=sqrt(best);
  if(wallKnot>=0&&r>4.24&&r<35.9)
    walkStation=laneCut(wallKnot,phaseKnot,(side>0.)!=alongZ);
  if(terminal<55.&&r<23.)turnout=vec4(r*side*hand,terminal,7.84*(1.-smoothstep(27.,55.,terminal)),1.);
  if(index>=0&&r<11.29&&junction<35.97){
    int entry=(index-${refStart})/3;
    ivec4 info=atlasEntry(${signStart}+(entry>>1));
    int i=(entry&1)*2+(lower?0:1);
    int code=info[i];
    if(code!=0){
      // Smooth the union of the two closest strips of asphalt. Two
      // end caps meeting at a straight joint should never flare out.
      float corner=max(0.,1.-(sqrt(other)-r)*.188);
      float fillet=corner*corner*1.33*smoothstep(.41,3.07,min(end1,end2));
      float lateral=r*side*((alongZ!=lower)?-1.:1.);
      giveWay=vec4(lateral,junction-.25*float(code&127),fillet,code>=128?1.:-1.);
    }
  }
  float far=min(36.,sqrt(best+junction*junction));
  return alongZ?vec2(r*side,far):vec2(far,r*side);
}
#endif
`
