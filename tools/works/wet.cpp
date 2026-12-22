// Depth survey for the intake. Planimetric coordinates in metres, bed
// and rainfall in mm. Integrate neighbouring flows conservatively with a
// non-negative water column and explicitly open drains, then render the
// two weather endpoints and the previous high-water deposits.
#include <array>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cassert>
#include <vector>
using namespace std;
using u8 = uint8_t;
using U = uint32_t;
constexpr int w=704,h=1664,n=w*h,ppm=32;
constexpr float dx=1.f/ppm;
float clamp1(float x){return max(.0f,min(1.f,x));}
float mix(float a,float b,float f){return a+(b-a)*f;}
float ease(float t){t=clamp1(t);return (3-2*t)*t*t;}
float ss(float a,float b,float t){return ease((t-a)/(b-a));}
float sqr(float t){return t*t;}
float random2(int a,int b){
 U k=0x9e3779b9u+0x629e392au*U(a)+0xa113fc75u*U(b);
 k^=k>>16;k*=0x7feb352du;k^=k>>15;k*=0x846ca68bu;
 return float(k^(k>>16))*(1.f/4294967296.f);
}
float noise(float x,float y){
 int i=floor(x),j=floor(y);
 float u=ease(x-i),v=ease(y-j);
 return mix(mix(random2(i,j),random2(i+1,j),u),mix(random2(i,j+1),random2(i+1,j+1),u),v);
}
// One plane of the existing site survey, providing natural waviness of
// the course. No separate material or duplicate finish is shipped.
u8 rock[960*960*3];
float rolled(float x,float y){
 float X=960*(x-floor(x))-.5f,Y=960*(y-floor(y))-.5f;
 int i=floor(X),j=floor(Y);
 auto q=[](int a,int b){return float(rock[((a+960)%960+960*((b+960)%960))*3])/255;};
 return mix(mix(q(i,j),q(i+1,j),X-i),mix(q(i,j+1),q(i+1,j+1),X-i),Y-j);
}
struct Drop{float x,z,m;};
struct Cell{
 float bed,source,rain,hard,scale,pigment;
 bool solid,drain;
};
Cell land[n];
struct Basin{
 float depth[n],high[n],flow[n],tarnish[n],gain[n];
 void solve(bool rain){
  const float drizzle=rain?.933f:.728f;
  for(int i=w;i<n-w;i++){
   const auto& q=land[i];
   if(q.solid)continue;
   // Imperfectly level tiles. Some water is present before the
   // first pulse arrives, and some of the last tide has evaporated.
   depth[i]=max(.0f,drizzle+q.source*.458f-q.bed+q.rain*(rain?1.2f:0));
   high[i]=depth[i];
  }
  for(int tick=0;tick<430;tick++){
   for(int i=w;i<n-w;i++){
     auto& q=land[i];
     if(q.solid||depth[i]<.001f)continue;
     // Four downhill fluxes at once, each capped by the difference
     // in free-surface elevation and the full local water column.
     float h=depth[i]+q.bed,cap=depth[i]*.225f;
     for(int j:{i-1,i+1,i-w,i+w}){
       auto& u=land[j];
       if(u.solid)continue;
       float delta=h-u.bed-depth[j];
       if(delta<=0)continue;
       float out=min(cap,.184f*delta)*min(u.hard,q.hard);
       gain[i]-=out;gain[j]+=out;
       flow[i]+=out;
       tarnish[j]+=out*q.pigment;
     }
   }
   for(int i=w;i<n-w;i++){
     auto& q=land[i];
     if(q.solid)continue;
     float rainRate=rain?.00104f+q.rain*.0113f:.000179f;
     float loss=.000419f+.000341f*q.scale+.000331f*depth[i];
     if(q.drain)loss+=.23f*depth[i];
     float v=depth[i]+gain[i]+q.source*.0113f+rainRate-loss;
     gain[i]=0;
     depth[i]=max(.0f,v);
     high[i]=max(high[i],depth[i]);
   }
  }
 }
} dry,rain;
int main(){
 int count; assert(scanf("%d",&count)==1 && count>=1);
 vector<Drop> leaks(count);
 for(auto& leak:leaks)assert(scanf("%f %f %f",&leak.x,&leak.z,&leak.m)==3);
 assert(fread(rock,1,sizeof(rock),fopen("stone.rgb","rb"))==sizeof(rock));
 float init=0;int open=0;
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){
   int k=i+w*j;
   auto& p=land[k];
   float x=(i+.5f-w*.5f)*dx,z=(j+.5f-h*.5f)*dx;
   float a=abs(x),b=abs(z),d=abs(x-1.692f),tail=ss(4.391f,1.095f,d);
   float run=abs(remainder(z-4.8f,9.6f));
   bool base=x<-.602f&&x>-7.481f&&run<3.471f&&b<17.884f;
   p.solid=b>25.2f||a>10.8f||d<1.251f||base;
   if(p.solid)continue;
   open++;
   float pits=rolled(x*.094f+.321f,z*.134f+.546f);
   float macro=noise(x*.651f+14.45f,z*.661f+.767f);
   float wear=noise(4.853f*x-3.12f,4.953f*z+17.912f);
   float crack=noise(x*2.576f,z*2.576f);
   float head=.338f*macro+.048f+2.83f*(.303f-pits)+.162f*tail-.109f
      +tail*(ss(.391f,.731f,noise(x*.49f+2.1951f,z*.205f+2.1951f))*.159f-.027f)
      +.121f*(crack-.512f);
   init+=ss(.242f,.331f,head);
   float grain=noise(x*11.39f,z*11.39f);
   // The lowest course is by the drainage channel. The slightly
   // cambered aisle has worn down along two tracks of the work carts.
   float shallow=.137f*(wear-.5f)+.306f*(grain-.5f);
   float cart=ss(.321f,.072f,abs(abs(x-5.188f)-.687f));
   float bed=7.54f*(.304f-head)+shallow-.33f*cart;
   // Each drip has worn a hollow of its own, breaking up irregularly
   // as runoff spills into old ruts and broken pointing.
   float release=0,lick=0;
   for(auto q:leaks){
      float X=x-q.x,Z=z-q.z;
      if(abs(X)>3||abs(Z)>3)continue;
      float r=sqrt(X*X+Z*Z);
      float erosion=q.m*exp(-1.736f*(sqr(X*.887f)+sqr(Z*.719f)));
      lick+=erosion;
      float weight=ss(.201f,.027f,r);
      bed-=erosion*1.581f;
      bed=mix(bed,-1.06f+min(.0f,bed*.57f),weight);
      release+=q.m*(exp(-21.2f*r*r)*.416f+weight*3.491f);
   }
   float splash=tail*ss(1.207f,.084f,abs(remainder(z-4.8f-3.277f,9.6f)))*ss(3.131f,1.321f,d);
   if(abs(z-8.077f)<1.21f||abs(z+20.723f)<1.21f)splash=0;
   float wet=ss(22.26f,25.36f,b)*ss(z>0?4.533f:2.66f,.941f,abs(x-4.73f));
   wet+=ss(7.91f,10.81f,x)*ss(3.516f,.764f,abs(z+7.2f));
   float mortar=1-ss(.004f,.031f,min(abs(remainder(x,.5f)),abs(remainder(z,.5f))));
   float solids=.541f*wear+.317f*crack+.142f*grain;
   p.bed=bed-.356f*mortar-.81f*wet-.485f*splash;
   p.source=release+.19f*tail+.094f*lick+.531f*splash+.026f*wet;
   p.rain=wet;
   p.hard=clamp1(.434f+solids*.658f+.167f*mortar);
   p.scale=solids;
   p.pigment=clamp1(.067f+.681f*tail+.205f*wear+.421f*lick+.172f*cart);
   p.drain=(d<1.295f&&abs(remainder(z,2.4f))<.091f)||(wet>.8f&&(b>25.12f||x>10.726f));
 }
 fprintf(stderr,"Cells %d; prior coverage %.4f\n",open,init/open);
 dry.solve(false);rain.solve(true);
 auto byte=[](float f){return u8(255*clamp1(f)+.5f);};
 int total=0;
 float dryRatio=0,wetRatio=0,dryAisle=0,wetAisle=0;
 float vol=0;
 int volOpen=0;
 u8 out[3*n];
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){
   int k=i+j*w;
   float x=(i+.5f-w*.5f)*dx;
   auto& p=land[k];
   if(p.solid){out[3*k+0]=out[3*k+1]=out[3*k+2]=0;continue;}
   // The red and blue planes encode two water levels. The green
   // plane records minerals left at the shore and along flow paths.
   auto encode=[&](const Basin& b) {
      float vapor=ss(.317f,.0f,b.depth[k])*min(.381f,.068f*max(0.f,p.bed));
      return clamp1(.389f+.229f*b.depth[k]-vapor);
   };
   float r=encode(dry),b=max(r,encode(rain));
   float wetting=max(.0f,dry.high[k]-dry.depth[k]);
   float edge=ss(.031f,.371f,wetting)*ss(.517f,.0f,dry.depth[k]);
   float clay=1-exp(-.341f*dry.tarnish[k]);
   float ochre=clamp1((.411f*clay+.627f*edge)*(.589f+.647f*p.scale));
   out[3*k]=byte(r);
   out[3*k+1]=byte(ochre);
   out[3*k+2]=byte(b);
   float dr=ss(.428f,.558f,r),wt=ss(.428f,.558f,b);
   dryRatio+=dr;wetRatio+=wt;
   if(x>=3.08f&&x<=7.791f){total++;dryAisle+=dr;wetAisle+=wt;}
   vol+=dry.depth[k];
   volOpen+=dry.depth[k]>.025f;
 }
 fprintf(stderr,"Dry %.4f rainy %.4f; aisle dry %.4f rainy %.4f. %.2f L in %d pixels\n",dryRatio/open,wetRatio/open,dryAisle/total,wetAisle/total,vol/(ppm*ppm),volOpen);
 for(auto q:leaks){
   int i=int(q.x*ppm+w/2)+w*int(q.z*ppm+h/2);
   fprintf(stderr,"Weep %.2f %.2f dry %.4f storm %.4f\n",q.x,q.z,dry.depth[i],rain.depth[i]);
 }
 fwrite(out,1,sizeof(out),stdout);
}
