// Sweep a standing adult through the actual triangles at each submitted
// foot position. Also check for a supporting floor within step height.
#include <embree4/rtcore.h>
#include <vector>
#include <array>
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <omp.h>
using namespace std;
struct Point {float x,y,z;};
struct Answer {unsigned kind,hit; float gap;};
int main(){
 unsigned n,pos;
 if(fread(&n,4,1,stdin)!=1||fread(&pos,4,1,stdin)!=1)return 3;
 if(n>1000||pos>3000000||!n||!pos)return 4;
 auto device=rtcNewDevice(nullptr);
 auto scene=rtcNewScene(device);
 for(unsigned i=0;i<n;i++){
   unsigned k,t;
   if(fread(&k,4,1,stdin)!=1||fread(&t,4,1,stdin)!=1||k>5000000||t>5000000)return 5;
   RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   auto *v=rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,k);
   auto *f=rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,t);
   if(fread(v,12,k,stdin)!=k||fread(f,12,t,stdin)!=t)return 6;
   rtcCommitGeometry(g);rtcAttachGeometryByID(scene,g,i);rtcReleaseGeometry(g);
 }
 rtcCommitScene(scene);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)return 7;
 vector<Point> points(pos);
 vector<Answer> results(pos);
 if(fread(points.data(),12,pos,stdin)!=pos)return 8;
 auto cast=[&](Point p,float begin,float len){
    RTCRayHit h{};
    h.ray.org_x=p.x;h.ray.org_z=p.z;h.ray.org_y=p.y+begin;
    h.ray.mask=-1;h.ray.dir_y=-1;h.ray.tnear=0;h.ray.tfar=len;
    h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&h);
    return h;
 };
 const unsigned rays=20;
 Point offsets[rays];
 for(unsigned k=0;k<rays;k++){
   double angle=k*2.39996;
   float r=.202f*sqrtf(float(k+1)/rays);
   offsets[k]={r*float(cos(angle)),0,r*float(sin(angle))};
 }
 #pragma omp parallel for schedule(dynamic,512)
 for(unsigned j=0;j<pos;j++){
    Point p=points[j];
    float drop=1.e6;
    Answer a{};
    for(unsigned k=0;k<rays+1;k++){
       Point o=p;
       if(k){
         o.x+=offsets[k-1].x;o.z+=offsets[k-1].z;
       }
       const float head=k<2?1.859:1.787;
       const auto h=cast(o,head,head+.48);
       if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
       const float step=head-h.ray.tfar;
       if(step<.25f&&k<11)drop=min(drop,-step);
       if(step>(k?.291f:.228f)){
          a={k==0?1u:2u,h.hit.geomID,step};
          break;
       }
    }
    if(!a.kind&&drop>.219f)a={3,0,drop};
    results[j]=a;
 }
 fwrite(results.data(),sizeof(Answer),results.size(),stdout);
 rtcReleaseScene(scene);rtcReleaseDevice(device);
}
