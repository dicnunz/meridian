// Geometric staging checks. The actual triangles, including low
// brackets, protruding jaws, tray lips and hanging handles, matter.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>
#include <map>
#include <string>
#include <limits>
using namespace std;
struct Vec {
 float x,y,z;
 Vec operator-(Vec a) const{return{x-a.x,y-a.y,z-a.z};}
 Vec operator+(Vec a) const{return{x+a.x,y+a.y,z+a.z};}
 Vec operator*(float s) const{return{x*s,y*s,z*s};}
 float len()const{return sqrtf(x*x+y*y+z*z);}
};
struct Tri {unsigned a,b,c;};
struct Hit {unsigned count=0;Vec p{};};
unsigned omit=RTC_INVALID_GEOMETRY_ID;
void skip(const RTCFilterFunctionNArguments* data){
 for(unsigned k=0;k<data->N;k++){
   if(data->valid[k]&&RTCHitN_geomID(data->hit,data->N,k)==omit)data->valid[k]=0;
 }
}
struct Mesh { Vec* p; Tri* t; unsigned n,f; float low; Vec wall;};
RTCRayHit cast(RTCScene scene,Vec p,Vec d,float a,float b){
 RTCRayHit q;
 q.hit.geomID=RTC_INVALID_GEOMETRY_ID;
 q.ray={p.x,p.y,p.z,a,d.x,d.y,d.z,0.f,b,0xffffffffu,0u,0u};
 rtcIntersect1(scene,&q);
 return q;
}
int main(){
 RTCDevice device=rtcNewDevice(nullptr);
 RTCScene scene=rtcNewScene(device);
 unsigned meta[2];
 if(fread(meta,4,2,stdin)!=2||meta[0]>2000||meta[0]<=meta[1])return 1;
 const auto edge=meta[1],total=meta[0];
 vector<Mesh> pack(total);
 for(unsigned i=0;i<total;i++){
   auto g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   auto& m=pack[i];
   if(fread(&m.n,4,1,stdin)!=1||fread(&m.f,4,1,stdin)!=1||fread(&m.wall,12,1,stdin)!=1)return 2;
   if(m.n>1000000||m.f>1000000)return 3;
   m.p=(Vec*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(Vec),m.n);
   m.t=(Tri*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Tri),m.f);
   if(fread(m.p,sizeof(Vec),m.n,stdin)!=m.n||fread(m.t,sizeof(Tri),m.f,stdin)!=m.f)return 4;
   m.low=1e8f;
   for(unsigned j=0;j<m.n;j++)m.low=min(m.low,m.p[j].y);
   rtcSetGeometryIntersectFilterFunction(g,skip);
   rtcCommitGeometry(g);
   rtcAttachGeometryByID(scene,g,i);
   rtcReleaseGeometry(g);
 }
 rtcCommitScene(scene);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)return 5;
 unsigned count=0;
 for(unsigned i=edge;i<total;i++){
   const auto &m=pack[i];
   omit=i;
   map<int,Hit> hits;
   float gap=99.f;
   unsigned support=RTC_INVALID_GEOMETRY_ID;
   for(unsigned j=0;j<m.n;j++){
      const Vec p=m.p[j];
      const bool wall=m.wall.len()>.5f;
      if(!wall&&p.y>m.low+.105f)continue;
      const Vec direction=wall?m.wall:Vec{0,-1,0};
      auto h=cast(scene,p-direction*.002f,direction,.00001f,1.91f);
      // A vise handle can hang below its plate. The nearest supporting
      // surface is measured from the actual vertex, not the AABB.
      const float dist=h.ray.tfar-.002f;
      if(h.hit.geomID!=RTC_INVALID_GEOMETRY_ID&&dist<gap){
        support=h.hit.geomID;gap=dist;
      }
   }
   for(unsigned j=0;j<m.f;j++){
     Tri tri=m.t[j];
     const unsigned indices[3]={tri.a,tri.b,tri.c};
     for(unsigned k=0;k<3;k++){
        auto a=m.p[indices[k]], d=m.p[indices[(k+1)%3]]-a;
        const float t=d.len();
        if(t<.0012f)continue;
        d=d*(1.f/t);
        auto h=cast(scene,a,d,.0005f,t-.0005f);
        count++;
        if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
        auto& r=hits[h.hit.geomID];
        r.p=r.p+(a+d*h.ray.tfar);r.count++;
     }
   }
   printf("s %u %u %.5f\n",i,support,gap);
   for(auto &it:hits){
     auto &r=it.second;
     Vec p=r.p*(1.f/r.count);
     printf("h %u %d %u %.4f %.4f %.4f\n",i,it.first,r.count,p.x,p.y,p.z);
   }
 }
 printf("n %u\n",count);
 rtcReleaseScene(scene);
 rtcReleaseDevice(device);
}
