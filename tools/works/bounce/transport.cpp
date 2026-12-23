// Light transport for the moving-sun waterworks. Static geometry in
// metres is written by export.js. Geometry and light charts are shared
// with the client; no projection or screenshot enters the calculation.
// Each surface sample stores a compact visibility graph. Diffuse
// exchange is then a gather on that graph; angular sun bases and
// artificial lights travel at once with a single ray traversal.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cassert>
#include <cstdint>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>
#include <omp.h>
using namespace std;

namespace {
constexpr float pi=3.14159265359f;
constexpr unsigned none=0xffffffffu;
struct V {
 float x=0,y=0,z=0;
 V operator+(const V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(const V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(const V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator*(const float k)const{return {x*k,y*k,z*k};}
 V& operator+=(const V b){x+=b.x;y+=b.y;z+=b.z;return *this;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float norm(V a){return sqrtf(max(1.e-20f,dot(a,a)));}
V unit(V a){return a*(1.f/norm(a));}
V mix(V a,V b,float k){return a+(b-a)*k;}
float Y(V a){return a.x*.246f+a.y*.667f+a.z*.087f;}
float clamp01(float k){return clamp(k,0.f,1.f);}
unsigned scramble(unsigned a){
 a^=a>>16;a*=0x7feb352du;
 a^=a>>15;a*=0x846ca68bu;
 return a^(a>>16);
}
float rnd(unsigned x){return (scramble(x)>>8)*5.960464477539063e-8f;}
float frac(float x){return x-floorf(x);}
struct Material {
 V albedo;
 int x,y,w,h,turn,grid,round;
 float emission;
};
struct Vertex { V p,n; };
struct Form {
 Vertex q[4];
 Material m;
 V center;
 float area;
};
struct Lamp{V p;float radius,power,directivity;V radiance,axis;};
struct Transfer {
 V sky, sun, lamp;
 Transfer operator+(const Transfer b)const{return {sky+b.sky,sun+b.sun,lamp+b.lamp};}
 Transfer operator*(float k)const{return {sky*k,sun*k,lamp*k};}
 Transfer shade(V c)const{return {sky*c,sun*Y(c),lamp*c};}
 Transfer& operator+=(const Transfer b){sky+=b.sky;sun+=b.sun;lamp+=b.lamp;return *this;}
};
struct Receiver{
 V p,n;
 unsigned index;
};
struct Row{unsigned x,y,z;};
struct Entry{
 float pos[3];
};
RTCDevice device;
RTCScene scene;
int count,width,height,samples,lamps,iterations,bins;
float spacing;
vector<Form> form;
vector<Lamp> light;
vector<Receiver> surface;
vector<unsigned> indexMap;
unsigned startOfEquipment;
vector<Row> kit;
vector<Transfer> direct,previous,flux;
vector<unsigned> connections;
vector<float> localAO;
double epoch;
void report(const char* step){
 printf("%8.2fs  %s\n",omp_get_wtime()-epoch,step);
 fflush(stdout);
}
float readFloat(FILE* f){
 float a;if(fread(&a,sizeof(float),1,f)!=1)throw runtime_error("invalid geometry");return a;
}
V readV(FILE* f){float a=readFloat(f),b=readFloat(f),c=readFloat(f);return {a,b,c};}
int indexOf(const Material& m,int i,int j){
 return m.x+(m.turn?j:i)+(m.y+(m.turn?i:j))*width;
}
void readSource(const string& base){
 FILE* in=fopen((base+"/forms.bin").c_str(),"rb");
 if(!in)throw runtime_error("missing forms");
 if(int(readFloat(in))!=7925)throw runtime_error("incorrect format");
 count=readFloat(in);width=readFloat(in);height=readFloat(in);
 lamps=readFloat(in);spacing=readFloat(in);samples=readFloat(in);
 const int version=int(readFloat(in));
 if((version<1||version>3)||width>8192||height>8192||count<1)throw runtime_error("bad sheet");
 printf("%d faces, %dx%d sheet, %d receivers, %.1f samples/metre, %d lamps, %d threads\n",
 count,width,height,samples,spacing,lamps,omp_get_max_threads());
 form.resize(count);
 light.resize(lamps);
 device=rtcNewDevice(nullptr);scene=rtcNewScene(device);
 RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
 auto* xyz=(Entry*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(Entry),4*count);
 auto* indices=(Row*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Row),2*count);
 for(int k=0;k<count;k++){
   Form& f=form[k];
   const unsigned a=4*k;
   for(int i=0;i<4;i++){
     f.q[i]={readV(in),readV(in)};
     const V p=f.q[i].p;
     f.center+=p*.25f;
     xyz[a+i]={{p.x,p.y,p.z}};
   }
   f.area=norm(cross(f.q[1].p-f.q[0].p,f.q[2].p-f.q[0].p))*.5f+
          norm(cross(f.q[2].p-f.q[0].p,f.q[3].p-f.q[0].p))*.5f;
   indices[2*k]={a,a+1,a+2};indices[2*k+1]={a,a+2,a+3};
   auto& m=f.m;
   m.x=readFloat(in);m.y=readFloat(in);m.w=readFloat(in);m.h=readFloat(in);m.turn=readFloat(in);
   m.albedo=readV(in);m.emission=readFloat(in);readFloat(in);m.grid=readFloat(in);m.round=readFloat(in);
 }
 for(auto& e:light){
  e.p=readV(in);e.radius=readFloat(in);e.power=readFloat(in);e.directivity=readFloat(in);
  e.radiance=readV(in);readFloat(in);
  if(version>=3)e.axis=readV(in);
 }
 startOfEquipment=count;
 if(version>=2){
    startOfEquipment=(unsigned)readFloat(in);
    const unsigned faces=(unsigned)readFloat(in);
    // Reuse the per-vertex positions above as the actual indexed
    // triangles in the BVH. Degenerate receiver placeholders vanish.
    if(startOfEquipment>(unsigned)count||faces>2*((unsigned)count-startOfEquipment))throw runtime_error("indexed capacity");
    kit.resize(faces);
    for(unsigned k=0;k<faces;k++){
       const unsigned a=readFloat(in),b=readFloat(in),c=readFloat(in);
       if(max(a,max(b,c))>=(unsigned)count||min(a,min(b,c))<startOfEquipment)throw runtime_error("vertex index");
       kit[k]={a,b,c};
       indices[startOfEquipment*2+k]={a*4,b*4,c*4};
    }
 }
 if(getc(in)!=EOF)throw runtime_error("trailing geometry");
 fclose(in);
 rtcSetSceneBuildQuality(scene,RTC_BUILD_QUALITY_HIGH);
 rtcSetSceneFlags(scene,RTC_SCENE_FLAG_ROBUST);
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
 rtcCommitScene(scene);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw runtime_error("BVH setup");
}
float areaUV(int i,int w){
 // Keep the sample just inside the chart. The uniform spacing is
 // important: it must agree with WebGL's bilinear interpolation.
 if(w==1)return .5f;
 return (i+(i==0?.157f:i==w-1?-.157f:0.f))/(w-1);
}
void receivers(){
 indexMap.resize(width*height,none);
 surface.reserve(samples);
 for(int k=0;k<count;k++){
   const Form& f=form[k];
   const auto& m=f.m;
   for(int j=0;j<m.h;j++)for(int i=0;i<m.w;i++){
     const float u=areaUV(i,m.w),v=areaUV(j,m.h);
     V p=mix(mix(f.q[0].p,f.q[1].p,u),mix(f.q[3].p,f.q[2].p,u),v);
     V n=unit(mix(mix(f.q[0].n,f.q[1].n,u),mix(f.q[3].n,f.q[2].n,u),v));
     // A saddle-shaped patch can have its bilinear centre several
     // millimetres below the tessellated face. Deposit the sample on
     // the same diagonal the GPU renders.
     if(m.grid){
        p=mix(f.q[0].p,f.q[2].p,.5f);
        n=unit(f.q[0].n+f.q[2].n);
     }
     unsigned id=indexOf(m,i,j);
     if(id>=indexMap.size()||indexMap[id]!=none)throw runtime_error("repeat light receiver");
     indexMap[id]=surface.size();
     surface.push_back({p+n*.00113f,n,(unsigned)k});
   }
 }
 if((int)surface.size()!=samples)throw runtime_error("missing receivers");
 direct.resize(samples);previous.resize(samples);flux.resize(samples);
 localAO.resize(samples,1.f);
 const size_t pool=(size_t)bins*samples;
 if(pool>1176000000ull)throw runtime_error("visibility graph would exceed 4.4 GiB, reduce degree");
 connections.resize(pool,none);
}
RTCRay rayAt(V p,V d,float maxD){
 RTCRay r;
 r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;
 r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;
 r.tnear=.000083f;r.tfar=maxD;r.time=0;r.flags=0;r.mask=0xffffffffu;r.id=0;
 return r;
}
bool freePath(V p,V d,float maxD){
 RTCRay ray=rayAt(p,d,maxD);
 rtcOccluded1(scene,&ray);
 return ray.tfar>0;
}
V daylight(V d){
 float above=clamp01(d.y*8.f+.5f);
 // Skylight is colder than the low horizon of the reservoir.
 V lake={.093f,.108f,.105f};
 V sky=mix({.512f,.565f,.596f},{.306f,.483f,.804f},clamp01(d.y));
 return mix(lake,sky,above);
}
V keyAt(float h){
 float t=(h-12.5f)*pi/12;
 return unit({sinf(t),max(.14f,cosf(t)*.76f),-.48f});
}
float corridor(const Receiver& a,V dir){
 // Cosine irradiance on a surface in the sun. Only indirect
 // returns from this solution, the direct term moves in the game.
 float cs=dot(a.n,dir);
 if(cs<.0005f)return 0.f;
 return freePath(a.p,dir,129)?cs:0.f;
}
V electricAt(const Receiver& a,unsigned seed){
 V out;
 for(int i=0;i<lamps;i++){
   const auto& l=light[i];
   V d=l.p-a.p;
   float d2=dot(d,d);
   if(d2>l.power*201.f||d2<.0001f)continue;
   float t=sqrtf(d2);
   d=d*(1.f/t);
   float cosine=dot(a.n,d);
   if(cosine<=0.f)continue;
   float focus=1.f-l.directivity*(1.f-clamp01(d.y));
   if(dot(l.axis,l.axis)>.5f){
     const float t=clamp01((dot(d,l.axis)-.596f)*3.571429f);
     focus=1.f-l.directivity*(1.f-t*t*(3.f-2.f*t));
   }
   float strength=cosine*focus*l.power/(d2+2.f*l.radius*l.radius);
   if(strength<.0007f)continue;
   V q=unit(cross(d,abs(d.y)>.78f?V{1,0,0}:V{0,1,0}));
   V v=cross(d,q);
   float u=rnd(seed+i*97241u)*2.f*pi;
   float sz=l.radius*.755f;
   float lightHit=0;
   int S=strength>.021f?3:1;
   for(int j=0;j<S;j++){
     float phase=u+j*2.399963f;
     V pos=l.p+(q*cosf(phase)+v*sinf(phase))*sz;
     V r=pos-a.p;
     if(freePath(a.p,unit(r),max(.0002f,norm(r)-l.radius*1.036f)))lightHit+=1.f;
   }
   out+=l.radiance*(strength*lightHit/S);
 }
 return out;
}
unsigned nearest(unsigned primitive,float a,float b){
 if(primitive>=startOfEquipment*2){
   const Row v=kit[primitive-startOfEquipment*2];
   const unsigned which=a>1.f-a-b?(a>b?v.y:v.z):(b>1.f-a-b?v.z:v.x);
   return indexMap[indexOf(form[which].m,0,0)];
 }
 const Material& f=form[primitive/2].m;
 const float u=primitive&1?a:a+b;
 const float v=primitive&1?a+b:b;
 const int i=clamp((int)(u*(f.w-1)+.5f),0,f.w-1);
 const int j=clamp((int)(v*(f.h-1)+.5f),0,f.h-1);
 return indexMap[indexOf(f,i,j)];
}
void buildGraph(){
 const int range=4;
 V keys[range*3];
 for(int i=0;i<range;i++){
  float s=(i+.5f)/range-.5f;
  keys[i]=keyAt(8.761f+s*2.769f);
  keys[range+i]=keyAt(12.591f+s*2.976f);
  keys[range*2+i]=keyAt(16.146f+s*2.361f);
 }
 // One cosine Fibonacci lattice, independently rotated about every
 // receiver normal. The graph only stores links to neighbouring surfaces.
 vector<V> disk(bins);
 for(int k=0;k<bins;k++){
   float r=sqrtf((k+.5f)/bins),ang=2*pi*frac((k+.5f)*.61803399f);
   disk[k]={r*cosf(ang),r*sinf(ang),sqrtf(max(0.f,1.f-r*r))};
 }
 #pragma omp parallel for schedule(dynamic,64)
 for(int i=0;i<samples;i++){
   const auto& a=surface[i];
   const Form& f=form[a.index];
   unsigned seed=scramble((i+1)*5987u);
   V ut=unit(cross(a.n,fabs(a.n.z)<.68f?V{0,0,1}:V{0,1,0})),vt=cross(a.n,ut);
   float u=rnd(seed)*2*pi;
   V U=ut*cosf(u)+vt*sinf(u),Vv=vt*cosf(u)-ut*sinf(u);
   V sky;
   float occlusion=0;
   const size_t start=(size_t)i*bins;
   for(int j=0;j<bins;j++){
     V d=U*disk[j].x+Vv*disk[j].y+a.n*disk[j].z;
     RTCRayHit hit;
     hit.hit.geomID=RTC_INVALID_GEOMETRY_ID;
     hit.ray=rayAt(a.p,d,137.f);
     rtcIntersect1(scene,&hit);
     if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID){
       sky+=daylight(d);
     }else{
       const auto& h=hit.hit;
       const auto& r=hit.ray;
       if(r.tfar<.991f)occlusion+=(1.f-r.tfar)*(.978f-r.tfar*.797f);
       if((h.primID/2>=startOfEquipment||h.primID/2!=a.index)&&dot(d,{h.Ng_x,h.Ng_y,h.Ng_z})<0.f)
         connections[start+j]=nearest(h.primID,h.u,h.v);
     }
   }
   float su[3]={};
   for(int j=0;j<range*3;j++)su[j/range]+=corridor(a,keys[j]);
   V sun=V{su[0],su[1],su[2]}*(1.f/range);
   auto& t=direct[i];
   t.sky=sky*(1.f/bins);
   t.lamp=electricAt(a,seed);
   localAO[i]=clamp(1.f-.71f*occlusion/bins,.019f,1.f);
   previous[i]=(t+Transfer{V{},sun,V{}}).shade(f.m.albedo);
 }
}
// Filter only inside the same unbroken physical face. A neighbouring
// island can be a different material or the unlit side of a door.
void soften(vector<Transfer>& dst,vector<Transfer>& temp,int steps,float bias){
 for(int k=0;k<steps;k++){
  #pragma omp parallel for schedule(dynamic,24)
  for(int fi=0;fi<count;fi++){
    const Material& m=form[fi].m;
    const unsigned start=indexMap[indexOf(m,0,0)];
    int gap=1<<(k/2);
    int dx=k%2==0?gap:0,dy=k%2==1?gap:0,delta=dy*m.w+dx;
    for(int j=0;j<m.h;j++)for(int i=0;i<m.w;i++){
      unsigned n=start+j*m.w+i;
      const float ref=localAO[n];
      Transfer current=dst[n];
      float mass=1.f;
      auto add=[&](unsigned t) {
         const float k=clamp01(1.f-3.21f*fabs(ref-localAO[t]));
         float f=bias*k;
         mass+=f;
         current+=dst[t]*f;
      };
      if(i+dx<m.w&&j+dy<m.h)add(n+delta);
      if(i>=dx&&j>=dy)add(n-delta);
      temp[n]=current*(1.f/mass);
    }
  }
  dst.swap(temp);
 }
}
// Bilateral filter in cloth coordinates before compression. Keep
// opposing normals separate even in the depths of a tight fold.
void netLight(vector<Transfer>& tmp){
 for(int fi=0;fi<count;fi++){
   const auto& m=form[fi].m;
   if(!m.grid)continue;
   unsigned key=indexMap[indexOf(m,0,0)];
   auto n=surface[key].n;
   Transfer total{};
   float mass=0;
   auto sample=[&](int x,int y){
      if(y<0||y>=height)return none;
      unsigned at=indexMap[y*width+x];
      if(at==none||form[surface[at].index].m.grid!=m.grid)return none;
      return at;
   };
   // The sleeve closes around itself. Use the reserved disc field
   // as a period only for a tube. Grid indices are unique per cut.
   for(int t=-2;t<=2;t++){
     for(int x=max(0,m.x-2);x<=min(width-1,m.x+2);x++){
       unsigned at=sample(x,m.y+t);
       if(at==none&&m.round>1)at=sample(x,m.y+t+(t<0?m.round:-m.round));
       if(at==none)continue;
       float a=clamp01((dot(n,surface[at].n)-.22f)*1.282051f);
       float weight=a*expf(-.327f*((x-m.x)*(x-m.x)+t*t));
       mass+=weight;
       total+=direct[at]*weight;
     }
   }
   tmp[key]=mass>0.f?total*(1.f/mass):direct[key];
 }
 for(int fi=0;fi<count;fi++){
   const auto& m=form[fi].m;
   if(!m.grid)continue;
   unsigned key=indexMap[indexOf(m,0,0)];
   // Make the limiting value on the two sides of a closed seam
   // identical even where the bilinear filter clamps at its edge.
   direct[key]=tmp[key];
   if(m.round>1){
     for(int t:{-1,1}){
       int row=m.y+t*(m.round-1);
       if(row<0||row>=height)continue;
       unsigned at=indexMap[row*width+m.x];
       if(at!=none&&form[surface[at].index].m.grid==m.grid){
          direct[key]=(tmp[key]+tmp[at])*.5f;
          break;
       }
     }
   }
 }
}
// Adjacent bevels and end-caps are parameterised independently, so
// filtering solely in atlas coordinates leaves wedge-shaped bands on
// small smooth parts. Assemble a second graph across geometric seams.
// It is built after transport so disjoint pieces of a curved surface
// cannot transmit light through a wall during the diffuse exchange.
struct Rim {
 uint64_t key;
 unsigned sample,face;
};
uint64_t vertexKey(V p){
 // 62.5 micrometre cells, +/- 65.5 m in the local survey frame.
 auto quant=[](float x){
   int v=(int)roundf(x*16000.f);
   if(v<=-1048576||v>=1048576)throw runtime_error("seam key out of range");
   return uint64_t(v+1048576);
 };
 return (quant(p.x)<<42)|(quant(p.y)<<21)|quant(p.z);
}
void edgeLight(vector<Transfer>& tmp){
 vector<Rim> rims;
 rims.reserve(4*startOfEquipment+count-startOfEquipment);
 for(int k=0;k<count;k++){
    const auto& f=form[k];
    const auto& m=f.m;
    if(m.grid||m.emission>.0f)continue;
    const unsigned n=indexMap[indexOf(m,0,0)];
    if(m.round||k>=int(startOfEquipment)){
       rims.push_back({vertexKey(f.q[0].p),n,(unsigned)k});
       continue;
    }
    uint64_t seen[4];
    unsigned id[4];
    for(int j=0;j<4;j++){
       int u=(j==1||j==2)?m.w-1:0,v=j>1?m.h-1:0;
       const auto key=vertexKey(f.q[j].p);
       seen[j]=key;
       id[j]=n+u+v*m.w;
       bool other=false;
       for(int i=0;i<j;i++)if(seen[i]==key&&id[i]==id[j])other=true;
       if(!other)rims.push_back({key,id[j],(unsigned)k});
    }
 }
 sort(rims.begin(),rims.end(),[](const Rim& a,const Rim& b){
   return a.key==b.key?a.sample<b.sample:a.key<b.key;
 });
 vector<float> mass(samples,0.f);
 fill(tmp.begin(),tmp.end(),Transfer{});
 size_t bundles=0,joined=0,discs=0,worst=0;
 double step=0,after=0;
 vector<array<unsigned,2>> neighbours;
 for(size_t begin=0;begin<rims.size();){
   size_t end=begin+1;
   while(end<rims.size()&&rims[begin].key==rims[end].key)end++;
   const auto l=begin;
   begin=end;
   if(end-l<2)continue;
   bundles++;
   worst=max(worst,end-l);
   if(end-l>256)throw runtime_error("ambiguous seam");
   // On a printed subscriber disc all triangles meet at the eyelet
   // and the whole surface fits into one or two transport intervals.
   // Average real incident flux over it before compression. The moving
   // sun and its shadows are separate from these three diffuse banks.
   Transfer t{};
   unsigned total=0;
   for(size_t u=l;u<end;u++){
     auto p=rims[u];
     const auto& m=form[p.face].m;
     if(!m.round)continue;
     for(int i=0;i<m.w*m.h;i++){t+=direct[p.sample+i];total++;}
   }
   if(total){
     if(total<6)throw runtime_error("incomplete centre fan");
     t=t*(1.f/total);
     discs++;
     for(size_t u=l;u<end;u++){
       auto p=rims[u];
       const auto& m=form[p.face].m;
       if(m.round)for(int i=0;i<m.w*m.h;i++)direct[p.sample+i]=t;
     }
   }
   for(size_t u=l;u<end;u++){
     auto p=rims[u];
     if(form[p.face].m.round)continue;
     const auto& a=surface[p.sample];
     for(size_t v=u+1;v<end;v++){
       auto q=rims[v];
       if(p.face==q.face||form[q.face].m.round)continue;
       const auto& b=surface[q.sample];
       // Vertex normals identify the dihedral. A second limit on AO
       // prevents light from crossing the lip of a recess. Two charts
       // sharing a corner still need nearby actual sample locations.
       float cosine=dot(a.n,b.n);
       if(cosine<.884f)continue;
       V d=a.p-b.p;
       const float spatial=clamp01(1.f-dot(d,d)*638.f);
       float normal=clamp01((cosine-.884f)*9.5f);
       const float shell=clamp01(1.f-2.933f*fabs(localAO[p.sample]-localAO[q.sample]));
       const float weight=normal*normal*spatial*shell;
       if(weight<.021f)continue;
       mass[p.sample]+=weight;
       mass[q.sample]+=weight;
       tmp[p.sample]+=direct[q.sample]*weight;
       tmp[q.sample]+=direct[p.sample]*weight;
       if(weight>.681f){
         neighbours.push_back({p.sample,q.sample});
         step+=norm(direct[p.sample].sky-direct[q.sample].sky)+norm(direct[p.sample].lamp-direct[q.sample].lamp);
       }
       joined++;
     }
   }
 }
 int touched=0;
 for(int i=0;i<samples;i++)if(mass[i]>0.f){
    // A lone neighbour at equal confidence has the same weight as
    // the centre. Many neighbours must not wash out narrow details.
    float bias=max(1.f,mass[i]*.496f);
    direct[i]=(direct[i]*bias+tmp[i])*(1.f/(mass[i]+bias));
    touched++;
 }
 for(const auto& e:neighbours){
   const auto& a=direct[e[0]];
   const auto& b=direct[e[1]];
   after+=norm(a.sky-b.sky)+norm(a.lamp-b.lamp);
 }
 printf("seams: %zu groups, max %zu, %zu links, %d samples, %zu discs, %zu close pairs, residual %.5f -> %.5f\n",
    bundles,worst,joined,touched,discs,neighbours.size(),step/max<size_t>(1,neighbours.size()),after/max<size_t>(1,neighbours.size()));
 if(!joined||after>step)throw runtime_error("seam convergence");
}
void radiosity(){
 vector<Transfer> smooth(samples);
 // Keep the initial sharp sun visibility in the outgoing term. All
 // subsequent solutions contain only soft energy and can be filtered.
 vector<Transfer> indirect(samples);
 for(int pass=0;pass<iterations;pass++){
   #pragma omp parallel for schedule(static)
   for(int j=0;j<samples;j++){
     const unsigned* row=connections.data()+(size_t)j*bins;
     Transfer t;
     for(int k=0;k<bins;k++)if(row[k]!=none)t+=previous[row[k]];
     flux[j]=t*(1.f/bins);
   }
   soften(flux,smooth,2,.625f);
   #pragma omp parallel for schedule(static)
   for(int j=0;j<samples;j++){
      auto& f=form[surface[j].index];
      indirect[j]+=flux[j];
      previous[j]=flux[j].shade(f.m.albedo);
   }
   report(("diffuse exchange "+to_string(pass+1)).c_str());
 }
 for(int i=0;i<samples;i++)direct[i]+=indirect[i];
 // The direct sunlight itself is separate. Store ambient sky, three
 // solar energy bases and artificial light in their own compressed maps.
 soften(direct,smooth,4,.737f);
 for(int i=0;i<samples;i++)direct[i]=direct[i]*(.66f+.34f*localAO[i]);
 netLight(smooth);
 edgeLight(smooth);
}
unsigned char compress(float x){
 x=max(0.f,x);
 return (unsigned char)clamp((int)roundf(255*sqrtf(x/(x+.227f))),0,254);
}
void writeOut(const string& base){
 vector<unsigned char> out((size_t)width*height*3);
 for(int k=0;k<3;k++){
  double sum=0;
  float high=0;
  for(size_t i=0;i<indexMap.size();i++){
    auto j=indexMap[i];
    V value;
    if(j!=none){
      const auto& data=direct[j];
      value=k==0?data.sky:k==1?data.sun:data.lamp;
      high=max(high,Y(value));sum+=Y(value);
    }
    out[3*i]=compress(value.x);out[3*i+1]=compress(value.y);out[3*i+2]=compress(value.z);
  }
  printf("bank %d  mean %.5f peak %.4f\n",k,sum/samples,high);
  FILE* dest=fopen((base+"/bank"+to_string(k)+".rgb").c_str(),"wb");
  if(!dest||fwrite(out.data(),1,out.size(),dest)!=out.size())throw runtime_error("write light");
  fclose(dest);
 }
}
}
#ifndef WATERWORKS_BVH
int main(int argc,char** argv){
 if(argc<2)return 1;
 epoch=omp_get_wtime();
 bins=argc>=3?stoi(argv[2]):64;
 iterations=argc>=4?stoi(argv[3]):3;
 if(bins<1||bins>1024||iterations<1||iterations>16)return 2;
 readSource(argv[1]);report("accelerated");
 receivers();report("parameterised");
 buildGraph();report("visibility");
 rtcReleaseScene(scene);rtcReleaseDevice(device);
 radiosity();writeOut(argv[1]);report("finished");
}
#endif
