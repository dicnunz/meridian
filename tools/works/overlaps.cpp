// Compare the two closest *visible* surfaces for each test ray, rejecting
// the original primitive group in the second traversal. Separate surfaces
// at the same depth are potential sources of crawling under motion.
#include <embree4/rtcore.h>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <algorithm>
#include <map>
#include <vector>
#include <omp.h>
using namespace std;
struct Vec {
 float x,y,z;
 Vec operator+(Vec a)const{return{x+a.x,y+a.y,z+a.z};}
 Vec operator-(Vec a)const{return{x-a.x,y-a.y,z-a.z};}
 Vec operator*(float s)const{return{x*s,y*s,z*s};}
};
Vec cross(Vec a,Vec b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
Vec unit(Vec a){return a*(1.f/sqrtf(max(1.e-30f,dot(a,a))));}
struct Tri{unsigned a,b,c;};
struct Frame{Vec eye,aim;float fov;};
// Two adjacent triangles can share the same watertight edge without
// sharing any area. Disambiguate those hits with the separating axes
// in the tangent plane. A truly overlapping sliver is still reported.
bool separate(const Vec *v,const Tri &a,const Tri &b,Vec normal){
 const Vec u[3]={v[a.a],v[a.b],v[a.c]},w[3]={v[b.a],v[b.b],v[b.c]};
 for(unsigned j=0;j<3;j++){
    const Vec lead=u[j], edge=u[(j+1)%3]-lead;
    const Vec side=unit(cross(normal,edge));
    float sign=dot(u[(j+2)%3]-lead,side);
    float extent=-1.e9f;
    for(auto q:w)extent=max(extent,dot(q-lead,side)*(sign<0?-1.f:1.f));
    if(extent<=1.e-7f)return true;
 }
 return false;
}
struct Count{int hits=0;int frame=-1;};
thread_local unsigned exclude=0xffffffff;
static void skip(const RTCFilterFunctionNArguments* args){
 if(exclude==0xffffffff)return;
 for(unsigned i=0;i<args->N;i++){
  if(args->valid[i]&&RTCHitN_primID(args->hit,args->N,i)/2==exclude)args->valid[i]=0;
 }
}
RTCRayHit pick(RTCScene scene,Vec p,Vec dir,float end,unsigned omit=RTC_INVALID_GEOMETRY_ID){
 RTCRayHit r;
 r.ray={p.x,p.y,p.z,.025f,dir.x,dir.y,dir.z,0.f,end,0xffffffffu,0u,0u};
 r.hit.geomID=RTC_INVALID_GEOMETRY_ID;
 exclude=omit;
 rtcIntersect1(scene,&r);
 return r;
}
int main(){
 unsigned param[3];
 if(fread(param,4,3,stdin)!=3)return 2;
 unsigned n=param[0],views=param[1],w=param[2],h=(w*9+8)/16;
 if(!n||n>3000000||w>4096||!views||views>1500)return 3;
 RTCDevice device=rtcNewDevice(nullptr);
 RTCScene scene=rtcNewScene(device);
 RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
 auto *v=(Vec*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(Vec),4*n);
 auto *tri=(Tri*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Tri),2*n);
 vector<Frame> frames(views);
 if(fread(v,sizeof(Vec),4*n,stdin)!=4*n||fread(frames.data(),sizeof(Frame),views,stdin)!=views)return 4;
 for(unsigned i=0;i<n;i++){tri[2*i]={i*4,i*4+1,i*4+2};tri[2*i+1]={i*4,i*4+2,i*4+3};}
 rtcSetGeometryIntersectFilterFunction(g,skip);
 rtcSetSceneFlags(scene,RTC_SCENE_FLAG_ROBUST);
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
 rtcCommitScene(scene);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)return 5;
 map<pair<unsigned,unsigned>,Count> totals;
 int64_t visible=0,tested=0,clashing=0;
 #pragma omp parallel reduction(+:visible,tested,clashing)
 {
  map<pair<unsigned,unsigned>,Count> local;
  #pragma omp for schedule(dynamic,1)
  for(unsigned frame=0;frame<views;frame++){
   Frame f=frames[frame];
   Vec d=unit(f.aim-f.eye),x=unit(cross(d,{0,1,0})),y=unit(cross(x,d));
   float k=tanf(f.fov*3.141592654f/360.f);
   for(unsigned j=0;j<h;j++)for(unsigned i=0;i<w;i++){
    Vec a=unit(d+(x*(2*i+1.137f-w)+y*(h-1.024f-2*j))*(k/h));
    auto u=pick(scene,f.eye,a,200.f);
    tested++;
    if(u.hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
    visible++;
    float r=u.ray.tfar;
    float tolerance=.000018f+.000002f*r;
    unsigned m=u.hit.primID/2;
    auto other=pick(scene,f.eye,a,r+tolerance,m);
    if(other.hit.geomID==RTC_INVALID_GEOMETRY_ID)continue;
    const auto b=other.hit;
    Vec p=unit({u.hit.Ng_x,u.hit.Ng_y,u.hit.Ng_z}),q=unit({b.Ng_x,b.Ng_y,b.Ng_z});
    // An edge at which two distinct planes meet is an ordinary joint.
    if(abs(dot(p,q))<.99999f)continue;
    Tri t1=tri[u.hit.primID],t2=tri[b.primID];
    if(separate(v,t1,t2,p)||separate(v,t2,t1,q))continue;
    unsigned l=b.primID/2;
    auto &t=local[minmax(m,l)];
    t.hits++;clashing++;
    if(t.frame<0)t.frame=frame;
   }
  }
  #pragma omp critical
  for(auto& p:local){
    auto& t=totals[p.first];
    t.hits+=p.second.hits;
    if(t.frame<0||t.frame>p.second.frame)t.frame=p.second.frame;
  }
 }
 printf("%lld %lld %lld\n",(long long)tested,(long long)visible,(long long)clashing);
 for(auto& p:totals)printf("%d %u %u %d\n",p.second.hits,p.first.first,p.first.second,p.second.frame);
 rtcReleaseScene(scene);rtcReleaseDevice(device);
}
