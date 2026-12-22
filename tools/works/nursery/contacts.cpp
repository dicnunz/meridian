// Evaluate contacts using the actual deformed mesh committed by the
// WebGL vertex program. Probe edges from BOTH surfaces. The coverage
// mask may remove small parts of the geometry at render time.
#include <embree4/rtcore.h>
#include <omp.h>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <array>
#include <algorithm>
using namespace std;

struct Vec {float x,y,z;};
struct Tri {unsigned a,b,c;};
struct Blade {Vec p;float len;Vec x;float w;Vec dir;float fall;Vec tint;float id;};
static constexpr unsigned N=165;
thread_local unsigned excludeBlade=~0u;
static void skip(const RTCFilterFunctionNArguments* args){
 if(excludeBlade==~0u)return;
 for(unsigned i=0;i<args->N;i++){
   if(!args->valid[i])continue;
   unsigned id=RTCHitN_primID(args->hit,args->N,i)/256;
   if(id==excludeBlade)args->valid[i]=0;
 }
}
static unsigned pick(RTCScene scene,Vec a,Vec b,unsigned mask){
 RTCRayHit r{};
 r.ray={a.x,a.y,a.z,.000001f,b.x-a.x,b.y-a.y,b.z-a.z,0.f,.999999f,mask,0u,0u};
 r.hit.geomID=RTC_INVALID_GEOMETRY_ID;
 rtcIntersect1(scene,&r);
 return r.hit.geomID==RTC_INVALID_GEOMETRY_ID?~0u:r.hit.primID;
}
template<class T>vector<T>readVec(unsigned n){
 vector<T> v(n);
 if(fread(v.data(),sizeof(T),n,stdin)!=n)abort();
 return v;
}
static RTCDevice dev;
void load(RTCScene scene,vector<Vec>& v, int which) {
 bool blades=which==2;
 auto geometry=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);
 rtcSetGeometryMask(geometry,1u<<which);
 rtcSetSharedGeometryBuffer(geometry,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,v.data(),0,sizeof(Vec),v.size()-1);
 size_t n=(v.size()-1)/(blades?N:4);
 auto *indices=(Tri*)rtcSetNewGeometryBuffer(geometry,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Tri),n*(blades?256:2));
 for(unsigned j=0;j<n;j++){
    if(!blades){
       unsigned i=j*4;
       indices[2*j]={i,i+1,i+2};indices[2*j+1]={i,i+2,i+3};
       continue;
    }
    for(unsigned y=0;y<32;y++)for(unsigned x=0;x<4;x++){
       unsigned k=256*j+2*(y*4+x),a=j*N+y*5+x;
       indices[k]={a,a+1,a+6};
       indices[k+1]={a+6,a+5,a};
    }
 }
 if(blades)rtcSetGeometryIntersectFilterFunction(geometry,skip);
 rtcCommitGeometry(geometry);rtcAttachGeometryByID(scene,geometry,which);rtcReleaseGeometry(geometry);
}

int main(int argc,char**argv){
 auto h=readVec<unsigned>(4);
 unsigned n=h[0];
 auto flowers=readVec<Vec>(4*h[2]),hardware=readVec<Vec>(4*h[3]);
 flowers.push_back({});hardware.push_back({});
 auto labels=readVec<Blade>(n);
 auto size=[](const Blade &b){return int(b.id)<26;};
 vector<unsigned> rank(n),source;
 vector<array<uint8_t,3>> touches(n);
 for(unsigned i=0;i<n;i++){
    if(size(labels[i])){rank[i]=source.size();source.push_back(i);}
    else rank[i]=~0u;
 }
 dev=rtcNewDevice("threads=4");
 RTCScene staticMesh=rtcNewScene(dev);
 load(staticMesh,flowers,0);
 load(staticMesh,hardware,1);
 rtcCommitScene(staticMesh);

 for(unsigned pose=0;pose<h[1];pose++){
    auto all=readVec<Vec>(N*n);
    vector<Vec> crowns;
    for(auto i:source)crowns.insert(crowns.end(),all.begin()+N*i,all.begin()+N*(i+1));
    crowns.push_back({});
    RTCScene curved=rtcNewScene(dev);
    load(curved,crowns,2);
    rtcCommitScene(curved);
    if(rtcGetDeviceError(dev)!=RTC_ERROR_NONE)return 4;
    #pragma omp parallel for schedule(dynamic,8)
    for(unsigned i=0;i<n;i++){
       const auto v=all.data()+i*N;
       excludeBlade=rank[i];
       auto &f=touches[i];
       for(int k=0;k<3;k++){
         if(f[k])continue;
         const auto check=[&](Vec a,Vec b){return pick(k==2?curved:staticMesh,a,b,1u<<k)!=~0u;};
         for(int j=0;j<int(N);j++){
            if((j%5<4&&check(v[j],v[j+1]))||(j<160&&check(v[j],v[j+5]))||(j%5<4&&j<160&&check(v[j],v[j+6]))){
               f[k]=pose+1;break;
            }
         }
       }
    }
    // Cross-check the second direction for the broad crowns.
    excludeBlade=~0u;
    for(unsigned k=0;k<=1;k++){
       auto &v=k==0?flowers:hardware;
       for(unsigned i=0;i<v.size()-1;i+=4){
          for(auto pair:array<array<int,2>,5>{{{0,1},{1,2},{2,3},{3,0},{0,2}}}){
             auto hit=pick(curved,v[i+pair[0]],v[i+pair[1]],4u);
             if(hit!=~0u)touches[source[hit/256]][k]=pose+1;
          }
       }
    }
    rtcReleaseScene(curved);
 }
 rtcReleaseScene(staticMesh);rtcReleaseDevice(dev);
 for(int j=1;j>=0;j--){
    printf("%s ",j?"crown":"pinna");
    int total=0;
    for(unsigned i=0;i<n;i++)if(size(labels[i])==j)total++;
    printf("%d",total);
    for(int k=0;k<3;k++){
       unsigned count=0;
       for(unsigned i=0;i<n;i++)if(size(labels[i])==j&&touches[i][k]){
           auto &b=labels[i];
           count++;
           if(argc>1&&(j||count<4))fprintf(stderr,"%s #%u at %.3f %.3f %.3f  id %.3f  pose %u  hit %d\n",argv[1],i,b.p.x,b.p.y,b.p.z,b.id,touches[i][k]-1,k);
       }
       printf(" %s %u",k==0?"flowers":k==1?"vessels":"crowns",count);
    }
    puts("");
 }
}
