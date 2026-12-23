// Capture small-scale diffuse structure and the precise large-scale
// silhouette independently. A camera is free to circle these models.
// No part of a face ever rotates to meet the view.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <stdexcept>
#include <vector>
using namespace std;
struct P {
 float x,y,z;
 P operator+(P b)const{return {x+b.x,y+b.y,z+b.z};}
 P operator*(float m)const{return {x*m,y*m,z*m};}
 P operator*(P b)const{return {x*b.x,y*b.y,z*b.z};}
};
float dot(P a,P b){return a.x*b.x+a.y*b.y+a.z*b.z;}
P norm(P p){return p*(1.f/sqrtf(max(1.e-18f,dot(p,p))));}
float smooth(float a,float b,float x){float t=clamp((x-a)/(b-a),0.f,1.f);return t*t*(3-2*t);}
P mix(P a,P b,float t){return a*(1-t)+b*t;}
struct Vertex { P p,n,rgb; float code,u,v; };
struct Face { unsigned a,b,c; };
struct Pigment {
 uint8_t r,g,b,a;
 P rgb()const{return P{float(r),float(g),float(b)}*(1.f/255.f);}
};
static Pigment skin[3072][2048],groom[2048][2048];
template<typename T> void readAll(FILE*f,T*a,size_t n){
 if(fread(a,sizeof(T),n,f)!=n)throw runtime_error("Unexpected end of file");
}
static constexpr float pi=3.1415926536f;
static constexpr P origin{0,.124f,-.01f};
P direction(float s,float t){
 float lat=(t-.5f)*pi;
 float theta=(s-.5f)*2*pi,phi=theta;
 for(int j=0;j<6;j++)phi-=(phi+.58f*sinf(phi)-theta)/(1+.58f*cosf(phi));
 return {cosf(lat)*sinf(phi),sinf(lat),cosf(lat)*cosf(phi)};
}
struct Shot{P dye;float span;};
struct Character {
 RTCScene scene;
 vector<Vertex> vertices;
 vector<Face> faces;
 Character(FILE*in,RTCDevice device){
  unsigned n,m;readAll(in,&n,1);readAll(in,&m,1);
  vertices.resize(n);faces.resize(m);
  readAll(in,vertices.data(),n);readAll(in,faces.data(),m);
  scene=rtcNewScene(device);
  auto mesh=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
  rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,vertices.data(),0,sizeof(Vertex),n);
  rtcSetSharedGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,faces.data(),0,sizeof(Face),m);
  rtcCommitGeometry(mesh);rtcAttachGeometry(scene,mesh);rtcReleaseGeometry(mesh);
  rtcCommitScene(scene);
  if(rtcGetDeviceError(device)!=RTC_ERROR_NONE) throw runtime_error("Cannot build portrait");
 }
 ~Character(){rtcReleaseScene(scene);}
 Shot shoot(P w)const{
  constexpr float reach=.294f;
  P eye=origin+w*reach;
  RTCRayHit h{};
  h.ray.org_x=eye.x;h.ray.org_y=eye.y;h.ray.org_z=eye.z;
  h.ray.dir_x=-w.x;h.ray.dir_y=-w.y;h.ray.dir_z=-w.z;
  h.ray.mask=~0u;
  P col{};float transmission=1.f,span=0;
  for(int depth=0;depth<40;depth++){
   h.hit.geomID=RTC_INVALID_GEOMETRY_ID;h.ray.tfar=reach-.042f;
   rtcIntersect1(scene,&h);
   if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)break;
   h.ray.tnear=h.ray.tfar+.000023f;
   const Face f=faces[h.hit.primID];
   const Vertex &a=vertices[f.a],&b=vertices[f.b],&c=vertices[f.c];
   float y=h.hit.u,z=h.hit.v,x=1-y-z;
   P p=a.p*x+b.p*y+c.p*z;
   float r=reach-h.ray.tfar;
   // The fall behind the shoulders is attached as its own mesh.
   if(p.y<-.014f && p.z<.046f)continue;
   const int tag=int(a.code+.5f);
   float u=a.u*x+b.u*y+c.u*z,v=a.v*x+b.v*y+c.v*z;
   auto cell=[](int size,float t){return clamp(int(t*size),0,size-1);};
   P n=norm(a.n*x+b.n*y+c.n*z);
   if(dot(n,w)<0)n=n*(-1.f);
   P rgb=a.rgb*x+b.rgb*y+c.rgb*z;
   float opacity=1;
   bool form=true;
   if(tag==9){
    if(u>.0001f){
     P map=skin[3071-cell(3072,v)][cell(2048,u)].rgb()*(255.f/141.f);
     float val=dot(map,{.282f,.59f,.128f});
     rgb=rgb*mix(P{val,val,val},map,.77f);
     if(p.y>.056f&&p.y<.124f&&p.z>.067f){
      float dx=(fabsf(p.x)-.043f)/.021f,dy=(p.y-.098f)/.024f;
      rgb=rgb+P{.046f,.009f,.006f}*expf(-dx*dx-dy*dy);
     }
    }else if(v>.99f)rgb=rgb*P{.214f,.081f,.071f};
    float fold=.947f+.133f*n.y+.089f*dot(n,w);
    rgb=rgb*fold;
   }else if(tag==6){rgb=rgb*.104f;form=false;}
   else if(tag==10){rgb=rgb*(.87f+.173f*v);opacity=.893f;}
   else if(tag==5){
    if(a.code>5.166f&&a.code<5.284f) rgb=mix(rgb,P{.23f,.32f,.37f},.261f+(p.y>.128f?.23f:0));
    else rgb=rgb*1.06f;
    form=false;
   }else if(tag==8){
    float dist=hypotf(fabsf(p.x)-.0315f,p.y-.12f-(a.code-8.f)/64.f)/.00602f;
    float upper=(v-.5f)*.052f,lower=(u-.5f)*.052f;
    P iris=rgb*(1.033f-.631f*smooth(.739f,.99f,dist));
    iris=mix(P{.044f,.038f,.033f},iris,smooth(.286f,.471f,dist));
    rgb=mix(iris,P{.731f,.709f,.681f},smooth(.86f,1.14f,dist));
    rgb=rgb*((.423f+.521f*smooth(0,.0046f,upper))*(.79f+.21f*smooth(-.0007f,.0022f,lower)));
   }else if(tag==11||tag==12||tag==13||tag==14){
    if(tag==11||tag==14){
     if(p.y<.073f&&p.z<-.104f)continue;
     if(p.y<.023f&&p.z<-.038f)continue;
     if(r>.181f)continue;
    }
    if(tag<=12){
     const Pigment t=groom[2047-cell(2048,v)][cell(2048,u)];
     if(t.a<64)continue;
     opacity=smooth(.21f,.446f,t.a/255.f);
     rgb=rgb*(.407f+t.r*.004653f);
     if(tag==12){form=false;opacity*=.934f;}
    }else if(tag==13){form=false;rgb={.131f,.099f,.076f};opacity=.434f;}
    else {form=false;opacity=.232f;}
    rgb=rgb*(.984f+.134f*n.y);
   }
   if(form&&opacity>.381f&&span==0)span=r;
   if(transmission>0.f){
    col=col+rgb*(transmission*opacity);
    transmission*=1.f-opacity;
   }
   if(transmission<.006f&&span>0)break;
  }
  return {col,span};
 }
};
constexpr int width=256,height=128,columns=4,rows=6;
static Pigment sheet[height*rows][width*columns];
static float radial[height][width];
int main(int argc,char**argv){
 if(argc<4) return 1;
 RTCDevice device=rtcNewDevice(nullptr);
 FILE*in=fopen(argv[1],"rb");
 FILE*out=fopen(argv[2],"wb");
 FILE*map=fopen(argv[3],"wb");
 if(!in||!out||!map) throw runtime_error("Cannot open buffers");
 int side=argc<5?2:clamp(atoi(argv[4]),1,9);
 readAll(in,skin,3072);readAll(in,groom,2048);
 static_assert(sizeof(Vertex)==48);
 for(int id=0;id<24;id++){
  Character model(in,device);
  int gaps=0;
  #pragma omp parallel for schedule(dynamic,2) reduction(+:gaps)
  for(int t=0;t<height;t++)for(int s=0;s<width;s++){
    P sum{};float total=0,span=0;
    for(int j=0;j<side;j++)for(int i=0;i<side;i++){
      P ray=direction((s+(i+.5f)/side)/width,(t+(j+.5f)/side)/height);
      Shot sample=model.shoot(ray);
      if(sample.span==0)continue;
      span+=sample.span;
      sum=sum+sample.dye;
      total++;
    }
    if(!total)gaps++;
    sum=sum*(1.f/max(1.f,total));
    auto encode=[](float f){return uint8_t(clamp(int(f*255+.5f),0,255));};
    sheet[(rows-id/4)*height-1-t][s+(id%4)*width]={encode(sum.x),encode(sum.y),encode(sum.z),255};
    radial[t][s]=span/max(total,1.f);
  }
  fprintf(stderr,"%02d %d gaps\n",id,gaps);
  fwrite(radial,1,sizeof(radial),out);
 }
 fwrite(sheet,1,sizeof(sheet),map);
 fclose(map);fclose(out);fclose(in);
 rtcReleaseDevice(device);
}