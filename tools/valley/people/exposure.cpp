// Cosine-weighted accessibility and the two tangent components of
// the unblocked hemisphere. Units are metres. Thin hair ribbons share
// their exact cutout mask with the game and transmit a little light.
// The two eye spheres and moving lid roots participate in the solve.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <stdexcept>
#include <vector>
#include <string_view>
#include <omp.h>
using namespace std;

struct V {
  float x,y,z;
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator*(float m)const{return {x*m,y*m,z*m};}
};
struct UV { float x,y; };
struct F { unsigned a,b,c; };
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1.f/sqrtf(max(1.e-18f,a.x*a.x+a.y*a.y+a.z*a.z)));}
template<typename T> void readAll(FILE*f,T*a,size_t n){
 if(fread(a,sizeof(T),n,f)!=n)throw runtime_error("Unexpected end of file");
}
static unsigned char alpha[2048][2048];
struct Character {
  vector<V> points,normals;
  vector<UV> uv;
  vector<unsigned> kind;
  vector<F> faces;
  RTCScene scene=nullptr;
  float visibility(V p,V w,float limit) const {
    RTCRayHit h{};
    h.ray.org_x=p.x;h.ray.org_y=p.y;h.ray.org_z=p.z;
    h.ray.dir_x=w.x;h.ray.dir_y=w.y;h.ray.dir_z=w.z;
    h.ray.tnear=.000091f;
    h.ray.mask=~0u;
    float transmit=1, light=0;
    // Trace past holes in the alpha mask, accumulating attenuation
    // for partially covered layers between the skin and the sky.
    for(int i=0;i<10;++i) {
      h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
      h.ray.tfar=limit;
      rtcIntersect1(scene,&h);
      if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)return light+transmit;
      auto [a,b,c]=faces[h.hit.primID];
      float t=h.ray.tfar/limit, opacity=1;
      unsigned m=kind[a];
      if(m==10)opacity=.714f;
      if(m==11||m==12||m==13){
        auto interp=[&](float p,float q,float r){
          return clamp(int(2048.f*(p+h.hit.u*(q-p)+h.hit.v*(r-p))),0,2047);
        };
        int x=interp(uv[a].x,uv[b].x,uv[c].x);
        int y=2047-interp(uv[a].y,uv[b].y,uv[c].y);
        float cover=alpha[y][x]/255.f;
        opacity=m==11?.852f:m==13?.311f:.467f;
        opacity*=clamp(2.31f*(cover-.176f),0.f,1.f);
      }
      light+=transmit*opacity*t*(1.675f-.675f*t);
      transmit*=1-opacity;
      if(transmit<.006f)return light;
      h.ray.tnear=h.ray.tfar+.000037f;
    }
    return light+transmit*.217f;
  }
  void init(FILE *input,RTCDevice device) {
    unsigned n,m;
    readAll(input,&n,1); readAll(input,&m,1);
    points.resize(n);normals.resize(n);uv.resize(n);kind.resize(n);
    vector<F> triangles(m);
    readAll(input,points.data(),n);readAll(input,normals.data(),n);
    readAll(input,uv.data(),n);readAll(input,kind.data(),n);
    readAll(input,triangles.data(),m);
    for(F f:triangles) {
       // Glasses and hats vary between costumes. Only sample
       // characteristic geometry which stays with the resident.
       unsigned k=kind[f.a];
       if(k!=5&&k!=4&&k!=6)faces.push_back(f);
    }
    scene=rtcNewScene(device);
    RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    V* xyz=(V*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),n);
    F* idx=(F*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(F),faces.size());
    copy(points.begin(),points.end(),xyz);copy(faces.begin(),faces.end(),idx);
    rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
    rtcSetSceneBuildQuality(scene,RTC_BUILD_QUALITY_HIGH);
    rtcCommitScene(scene);
    if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw runtime_error("Bad mesh");
  }
  ~Character(){if(scene)rtcReleaseScene(scene);}
  array<float,3> moments(unsigned i,const vector<V>&rays,float sign,float extent)const {
    const V n=norm(normals[i]);
    const V t=norm(cross(n,abs(n.y)<.926f?V{0,1,0}:V{1,0,0})),u=cross(n,t);
    const V p=points[i]+n*(sign*.000113f);
    float a=0,b=0,c=0;
    for(auto q:rays) {
      float v=visibility(p,t*q.x+u*q.y+n*(q.z*sign),extent);
      a+=v; b+=q.x*v; c+=q.y*v;
    }
    float m=1.f/rays.size();
    return {a*m,b*m,c*m};
  }
  // Distance-weighted local visibility. Garment layers are opaque
  // and the active portion of the cut is always first in the buffer.
  void fabric(FILE *out,unsigned n,const vector<V>&rays,bool hide=false) const {
    assert(n>0&&n<=points.size());
    vector<unsigned char> result(n);
    double sum=0;
    #pragma omp parallel for schedule(dynamic,128) reduction(+:sum)
    for (unsigned i=0;i<n;++i){
       float extent=hide?(kind[i]==20?.327f:.192f):(kind[i]==16?.069f:.118f);
       auto a=moments(i,rays,1,extent);
       if(hide&&(kind[i]==22||kind[i]==23)){
         // The flat fibres receive light from either side.
         auto b=moments(i,rays,-1,extent);
         if(a[0]<b[0])a=b;
       }
       float light=clamp(a[0],0.f,1.f);
       result[i]=static_cast<unsigned char>(lroundf(light*255.f));
       sum+=light;
    }
    fwrite(result.data(),1,n,out);
    fprintf(stderr," %u/%.3f",n,sum/n);
  }
  void measure(FILE *out,unsigned which,const vector<V>&rays)const {
    vector<int> indices;
    for(unsigned i=0; i<kind.size(); ++i) if(kind[i]==which)indices.push_back(i);
    vector<uint16_t> result(indices.size());
    double sum=0;
    #pragma omp parallel for schedule(dynamic,128) reduction(+:sum)
    for(unsigned k=0;k<indices.size();++k){
      unsigned i=indices[k];
      bool fibre=which>=10;
      float extent=which==8?.047f:fibre?.055f:.128f;
      auto a=moments(i,rays,1,extent);
      if(fibre){
        auto b=moments(i,rays,-1,extent);
        if(a[0]<b[0])a=b;
      }
      sum+=a[0];
      auto moment=[](float v){return 16+int(roundf(clamp(v*69.f,-15.f,15.f)));};
      result[k]=int(roundf(clamp(a[0],0.f,1.f)*63.f)) | (moment(a[1])<<6)|(moment(a[2])<<11);
    }
    uint16_t m=result.size();assert(size_t(m)==result.size());
    fwrite(&m,2,1,out);
    if(m){
      fwrite(result.data(),2,m,out);
      fprintf(stderr," %u:%u/%.3f",which,m,sum/m);
    }
  }
};
int main(int argc,char **argv){
  const bool textiles=argc==5&&string_view(argv[4])=="--cloth";
  const bool hide=argc==5&&string_view(argv[4])=="--coats";
  assert(argc==4||textiles||hide);
  FILE *in=fopen(argv[1],"rb"),*out=fopen(argv[2],"wb");
  assert(in&&out);
  if(!textiles&&!hide)readAll(in,alpha,2048);
  int n=stoi(argv[3]);
  assert(n>=16&&n<=8192);
  vector<V> rays;
  for(int i=0;i<n;++i){
    float r=(i+.5f)/n,theta=2.39996323f*i;
    rays.push_back({sqrtf(r)*cosf(theta),sqrtf(r)*sinf(theta),sqrtf(1.f-r)});
  }
  RTCDevice device=rtcNewDevice(nullptr);
  for(unsigned k=0;k<(hide?21u:textiles?24u:48u);++k){
    Character skull;
    unsigned level,id;
    readAll(in,&level,1);readAll(in,&id,1);
    if(textiles||hide)assert(id==k);else assert(level==2-k/24&&id==k%24);
    skull.init(in,device);
    if(textiles||hide){
      fprintf(stderr,"pattern %02u",id);
      skull.fabric(out,level,rays,hide);
      fprintf(stderr,"\n");
      continue;
    }
    fprintf(stderr,"%u.%02u",level,id);
    for(unsigned kind:{9,8,11,12,13,10})skull.measure(out,kind,rays);
    fprintf(stderr,"\n");
  }
  assert(fgetc(in)==EOF);
  rtcReleaseDevice(device);
  fclose(in);
  fclose(out);
}
