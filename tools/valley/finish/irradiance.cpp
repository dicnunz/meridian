// Short-range, two-sided diffuse visibility. This is independent of the
// moving sun and ground bounce, which the game recomputes in real time.
// Thin hand-formed panels may use either winding, so integrate both halves
// separately. The nearest open side determines the ambient light available.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <stdexcept>
#include <vector>
#include <omp.h>
using namespace std;
constexpr float pi=3.14159265358979f;
struct V{
  float x,y,z;
  V operator+(const V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator*(const float m)const{return {x*m,y*m,z*m};}
};
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V unit(V a){return a*(1.f/sqrtf(max(1.e-18f,a.x*a.x+a.y*a.y+a.z*a.z)));}
struct F{unsigned a,b,c;};
template<typename T> void get(FILE*f,T*a,size_t n){
 if(fread(a,sizeof(T),n,f)!=n)throw runtime_error("Unexpected end of panel file");
}
#if defined(FIELDKIT)
constexpr float offset=.000137f, skip=.000164f;
#elif defined(CABIN)
constexpr float offset=.000267f, skip=.000315f;
#else
constexpr float offset=.0014f, skip=.00175f;
#endif
float sampleLight(RTCScene scene,V p,V d,unsigned mask,float radius){
 RTCRayHit h{};
 h.ray.org_x=p.x;h.ray.org_y=p.y;h.ray.org_z=p.z;
 h.ray.dir_x=d.x;h.ray.dir_y=d.y;h.ray.dir_z=d.z;
 h.ray.tnear=skip; h.ray.tfar=radius; h.ray.mask=mask;
 h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
 rtcIntersect1(scene,&h);
 if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)return 1;
 const float d0=h.ray.tfar;
 const float t=min(1.f,d0/radius);
 return t*(1.79f-.79f*t);
}
void calculate(RTCDevice device,int slot,FILE*file,FILE*out,const vector<V>&rays){
 unsigned n,m;
 get(file,&n,1);get(file,&m,1);
 vector<V> pos(n),norm(n);vector<unsigned> kind(n);
 vector<F> faces(m);
 get(file,pos.data(),n);get(file,norm.data(),n);get(file,kind.data(),n);get(file,faces.data(),m);
 const auto group=[](unsigned id)->unsigned{
   if(id>=110&&id<120)return (id==114||id==119)?4:2;
   if(id>=146&&id<=156&&id!=149)return 8;
   return 1;
 };
 RTCScene scene=rtcNewScene(device);
 for(unsigned j:{1u,2u,4u,8u}){
   vector<F> indices;indices.reserve(m);
   for(F f:faces){
     unsigned k=kind[f.a];
     #ifdef CABIN
     if(k==18||k==12)continue;
     #endif
     if(k==153||k==154||k==152||k==156||(k>=136&&k<=143))continue;
     if(group(k)==j)indices.push_back(f);
   }
   if(indices.empty())continue;
   RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   auto* xyz=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),n);
   auto* idx=(F*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(F),indices.size());
   copy(pos.begin(),pos.end(),xyz);copy(indices.begin(),indices.end(),idx);
   rtcSetGeometryMask(g,j);
   rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
 }
 rtcSetSceneBuildQuality(scene,RTC_BUILD_QUALITY_HIGH);
 rtcCommitScene(scene);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw runtime_error("Invalid geometry");
 vector<unsigned char> value(n);
 double average=0.;
 #pragma omp parallel for schedule(dynamic,128) reduction(+:average)
 for(unsigned i=0;i<n;i++){
   unsigned cat=group(kind[i]);
   const bool turning=cat==2,driver=cat==8;
   const unsigned mask=turning?2:driver?9:cat==4?6:7;
   #if defined(FIELDKIT)
   const float radius=.083f;
   #elif defined(CABIN)
   const float radius=slot%2?.098f:.334f;
   #else
   const float radius=turning?.156f:driver?.326f:.529f;
   #endif
   const auto a=norm[i],t=unit(cross(a,abs(a.z)<.973f?V{0,0,1}:V{1,0,0})),u=cross(a,t);
   const auto start=pos[i]+a*offset,back=pos[i]+a*(-offset);
   float A=0.f,B=0.f;
   for(const V r:rays){
     const V d=t*r.x+u*r.y;
     A+=sampleLight(scene,start,d+a*r.z,mask,radius);
     B+=sampleLight(scene,back,d+a*(-r.z),mask,radius);
   }
   const float visibility=min(1.f,max(A,B)/rays.size());
   value[i]=(unsigned char)lroundf(63.f*visibility);
   average+=visibility;
 }
 fprintf(stderr,"%c %u %u %.3f\n",slot+'A',n,m,average/n);
 fwrite(&n,4,1,out);fwrite(&m,4,1,out);fwrite(value.data(),1,n,out);
 rtcReleaseScene(scene);
}
int main(int argc,char**argv){
 assert(argc==4);
 FILE*input=fopen(argv[1],"rb"),*out=fopen(argv[2],"wb");
 assert(input&&out);
 const unsigned n=stoul(argv[3]);
 vector<V> rays;
 for(unsigned j=0;j<n;j++){
   const float k=(j+.5f)/n,r=sqrtf(k),a=float(j)*2.39996323f;
   rays.push_back({r*cosf(a),r*sinf(a),sqrtf(1.f-k)});
 }
 RTCDevice device=rtcNewDevice(nullptr);
 #ifdef FIELDKIT
 calculate(device,0,input,out,rays);
 #else
 for(int j=0;j<16;j++)calculate(device,j,input,out,rays);
 #endif
 rtcReleaseDevice(device);
 fclose(input);fclose(out);
}
