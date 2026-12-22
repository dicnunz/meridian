import { stepX, stepZ } from '../roads/frame.js'
import { plotHeader, plotStride } from './cadastre.js'
import { hardOffset, sideWidth, cutWidth } from './forecourt.js'
// A parcel may straddle a survey tile or the station seam. Read the
// same tangent, width, car opening and depth as the local builder.
export const propertySurvey = `
struct LotHit {
   vec2 p;
   vec2 extent;
   float front;
   int key;
   int flags;
   float hard;
   vec2 ramp;
   float edge;
   float base;
};
LotHit lotHit(){
   LotHit result;
   result.key=-1;
   result.edge=8.;
   result.flags=0;
   if(privatePage==0)return result;
   const vec2 rate=vec2(${4 / stepX},${4 / stepZ});
   ivec2 tile=clamp(ivec2(floor(frontagePoint*rate+2.)),ivec2(0),ivec2(3));
   ivec4 raw=atlasEntry(privatePage+1+tile.x+4*tile.y);
   uint mask=uint(atlasIndex(raw))|(uint(raw.w)<<24u);
   int at=privatePage+${plotHeader};
   for(int k=0;k<32&&mask!=0u;k++){
      if((mask&15u)==0u){
        at+=4*${plotStride};mask>>=4u;
        continue;
      }
      int index=at;
      at+=${plotStride};
      bool found=(mask&1u)==1u;
      mask>>=1u;
      if(!found)continue;
      ivec4 a=atlasEntry(index);
      vec2 d=frontagePoint-(vec2(atlasWord(a.xy),atlasWord(a.zw))-32768.)/256.;
      ivec4 dim=atlasEntry(index+2);
      vec2 e=vec2(2.5)+.05*vec2(dim.xy);
      float yard=8.+.1*float(dim.z);
      int code=dim.w;
      bool isLane=(code&64)!=0;
      float front=e.y+yard;
      // Packed sine and cosine retain 13 bits each. The top six bits
      // carry the property's watering and surfacing variation.
      ivec4 packedDir=atlasEntry(index+1);
      ivec2 dirs=ivec2(atlasWord(packedDir.xy),atlasWord(packedDir.zw));
      vec2 q=normalize(vec2(dirs&ivec2(8191))-4096.);
      vec2 p=vec2(d.x*q.x-d.y*q.y,d.x*q.y+d.y*q.x);
      float side=abs(p.x)-e.x;
      if(side>5.101)continue;
      float rear=-e.y-p.y;
      float barrier=isLane?6.239:7.814;
      float base=max(max(side-1.76,rear-5.351),p.y-front+barrier);
      float edge=base;
      float hard=24.;
      vec2 ramp=vec2(0.);
      int plan=code&7;
      if(plan!=0){
        bool flank=plan>=3;
        float width=flank?${sideWidth}:${cutWidth};
        float centre=e.x+(flank?${hardOffset}:-2.212);
        float start=plan>=5?-e.y-.671:flank?e.y-2.923:e.y+((code&32)!=0?2.239:.573);
        ramp=vec2(p.x-((plan&1)==1?-centre:centre),p.y-start);
        float t=p.y-front+(isLane?2.617:3.729);
        hard=max(max(abs(ramp.x)-width,-ramp.y),t);
        // Put the stone lip and cut ahead of a neighbour's lawn.
        // Openings are separated during the property survey.
        edge=hard<.161?hard-3.12:min(edge,hard-.103);
      }
      if(edge>=result.edge)continue;
      result.p=p;
      result.extent=e;
      result.front=front;
      result.edge=edge;
      result.base=base;
      result.flags=code;
      result.hard=hard;
      result.ramp=ramp;
      result.key=(dirs.x>>13)+8*(dirs.y>>13);
   }
   return result;
}
`
