// The drawing, BVH and barycentric addressing are shared with the
// diffuse solve. This pass retains directions instead of integrating
// them out. One layer of the atlas stores day and another lamp light.
#define WATERWORKS_BVH
#include "transport.cpp"
#include <numeric>
#include <array>

namespace {
constexpr int side=192,border=16,res=side-2*border;
constexpr int columns=8,levels=8,plane=side*columns,total=columns*levels;
constexpr float spacingZ=6.15f;
constexpr V site[columns]={
 {-8.427f,2.219f,0},{-2.809f,3.095f,0},{2.809f,2.511f,0},{8.427f,2.657f,0},
 {-3.879f,8.372f,0},{3.879f,7.204f,0},{-16.862f,2.258f,0},{-13.384f,1.820f,0}};
V position(int k){return site[k/8]+V{0,0,(k%8-3.5f)*spacingZ};}
RTCRayHit trace(V p,V d){
  RTCRayHit h;
  h.ray=rayAt(p,d,134.f);
  h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene,&h);
  return h;
}
float coverage(V p){
  constexpr int n=512;
  float mean=0,closed=0;
  for(int k=0;k<n;k++){
    const float a=2*pi*frac(.61803398875f*k),y=2.f*(k+.5f)/n-1.f,r=sqrtf(1.f-y*y);
    auto h=trace(p,{r*cosf(a),y,r*sinf(a)});
    float d=h.ray.tfar;
    mean+=clamp01(d*.415f);closed+=clamp01(1.f-d*2.f);
  }
  return (mean-closed)/n;
}
void test(){
  #pragma omp parallel for schedule(dynamic,1)
  for(int k=0;k<total;k++){
    V p=position(k);
    float real=coverage(p);
    printf("p%02d %7.3f %7.3f %7.3f : %7.4f\n",k,p.x,p.y,p.z,real);
  }
}
void findLocations(){
 #pragma omp parallel for schedule(dynamic,1)
 for(int i=0;i<8;i++){
    const V anchor=position(i*8);
    float best=-1,worst=0;V point;
    int weakest=-1;
    for(int y=(i<4?-6:i<6?-7:-3);y<=(i<4?8:i<6?12:4);y++)
     for(int x=-11;x<=11;x++){
       V p=anchor+V{x*.146f,y*.146f,0};
       if((i==6&&p.x>-14.869)||(i==7&&p.x<-14.021))continue;
       float sum=0,low=1;int at=-1;
       for(int z=0;z<8;z++){
         p.z=position(i*8+z).z;
         float s=coverage(p);sum+=s;
         if(s<low){low=s;at=z;}
       }
       const float score=low+.106f*sum-.00182f*(x*x+y*y);
       if(score>best){worst=low;weakest=at;best=score;point=p;}
     }
    printf("%d %.3f %.3f %.3f weakest %d %.3f\n",i,point.x,point.y,best,weakest,worst);
 }
}

using Pixel=array<unsigned char,3>;
vector<Pixel> bank[3];
void loadBanks(const string& dir){
  const size_t size=width*height;
  for(int j=0;j<3;j++){
    string path=dir+"/bank"+to_string(j)+".rgb";
    FILE* f=fopen(path.c_str(),"rb");
    bank[j].resize(size);
    if(!f||fread(bank[j].data(),3,size,f)!=size||getc(f)!=EOF)
       throw runtime_error("raw irradiance data incomplete for "+path);
    fclose(f);
  }
  // The saved banks are already stored with their chart addresses.
  indexMap.resize(size);
  iota(indexMap.begin(),indexMap.end(),0u);
}
V linear(const Pixel& p){
  const auto f=[](float v){
    float d=v*v/(255.f*255.f);
    return .227f*d/max(.021f,1-d);
  };
  return {f(p[0]),f(p[1]),f(p[2])};
}
V oct(float u,float v){
  // Fold reflected centres across the square, including the corners.
  // These 16 guard pixels occupy whole, aligned blocks in the mip chain.
  if(u>1.f){u=2.f-u;v=-v;}else if(u< -1.f){u=-2.f-u;v=-v;}
  if(v>1.f){v=2.f-v;u=-u;}else if(v< -1.f){v=-2.f-v;u=-u;}
  float y=1.f-abs(u)-abs(v);
  if(y<0){
    float a=1-abs(v),b=1-abs(u);
    u=copysignf(a,u);v=copysignf(b,v);
  }
  return unit({u,y,v});
}
struct Response{V day,night;};
Response observe(V p,V ray){
  auto rec=trace(p,ray);
  auto& h=rec.hit;
  if(h.geomID==RTC_INVALID_GEOMETRY_ID){
    // Reflect the bright openings with the room's occluders present.
    const float x=clamp01(ray.y*8.26f+.37f);
    V colour=daylight(ray)*mix({2.41f,2.21f,1.62f},{3.42f,3.05f,2.62f},x);
    return {colour,{0,0,0}};
  }
  unsigned id=h.primID/2;
  if(id>=startOfEquipment){
    const auto c=kit[h.primID-startOfEquipment*2];
    id=h.u>1.f-h.u-h.v?(h.u>h.v?c.y:c.z):(h.v>1.f-h.u-h.v?c.z:c.x);
  }
  const auto& m=form[id].m;
  unsigned src=nearest(h.primID,h.u,h.v);
  const V sky=linear(bank[0][src]),bounce=linear(bank[1][src]);
  const V lamps=linear(bank[2][src]);
  const float scatter=.345f*bounce.x+.31f*bounce.y+.345f*bounce.z;
  const float fade=.016f+.027f*clamp01(rec.ray.tfar*.17f);
  const V gas=lamps*m.albedo;
  const V bulb=m.albedo*V{4.987f,3.83f,2.993f}*m.emission;
  // Avoid reintroducing a static direction for the moving sun. Only
  // the relatively constant diffuse neighbourhood is represented.
  V arched=sky*V{1.16f,1.29f,1.52f}+V{4.56f,4.28f,3.77f}*scatter;
  V day=m.albedo*(arched+V{.042f,.04f,.034f})+V{.99f,1.01f,1.03f}*fade;
  return {day,gas+bulb+V{.005f,.003f,.002f}};
}
void survey(const string& base,int degree){
  vector<Pixel> image(2*plane*plane);
  const int rays=degree*degree;
  const float gain=1.f/rays;
  const auto px=[&](V v){
    v=v*gain;
    return Pixel{compress(v.x),compress(v.y),compress(v.z)};
  };
  #pragma omp parallel for schedule(dynamic,2)
  for(int row=0;row<total*side;row++){
   int probe=row/side,y=row%side;
   V origin=position(probe);
   for(int x=0;x<side;x++){
     const int dst=(probe/8*side+y)*plane+probe%8*side+x;
     Response sum{};
     for(int j=0;j<degree;j++)for(int i=0;i<degree;i++){
       float u=2.f*(x-border+(i+.5f)/degree)/res-1.f;
       float v=2.f*(y-border+(j+.5f)/degree)/res-1.f;
       auto r=observe(origin,oct(u,v));
       sum.day+=r.day;sum.night+=r.night;
     }
     image[dst]=px(sum.day);image[dst+plane*plane]=px(sum.night);
   }
  }
  FILE* raw=fopen((base+"/angular.rgb").c_str(),"wb");
  if(!raw||fwrite(image.data(),3,image.size(),raw)!=image.size())
    throw runtime_error("directional field write failed");
  fclose(raw);
  printf("%d stations, %dx%d, %d measured directions\n",total,plane,2*plane,total*side*side*rays);
}
}
int main(int argc,char** argv){
 if(argc<2)return 1;
 epoch=omp_get_wtime();
 readSource(argv[1]);report("accelerated");
 const string arg=argc>2?argv[2]:"2";
 if(arg=="--coverage"){test();}
 else if(arg=="--search"){findLocations();}
 else{
    int degree=stoi(arg);if(degree<1||degree>8)return 2;
    loadBanks(argv[1]);report("light banks");
    survey(argv[1],degree);report("angular field");
 }
 rtcReleaseScene(scene);rtcReleaseDevice(device);
}
