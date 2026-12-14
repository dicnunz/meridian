#pragma once
#include <embree4/rtcore.h>
#include <array>
#include <vector>
#include <cstdint>
#include <cmath>
#include <algorithm>
#include <stdexcept>
#include <omp.h>
#include <string>
#include <cstdio>
#include <memory>
using namespace std;
extern "C" size_t WebPEncodeRGBA(const uint8_t*,int,int,int,float,uint8_t**);
extern "C" void WebPFree(void*);
constexpr float tau=6.28318530718f;
struct V {
    float x=0,y=0,z=0;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float s)const{return {x*s,y*s,z*s};}
    V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
    V& operator+=(V b){x+=b.x;y+=b.y;z+=b.z;return *this;}
};
V grey(float v){return {v,v,v};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float energy(V v){return .259f*v.x+.637f*v.y+.104f*v.z;}
V cross(V a,V b){return {a.y*b.z-b.y*a.z,a.z*b.x-b.z*a.x,a.x*b.y-b.x*a.y};}
float len(V a){return sqrtf(dot(a,a));}
float sat(float v){return clamp(v,0.f,1.f);}
V unit(V a){return a*(1.f/max(1.e-9f,len(a)));}
float sq(float v){return v*v;}
V blend(V a,V b,float k){return a+(b-a)*k;}
float smooth(float l,float r,float a){a=sat((a-l)/(r-l));return a*a*(3-2*a);}
float fract(float x){return x-floorf(x);}
uint32_t hash32(uint32_t a){
    a=(a^(a>>16))*0x7feb352dU;
    a=(a^(a>>15))*0x846ca68bU;
    return a^(a>>16);
}
float random01(unsigned k){return (hash32(k)>>8)*(1.f/16777216.f);}
float noise(float u,float v){
    unsigned a=int(floorf(u)),b=int(floorf(v));
    u=fract(u);v=fract(v);
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    unsigned key=a*0x4152ff17U+b*0xacf367abU;
    float a00=random01(key),a01=random01(key+0x4152ff17U);
    key+=0xacf367abU;
    float a10=random01(key),a11=random01(key+0x4152ff17U);
    float A=a00+u*(a01-a00),B=a10+u*(a11-a10);
    return A+v*(B-A);
}
struct Surface {
    V p[4],c,n[4];
    float mat,tag;
};
struct Light {V p,power;float r;};
struct Tri {unsigned i,j,k;};
static_assert(sizeof(Light)==28&&sizeof(Surface)==116);
RTCDevice device;
struct Scene {
  RTCScene scene;
  array<vector<Surface>,8> meshes;
  vector<Light> lights;
  Scene(){
    scene=rtcNewScene(device);
  }
  ~Scene(){rtcReleaseScene(scene);}
  void add(int layer) {
    const auto& list=meshes[layer];
    if(list.empty())return;
    auto g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    auto p=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,4*list.size());
    auto t=(Tri*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,2*list.size());
    for(unsigned i=0;i<list.size();i++){
        auto& q=list[i];
        unsigned a=4*i;
        for(int k=0;k<4;k++)p[a+k]=q.p[k];
        t[2*i]={a,a+1,a+2};
        t[2*i+1]={a,a+2,a+3};
    }
    rtcSetGeometryMask(g,1U<<layer);
    rtcCommitGeometry(g);
    rtcAttachGeometryByID(scene,g,layer);
    rtcReleaseGeometry(g);
  }
  void load(FILE* f){
    array<int,2> info;
    if(fread(info.data(),4,2,f)!=2)throw runtime_error("Incomplete room");
    vector<Surface> data(info[0]);
    lights.resize(info[1]);
    if(fread(data.data(),sizeof(Surface),data.size(),f)!=data.size()||
       fread(lights.data(),sizeof(Light),lights.size(),f)!=lights.size())
         throw runtime_error("Incomplete furnishings");
    for(const auto& face:data){
       int layer=int(face.tag);
       if(layer<0||layer>7)throw runtime_error("Invalid layer");
       meshes[layer].push_back(face);
    }
    for(int i=0;i<8;i++)add(i);
    rtcCommitScene(scene);
    if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw runtime_error("Scene build failed");
  }
  RTCRay ray(V p,V d,float end=50,unsigned mask=~0U)const{
    RTCRay r{};
    r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;
    r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;
    r.tnear=.00031f;r.tfar=end;r.mask=mask;
    return r;
  }
  const Surface* crossRoom(V p,V d,unsigned mask,V& at,V& norm)const{
    RTCRayHit h;
    h.ray=ray(p,d,42,mask);
    h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&h);
    if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)return nullptr;
    const Surface& wall=meshes[h.hit.geomID][h.hit.primID/2];
    at=p+d*h.ray.tfar;
    norm={h.hit.Ng_x,h.hit.Ng_y,h.hit.Ng_z};
    if(dot(wall.n[0],wall.n[0])>.01f){
      float a=h.hit.u,b=h.hit.v;
      int i=h.hit.primID%2+1;
      norm=wall.n[0]*(1-a-b)+wall.n[i]*a+wall.n[i+1]*b;
    }
    norm=unit(norm);
    if(dot(norm,d)>0)norm=norm*(-1);
    return &wall;
  }
  bool clear(V from,V dir,float end)const{
    RTCRay r=ray(from,dir,end);
    rtcOccluded1(scene,&r);
    return r.tfar>=0;
  }
};
