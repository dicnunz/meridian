// Hemispherical sky reach on each side of the polished panels.
// Measure distances at the physical scale of the screws and seating.
// Back faces are used on the folded metal covers and the sail loft.
#include <embree4/rtcore.h>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <vector>
#include <algorithm>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator*(float a)const{return {a*x,a*y,a*z};}
};
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V unit(V v){
 float r=sqrtf(v.x*v.x+v.y*v.y+v.z*v.z);
 return r>1.e-6f?v*(1/r):V{0,1,0};
}
int main(int argc,char **argv){
 unsigned n,t;
 if(fread(&n,4,1,stdin)!=1||fread(&t,4,1,stdin)!=1||n>250000||t>600000)return 3;
 int count=argc>1?atoi(argv[1]):120;
 if(count<4||count>4096)return 4;
 RTCDevice d=rtcNewDevice("threads=2");
 RTCScene scene=rtcNewScene(d);
 RTCGeometry geom=rtcNewGeometry(d,RTC_GEOMETRY_TYPE_TRIANGLE);
 V* positions=(V*)rtcSetNewGeometryBuffer(geom,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,n);
 auto* faces=rtcSetNewGeometryBuffer(geom,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,t);
 vector<V> normals(n);
 if(fread(positions,12,n,stdin)!=n||fread(normals.data(),12,n,stdin)!=n||fread(faces,12,t,stdin)!=t)return 5;
 rtcCommitGeometry(geom);
 rtcAttachGeometry(scene,geom);
 rtcCommitScene(scene);
 if(rtcGetDeviceError(d)!=RTC_ERROR_NONE)return 6;
 // A nonzero subject count selects the short-range glove transfer.
 // The rest of the mesh (rim, spokes, throttle) only occludes it.
 const unsigned skin=argc>2?atoi(argv[2]):0;
 if(skin>n)return 7;
 vector<uint8_t> values(skin?skin:2*n);
 vector<V> directions(count);
 for(int i=0;i<count;i++){
    const double a=2.399963229728653*i;
    float q=(i+.5f)/count,r=sqrtf(q);
    directions[i]={cosf(a)*r,sinf(a)*r,sqrtf(1-q)};
 }
 #pragma omp parallel for schedule(dynamic,384)
 for(unsigned j=0;j<(skin?skin:n);j++){
   V z=unit(normals[j]),x=unit(cross(z,fabs(z.y)>.8?V{1,0,0}:V{0,1,0})),y=cross(z,x);
   for(int u=0;u<(skin?1:2);u++){
     V a=z*(u?-1:1);
     V p=positions[j]+a*(skin?.000397f:.001281f);
     float denied=0;
     for(V k:directions){
        RTCRayHit q{};
        V dir=x*k.x+y*k.y+a*k.z;
        q.ray.org_x=p.x;q.ray.org_y=p.y;q.ray.org_z=p.z;
        q.ray.dir_x=dir.x;q.ray.dir_y=dir.y;q.ray.dir_z=dir.z;
        q.ray.tnear=skin?.000119f:.000327f;q.ray.tfar=skin?.161f:2.944f;
        q.ray.mask=0xffffffffu;
        q.hit.geomID=RTC_INVALID_GEOMETRY_ID;
        rtcIntersect1(scene,&q);
        if(q.hit.geomID!=RTC_INVALID_GEOMETRY_ID){
           float s=q.ray.tfar;
           if(skin)denied+=.637f/(1+18.832f*s)+.363f/(1+101.f*s);
           else denied+=.59f/(1+1.382f*s)+.41f/(1+18.316f*s);
        }
     }
     values[j+u*n]=uint8_t(roundf(255*(1.f-denied/count)));
   }
 }
 rtcReleaseGeometry(geom);
 rtcReleaseScene(scene);
 rtcReleaseDevice(d);
 return fwrite(values.data(),1,values.size(),stdout)!=values.size();
}
