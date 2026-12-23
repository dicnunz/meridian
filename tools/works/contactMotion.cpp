// Edge tests in reciprocal moving frames. Build each BVH once.
// Counter-rotate the other set of edges at each sampled phase.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <map>
#include <cstdint>
#include <cstdio>
#include <stdexcept>
#include <vector>
#include <omp.h>
#include "machine.h"
using namespace std;
namespace {
struct Frame3{
 V a,b,c,d;
 V map(V p)const{return a*p.x+b*p.y+c*p.z+d;}
 V inverse(V p)const{
    const auto v=p-d;
    auto dot=[&](V e){return e.x*v.x+e.y*v.y+e.z*v.z;};
    return {dot(a),dot(b),dot(c)};
 }
 void set(Frame f){
   a={1,0,0};b={0,f.c,f.s};c={0,-f.s,f.c};d={0,f.dy,f.dz};
 }
};
struct Limits{
 V low{200,200,200},high{-200,-200,-200};
 void add(V a){
   low={min(a.x,low.x),min(a.y,low.y),min(a.z,low.z)};
   high={max(a.x,high.x),max(a.y,high.y),max(a.z,high.z)};
 }
 bool near(V a,V b)const{
   return min(a.x,b.x)<high.x&&max(a.x,b.x)>low.x&&min(a.y,b.y)<high.y&&
       max(a.y,b.y)>low.y&&min(a.z,b.z)<high.z&&max(a.z,b.z)>low.z;
 }
};
struct Mesh{
 vector<Face> tri;
 vector<unsigned> idx;
 RTCScene scene;
 Limits bounds;
 void commit(RTCDevice dev){
   scene=rtcNewScene(dev);
   auto g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
   auto v=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),3*tri.size());
   auto f=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(unsigned)*3,tri.size());
   for(unsigned j=0;j<tri.size();j++){
      const Face& q=tri[j];
      v[j*3]=q.a;v[j*3+1]=q.b;v[j*3+2]=q.c;
      for(unsigned s=j*3;s<j*3+3;s++){f[s]=s;bounds.add(v[s]);}
   }
   rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);rtcCommitScene(scene);
 }
};
using Key=array<unsigned,4>;
struct Result{
 unsigned n=0,step=0,idA=0,idB=0;
 V center;
 Limits box;
 float depth=0;
 void see(unsigned j,unsigned a,unsigned b,V p,float magnitude){
    n++;box.add(p);
    if(magnitude<=depth)return;
    step=j;depth=magnitude;idA=a;idB=b;center=p;
 }
 void merge(const Result& q){
    n+=q.n;box.add(q.box.low);box.add(q.box.high);
    if(q.depth>depth){depth=q.depth;idA=q.idA;idB=q.idB;center=q.center;step=q.step;}
 }
};
}
int main(){
 unsigned meta[3];
 take(meta,12);
 const bool spatial=(meta[0]&0x80000000u)!=0;
 const unsigned n=meta[0]&0x7fffffffu,groups=meta[1],steps=meta[2];
 if(n>5000000||groups<2||groups>48||steps<1||steps>5000)return 1;
 vector<Frame3> frames(steps*groups);
 if(spatial)take(frames.data(),frames.size()*sizeof(Frame3));
 else{
   vector<Frame> plain(steps*groups);
   take(plain.data(),plain.size()*sizeof(Frame));
   for(size_t j=0;j<frames.size();j++)frames[j].set(plain[j]);
 }
 vector<Face> faces(n);
 take(faces.data(),faces.size()*sizeof(Face));
 vector<Mesh> parts(groups);
 for(const auto& q:faces)parts.at(q.m).tri.push_back(q);
 auto device=rtcNewDevice(nullptr);
 for(auto& v:parts)v.commit(device);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)return 2;
 uint64_t rays=0;
 map<Key,Result> result;
 #pragma omp parallel reduction(+:rays)
 {
   map<Key,Result> work;
   #pragma omp for schedule(dynamic,1)
   for(unsigned tick=0;tick<steps;tick++){
      const auto F=frames.data()+tick*groups;
      for(unsigned i=0;i<groups;i++)for(unsigned j=0;j<groups;j++){
        if(i==j)continue;
        const Mesh& a=parts[i];const Mesh& b=parts[j];
        if(!spatial&&(a.bounds.low.x>=b.bounds.high.x||b.bounds.low.x>=a.bounds.high.x))continue;
        for(const auto& src:a.tri){
          if(!spatial&&(min({src.a.x,src.b.x,src.c.x})>=b.bounds.high.x||
             max({src.a.x,src.b.x,src.c.x})<=b.bounds.low.x))continue;
          auto project=[&](V v){return F[j].inverse(F[i].map(v));};
          const V v[3]={project(src.a),project(src.b),project(src.c)};
          for(int k=0;k<3;k++){
             V p=v[k],q=v[(k+1)%3];
             if(!b.bounds.near(p,q))continue;
             V d=q-p;
             float len=d.norm();
             if(len<.001f)continue;
             float eps=.00021f/len;
             RTCRayHit ray;
             ray.hit.geomID=RTC_INVALID_GEOMETRY_ID;
             ray.ray={p.x,p.y,p.z,eps,d.x,d.y,d.z,0.f,1.f-eps,0xffffffffu,0u,0u};
             rtcIntersect1(b.scene,&ray);rays++;
             if(ray.hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
             const Face& dst=b.tri.at(ray.hit.primID);
             float t=ray.ray.tfar;
             V point=F[j].map(p+d*t);
             const V faceN{ray.hit.Ng_x,ray.hit.Ng_y,ray.hit.Ng_z};
             float h=abs(d.x*faceN.x+d.y*faceN.y+d.z*faceN.z)/max(.0000001f,faceN.norm());
             float depth=h*min(t,1.f-t);
             if(depth<.00024f)continue;
             if(i>j)work[{i,j,src.draw,dst.draw}].see(tick,src.id,dst.id,point,depth);
             else work[{j,i,dst.draw,src.draw}].see(tick,dst.id,src.id,point,depth);
          }
        }
      }
   }
   #pragma omp critical
   for(auto& [k,v]:work)result[k].merge(v);
 }
 printf("rays %llu\n",(unsigned long long)rays);
 for(auto& [k,v]:result){
   printf("%d %d %d %d %u %u %u %u %.5f",k[0],k[1],k[2],k[3],v.n,v.step,v.idA,v.idB,v.depth);
   for(auto& a:{v.center,v.box.low,v.box.high})printf(" %.4f %.4f %.4f",a.x,a.y,a.z);
   printf("\n");
 }
 for(auto& m:parts)rtcReleaseScene(m.scene);
 rtcReleaseDevice(device);
}
