// Microrelief for the quarry flags. All work positions are in millimetres.
// Rasterise a branching fracture network and local losses to the joint
// shoulders. Filter a physical depth first, then derive the slopes. This
// keeps discontinuities in the chipped lip, occlusion and parallax aligned.
#include <array>
#include <algorithm>
#include <cstdint>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
namespace {
constexpr int w=960,n=w/4,gutter=8,core=n-2*gutter,aa=4,hi=core*aa;
constexpr float dx=500.f/hi,ds=500.f/core,pi=3.14159265359f;
uint8_t image[w*w*3];
struct P {
 float x,y;
 P operator+(P b)const{return{x+b.x,y+b.y};}
 P operator-(P b)const{return{x-b.x,y-b.y};}
 P operator*(float f)const{return{x*f,y*f};}
 float dot(P b)const{return x*b.x+y*b.y;}
 float length()const{return sqrtf(dot(*this));}
 P side()const{return{-y,x};}
};
P dir(float theta){return{cosf(theta),sinf(theta)};}
uint32_t seed=0x72719d;
float u(){
 seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
 return float(seed>>8)/16777216;
}
float rnd(float lo,float high){return lo+(high-lo)*u();}
float normal(){const float a=u(),b=u();return a+b+u()-1.5f;}
float sat(float t){return clamp(t,0.f,1.f);}
float smooth(float k){k=sat(k);return k*k*(3-2*k);}
float mix(float a,float b,float t){return a+(b-a)*t;}
float field(int x,int y){
 uint32_t k=uint32_t(x)*0x77481cb9u+uint32_t(y)*0x471acf15u;
 k^=k>>16;k*=0x85ebca6bu;k^=k>>15;k*=0xc2b2ae35u;k^=k>>16;
 return (k>>8)/16777216.f;
}
float noise(P p){
 int x=floorf(p.x),y=floorf(p.y);
 const float a=smooth(p.x-x),b=smooth(p.y-y);
 return mix(mix(field(x,y),field(x+1,y),a),mix(field(x,y+1),field(x+1,y+1),a),b);
}
float depth[hi*hi],filtered[core*core];
float height(P p){return depth[clamp(int(p.x/dx),0,hi-1)+hi*clamp(int(p.y/dx),0,hi-1)];}
int lo(float a){return max(0,(int)floorf(a/dx-.5f));}
int stop(float b){return min(hi,(int)ceilf(b/dx+.5f));}
int impactCount=0,splits=0;
void fragment(P c,float theta,float a,float b,float d,bool blunt=false){
 const P v=dir(theta),q=v.side();
 P id{rnd(-500,500),rnd(-500,500)};
 const float m=1.57f*max(a,b);
 const int y1=stop(c.y+m),x1=stop(c.x+m),x0=lo(c.x-m);
 const float rough=rnd(.052f,.227f);
 for(int y=lo(c.y-m);y<y1;y++){
   for(int x=x0;x<x1;x++){
     const P p=P{(x+.5f)*dx,(y+.5f)*dx}-c;
     const float s=p.dot(v)/a,t=p.dot(q)/b;
     float ax=abs(s),ay=abs(t);
     float r=max(ax+.197f*ay,max(ay+.267f*ax,(ax+ay)*.739f));
     if(r>1.5f)continue;
     const float hum=1.39f*(noise(p*(2.41f/m)+id)-.5f)
       +.85f*(noise(p*(5.71f/m)+id)-.5f)+.74f*(noise(p*.494f+id)-.5f);
     r+=rough*hum;
     float edge=smooth((1-r)*(blunt?3.67f:2.23f));
     float sharp=1-.27f*s-.136f*t;
     float h=d*edge*sharp;
     float& loss=depth[x+hi*y];
     loss=max(loss,h);
   }
 }
 impactCount++;
}
// A crack releases strain at a fork. Recursively break the remaining
// segments into facets, down to the scale of an inclusion in the clay.
void gouge(P a,P b,float l,float w0,float w1,float d){
 if(l>2.152f){
   const float u=rnd(.35f,.65f);
   P m=a+(b-a)*u+(b-a).side()*(normal()*(l>12?.109f:.139f));
   float r=max(.194f,mix(w0,w1,u)*rnd(.681f,1.32f));
   gouge(a,m,l*u,w0,r,d*rnd(.953f,1.021f));
   gouge(m,b,l*(1-u),r,w1,d*rnd(.943f,1.041f));
   if(l>6&&l<16&&u>.611f){
     float span=(w0+w1)*rnd(.351f,1.621f);
     fragment(m,atan2f(b.y-a.y,b.x-a.x),span,.393f*span,d*rnd(.355f,.795f));
   }
   return;
 }
 const float span=max(w0,w1)*1.71f+.43f;
 int x0=lo(min(a.x,b.x)-span),x1=stop(max(a.x,b.x)+span);
 int y0=lo(min(a.y,b.y)-span),y1=stop(max(a.y,b.y)+span);
 P v=b-a;
 const float m=1/max(.000001f,v.dot(v));
 for(int y=y0;y<y1;y++){
   for(int x=x0;x<x1;x++){
     P q=P{(x+.5f)*dx,(y+.5f)*dx}-a;
     float along=sat(q.dot(v)*m);
     float r=(q-v*along).length();
     float j=r/max(.198f,mix(w0,w1,along));
     if(j>1.55f)continue;
     float h=(.88f*smooth(1.16f*(.884f-j))+.12f*smooth(1.55f-j))*d;
     float& loss=depth[x+hi*y];
     loss=max(loss,h);
   }
 }
}
void fracture(P start,float theta,float span,float r,float d,int generations){
 P a=start;
 float angle=theta;
 float until=rnd(span*.14f,span*.53f);
 for(float z=0;z<span;){
   const float distance=rnd(7.9f,33.1f);
   float kink=.287f*normal();
   if(u()>.918f)kink+=normal()*.847f;
   angle=angle*.726f+.274f*theta+kink;
   P end=a+dir(angle)*distance;
   const float t=sat(z/span),tip=.36f+.64f*(1-t*t);
   float width=r*rnd(.693f,1.239f)*tip;
   gouge(a,end,distance,width,width*rnd(.561f,1.044f),d*(.436f+.564f*tip));
   if(generations>0&&z>until){
     float deflection=rnd(.524f,1.43f);
     float q=angle+deflection*(u()>.5f?-1:1);
     fracture(a,q,rnd(.163f,.617f)*(span-z),width*.71f,d*.684f,generations-1);
     until+=rnd(76,219);
     splits++;
   }
   z+=distance;a=end;
   if(a.x<-5||a.y<-5||a.x>505||a.y>505)break;
 }
}
void chip(P p,float a,float span,float dip){
 fragment(p,a,span,.76f*span,dip,true);
 int count=int(rnd(5,12));
 for(int i=0;i<count;i++){
   float length=rnd(.62f,1.11f);
   const P q=p+dir(rnd(0,2*pi))*length*span;
   const float h=rnd(.122f,.491f)*span;
   const float depth=dip*rnd(.23f,.91f);
   fragment(q,rnd(0,pi),h,.68f*h,depth);
 }
}
float tex(int x,int y){return filtered[clamp(x,0,core-1)+clamp(y,0,core-1)*core];}
uint8_t pack(float x){return uint8_t(roundf(255*sat(x)));}
void fire(int id){
 fill_n(depth,hi*hi,0.f);
 float severity=(id%4)*.217f+.37f;
 int family=id/4;
 // Discrete handling damage at the corners, and chips along the
 // exposed lip where heavy loads are rolled across a proud flag.
 for(int i=0;i<4;i++){
   P c={float(i&1)*500,float(i>>1)*500};
   if(u()<severity*.617f){
     const float d=rnd(5,11),r=rnd(6,45)*severity;
     chip(c,rnd(-pi,pi),r,d);
   }
   for(int j=0;j<int(6+11*severity);j++){
     float t=rnd(0,500);
     float len=rnd(2.16f,14.91f);
     float s=len*rnd(.416f,1.18f)*severity;
     P p=i%2?P{t,c.y}:P{c.x,t};
     const float d=rnd(2,8)*severity;
     fragment(p,i%2?0:pi*.5f,s,s*rnd(.217f,.897f),d);
   }
 }
 if(family==0){
   // Triangular breaks at the end of a thermal cycle.
   const P corner={0,0};
   const P a={0,rnd(42,183)},b={rnd(61,166),0};
   gouge(a,b,(b-a).length(),3.1f*severity,4.f*severity,11.4f);
   if(id==3)chip(corner,1.04f,63.f,8.f);
 }else if(family==1){
   const P p={rnd(27,417),.431f};
   const float len=rnd(276,658);
   fracture(p,rnd(.843f,2.116f),len,3.116f*severity,11.8f,2);
 }else if(family==2){
   P p={rnd(74,416),rnd(41,372)};
   const float drop=rnd(4,9.8f),radius=rnd(4.9f,13.2f);
   chip(p,rnd(0,pi),radius,drop);
   const float phase=rnd(0,pi);
   int arms=int(rnd(3,6));
   for(int i=0;i<arms;i++){
     const float d=rnd(8.6f,13.4f),r=rnd(1.69f,3.77f)*severity,len=rnd(97,376)*severity;
     fracture(p,phase+2*pi*(i+rnd(-.21f,.21f))/arms,len,r,d,1);
   }
 }else{
   // Bedding loss through repeated wetting. Full through-fractures
   // are rare here. The surface releases irregular scales instead.
   const P a={rnd(17,369),rnd(173,341)};
   int group=int(8+severity*22);
   for(int i=0;i<group;i++){
     P p=a+P{normal()*118,normal()*44};
     float r=rnd(3,21)*severity;
     const float d=rnd(3.31f,8.73f),width=r*rnd(.24f,.82f);
     fragment(p,rnd(-.89f,.43f),r,width,d,true);
   }
 }
 // Scours and pin holes. Keep some substantially intact surface on
 // every tile. A second layer of chips follows weakened aggregate.
 for(int k=0;k<84;k++){
   P p={rnd(0,500),rnd(0,500)};
   float f=rnd(.849f,3.71f)*severity;
   const float d=rnd(2.72f,6.32f),r=f*rnd(.283f,.938f);
   fragment(p,rnd(0,pi),f,r,d);
 }
 for(int k=0;k<19011;k++){
   P p={rnd(0,500),rnd(0,500)};
   if(height(p)<.73f||height(p)>6.3f)continue;
   const float radius=rnd(.764f,2.85f);
   float distance=rnd(1,1.9f);
   p=p+dir(rnd(0,pi*2))*radius*distance;
   const float d=rnd(.64f,4.21f),width=radius*rnd(.531f,.87f);
   fragment(p,rnd(-pi,pi),radius,width,d);
 }
 int eroded=0;
 for(int y=0;y<core;y++)for(int x=0;x<core;x++){
   float z=0;
   for(int j=0;j<aa;j++)for(int i=0;i<aa;i++){
     const int a=x*aa+i,b=y*aa+j;
     float loss=depth[a+b*hi];
     if(loss>.1f){
       float grain=.467f*noise({a*.422f,b*.422f})+.533f*noise({a*.148f,b*.148f})-.5f;
       loss*=1+.343f*grain;
     }
     z+=loss;
   }
   // Even the slopes at the deepest missing corner must follow
   // the stored 12 mm relief rather than an unrepresentable depth.
   filtered[x+y*core]=min(12.f,z/(aa*aa));
   if(z>.43f*aa*aa)eroded++;
 }
 for(int y=0;y<n;y++)for(int x=0;x<n;x++){
    const int a=clamp(x-gutter,0,core-1),b=clamp(y-gutter,0,core-1);
    const float t=tex(a,b),s=(tex(a+1,b)-tex(a-1,b))/(2*ds),r=(tex(a,b+1)-tex(a,b-1))/(2*ds);
    const float q=.494f/sqrtf(1+s*s+r*r);
    int ofs=3*((id%4)*n+x+((id/4)*n+y)*w);
    image[ofs]=pack(.501961f+q*s);
    image[ofs+1]=pack(.501961f+q*r);
    image[ofs+2]=pack(t/12.f);
 }
 fprintf(stderr,"%2d %5d / %d  %.4f\n",id,eroded,core*core,double(eroded)/(core*core));
}
}
int main(){
 for(int i=0;i<16;i++)fire(i);
 fprintf(stderr,"splits=%d grain=%d\n",splits,impactCount);
 return fwrite(image,1,sizeof image,stdout)==sizeof image?0:1;
}
