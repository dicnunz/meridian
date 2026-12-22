import { stepX, stepZ } from '../roads/frame.js'
import { scale, bendScale } from './axis.js'
import { divisions, columns, nearScale, paintStep } from './pages.js'
// x closest distance, y signed offset, z station of paint, w signed
// distance to the nearest end (clipped beyond the corner zone).
// At a junction the second result is from a different street.
export const sideSurvey = `
vec4 laneHit=vec4(36.,36.,0.,96.);
vec4 laneOther=vec4(36.,36.,0.,96.);
int laneTag=-1;
int otherTag=-1;
void localSurvey(int page,vec2 cell,float east){
 laneHit=vec4(36.,36.,0.,96.);laneOther=laneHit;laneTag=-1;otherTag=-1;
 if(page==0)return;
 const vec2 factor=vec2(${divisions / stepX},${divisions / stepZ});
 ivec2 pos=clamp(ivec2(floor(cell*factor+${(divisions * 0.5).toFixed(1)})),ivec2(0),ivec2(${divisions - 1}));
 ivec4 span=atlasEntry(page+1+pos.y*${divisions}+pos.x);
 // The original page is indexed with the true tile centre. Only
 // the compact, 16-bit local street coordinates require an offset.
 float indexX=mod(floor(east/${stepX})+512.,1024.)-511.5;
 float phase=indexX*${(stepX - Math.floor(stepX)) * 256};
 cell.x+=(phase-floor(phase+.5))/256.;
 int count=span.g+span.a;
 if(count==0)return;
 laneHit.x=11.721*11.721;laneOther.x=laneHit.x;
 for(int i=0;i<count;i++){
    int index=page+${1 + columns}+4*(i<span.g?span.r+i:span.b+i-span.g);
    ivec4 a=atlasEntry(index),b=atlasEntry(index+1);
    vec2 first=vec2(atlasWord(a.rg),atlasWord(a.ba));
    ivec2 dirCode=ivec2(atlasWord(b.rg),atlasWord(b.ba));
    vec2 axis=(vec2(dirCode&ivec2(16383))-8192.)/${scale}.;
    vec2 query=cell-(first-32768.)/${scale}.;
    float h2=dot(axis,axis);
    vec2 uv=vec2(dot(query,axis),dot(query,vec2(-axis.y,axis.x)))/h2;
    float t=clamp(uv.x,0.,1.);
    vec2 off=uv-vec2(t,0.);
    if(dot(off,off)*h2>laneOther.x+18.)continue;
    ivec4 info=atlasEntry(index+3);
    int tag=atlasWord(info.rg);
    bool repeat=laneTag>=0&&((laneTag^tag)&16383)==0;
    if(repeat&&dot(off,off)*h2>laneHit.x+18.)continue;
    ivec4 c=atlasEntry(index+2);
    vec2 slope=(vec2(c.ba+((dirCode>>14)<<8))-512.)/${bendScale}.;
    float delta=slope.x+slope.y;
    // Orthogonal projection in chord space. Clamp to the actual
    // segment, with a rounded cap at both ends of the street.
    for(int j=0;j<4;j++){
       float y=t*(t-1.)*(delta*t-slope.x);
       float rate=delta*t*(3.*t-2.)+slope.x*(1.-2.*t);
       float dd=delta*(6.*t-2.)-2.*slope.x;
       t=clamp(t+(uv.x-t+(uv.y-y)*rate)/max(.158,1.+rate*rate+(y-uv.y)*dd),0.,1.);
    }
    off=uv-vec2(t,t*(t-1.)*(delta*t-slope.x));
    float hit=dot(off,off)*h2;
    if(hit>=(repeat?laneHit.x:laneOther.x))continue;
    float rate=delta*t*(3.*t-2.)+slope.x*(1.-2.*t);
    float middle=t*(delta*.75*t-2.*slope.x-slope.y)+slope.x;
    float h=sqrt(h2);
    float ds=(h*t/6.)*(sqrt(1.+slope.x*slope.x)+4.*sqrt(1.+middle*middle)+sqrt(1.+rate*rate));
    float side=h*(off.y-rate*off.x)*inversesqrt(1.+rate*rate);
    float stop=(float(atlasWord(info.ba))-32768.)/${nearScale}.+ds;
    vec4 sampleLane=vec4(hit,side,float(atlasWord(c.rg))/${paintStep}.+ds,stop);
    if(hit<laneHit.x){
       if(!repeat){laneOther=laneHit;otherTag=laneTag;}
       laneHit=sampleLane;laneTag=tag;
    }else{
       laneOther=sampleLane;otherTag=tag;
    }
 }
 laneHit.x=laneTag<0?36.:sqrt(laneHit.x);
 laneOther.x=otherTag<0?36.:sqrt(laneOther.x);
}
`
