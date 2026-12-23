// Periodic self-shadow atlas for the moving forgings. Fit in phase,
// independent of the running speeds. No history or runtime samples
// from the previous frame, including on the silent press.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>
#include <cstdint>
#include <omp.h>
#include "machine.h"
using namespace std;
namespace {
constexpr float tau=6.28318530717958647692f;
struct Target{V p;float radius;};
struct Vertex{float motion;V p,n,toward;};
struct Pair{float a,b;};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V product(V a,V b){return {a.y*b.z-b.y*a.z,a.z*b.x-a.x*b.z,a.x*b.y-b.x*a.y};}
V unit(V a){return a*(1.f/max(.0000001f,a.norm()));}
struct Axis{
 V u,v,w;
 explicit Axis(V n){
   w=n;
   u=unit(product(w,fabs(n.y)<.867f?V{0,1,0}:V{1,0,0}));v=product(w,u);
 }
 V apply(V q)const{return u*q.x+v*q.y+w*q.z;}
};
RTCScene scene;
struct Probe{
 const V p,n;
 float ambient(const vector<V>& basis)const{
    const Axis axes(n);
    float total=0;
    for(V v:basis){
      const V d=axes.apply(v);
      RTCRayHit ray;
      ray.ray={p.x,p.y,p.z,.00043f,d.x,d.y,d.z,0.f,1.852f,0xffffffff,0,0};
      ray.hit.geomID=RTC_INVALID_GEOMETRY_ID;
      rtcIntersect1(scene,&ray);
      const float t=ray.ray.tfar;
      const float open=t/(.443f+t);
      total+=open*1.2392f;
    }
    return clamp(total/basis.size(),0.f,1.f);
 }
 float direct(Target lamp,unsigned rank)const{
    const V d=lamp.p-p;
    const float range=d.norm();
    if(dot(d,n)<-lamp.radius||range<.04f)return 0.f;
    const Axis axes(unit(d));
    const unsigned count=7;
    const float offset=.73532f*(rank%512);
    int lit=0;
    for(unsigned k=0;k<count;k++){
       const float a=2.399963f*k+offset;
       const float r=lamp.radius*.741f*sqrtf((k+.5f)/count);
       const V l=unit(d+axes.u*(cosf(a)*r)+axes.v*(sinf(a)*r));
       if(dot(n,l)<0.f)continue;
       RTCRay ray={p.x,p.y,p.z,.00064f,l.x,l.y,l.z,0.f,max(.00065f,range-1.279f*lamp.radius),0xffffffff,0,0};
       rtcOccluded1(scene,&ray);
       lit+=ray.tfar>0;
    }
    return float(lit)/count;
 }
};
struct Moments{
 float a=0,b=0,c=0,d=0,e=0;
 void add(float v,float u,float w){
    a+=v;
    b+=v*u;c+=v*w;d+=v*(u*u-w*w);e+=2.f*v*u*w;
 }
};
struct Value{
 Moments sky,first,last;
};
unsigned char encode(float v){return clamp(int(lroundf(v*200.f)+128),0,255);}
unsigned char plain(float v,float scale){return clamp(int(lroundf(v*scale)),0,int(scale));}
using Record=array<unsigned char,12>;
struct Surface{unsigned a,b,c;};
}
int main(){
 unsigned header[4];take(header,16);
 const unsigned vertices=header[0],triangles=header[1],steps=header[2],samples=header[3];
 if(!vertices||vertices>2000000||triangles>1800000||steps<6||steps>361||samples<8||samples>4096)return 1;
 Target lamps[2];take(lamps,sizeof(lamps));
 vector<Frame> poses(steps*7);take(poses.data(),poses.size()*sizeof(Frame));
 vector<Vertex> points(vertices);take(points.data(),points.size()*sizeof(Vertex));
 vector<Face> table(triangles);take(table.data(),table.size()*sizeof(Face));
 vector<Value> result(vertices);
 vector<V> angles(samples);
 for(unsigned k=0;k<samples;k++){
    const float a=2.399963f*k+.42641f,r=(k+.5f)/samples;
    angles[k]={sqrtf(r)*cosf(a),sqrtf(r)*sinf(a),sqrtf(1-r)};
 }
 const double start=omp_get_wtime();
 const auto device=rtcNewDevice(nullptr);
 scene=rtcNewScene(device);
 rtcSetSceneFlags(scene,RTC_SCENE_FLAG_DYNAMIC);
 auto g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
 auto faces=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),3*triangles);
 auto idx=(Surface*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Surface),triangles);
 for(unsigned k=0;k<triangles;k++)idx[k]={3*k,3*k+1,3*k+2};
 rtcAttachGeometry(scene,g);
 for(unsigned j=0;j<steps;j++){
    const Frame* f=poses.data()+j*7;
    for(unsigned k=0;k<triangles;k++){
       const auto& t=table[k];
       faces[k*3]=f[t.m].map(t.a);faces[k*3+1]=f[t.m].map(t.b);faces[k*3+2]=f[t.m].map(t.c);
    }
    if(j)rtcUpdateGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0);
    rtcCommitGeometry(g);rtcCommitScene(scene);
    if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)return 2;
    const float phi=tau*j/steps,u=cosf(phi),v=sinf(phi);
    #pragma omp parallel for schedule(dynamic,64)
    for(unsigned k=0;k<vertices;k++){
       const auto& q=points[k];
       const auto& m=f[int(q.motion)];
       const V n=unit(m.rotate(q.n));
       // Draw slightly toward the open face to avoid starting rays
       // exactly on the other side of a crease or inside a cap screw.
       const V p=m.map(q.p+q.toward*min(.142f,.0037f/max(.0001f,q.toward.norm())))+n*.00046f;
       Probe b={p,n};
       result[k].sky.add(b.ambient(angles),u,v);
       result[k].first.add(b.direct(lamps[0],k>>2),u,v);
       result[k].last.add(b.direct(lamps[1],k>>2),u,v);
    }
    if((j+1)%8==0||j+1==steps)fprintf(stderr,"%d/%d poses at %.2fs\n",j+1,steps,omp_get_wtime()-start);
 }
 rtcReleaseGeometry(g);rtcReleaseScene(scene);rtcReleaseDevice(device);
 vector<Record> output;
 double avg=0,left=0,right=0,swing=0;
 int active=0,shadow=0;
 for(const Value& v:result){
    Record r;
    const float norm=1.f/steps;
    r[0]=plain(v.sky.a*norm,255.f);
    r[1]=encode(1.86f*v.sky.b*norm);r[2]=encode(1.86f*v.sky.c*norm);
    r[3]=plain(v.first.a*norm,15.f)+16u*plain(v.last.a*norm,15.f);
    auto fit=[&](const Moments& m,int i){
       r[i]=encode(1.83f*norm*m.b);r[i+1]=encode(1.83f*norm*m.c);
       r[i+2]=encode(1.39f*norm*m.d);r[i+3]=encode(1.39f*norm*m.e);
    };
    fit(v.first,4);fit(v.last,8);output.push_back(r);
    avg+=v.sky.a*norm;
    swing+=1.86f*hypotf(v.sky.b,v.sky.c)*norm;
    left+=v.first.a*norm;right+=v.last.a*norm;
    active+=hypotf(v.first.b,v.first.c)+hypotf(v.last.b,v.last.c)>.076f*steps;
    shadow+=v.sky.a<steps*.328f;
 }
 if(fwrite(output.data(),sizeof(Record),output.size(),stdout)!=output.size())return 3;
 fprintf(stderr,"%llu ambient rays, open %.3f swing %.3f lamps %.3f %.3f, %d sleeves in deep shade %d in changing lamplight\n",
   1ull*vertices*steps*samples,avg/vertices,swing/vertices,left/vertices,right/vertices,shadow,active);
}
