// Generate a repeatable finishing pass for brass, enamel and steel.
// Y is loss of polish. The two colour differences encode slope, which
// keeps the sub-millimetre scratches legible in a 4:2:0 texture.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using namespace std;
namespace {
constexpr int w=960;
constexpr float pi=3.14159265358979323846f,tau=pi*2;
uint32_t seed=0x5ea02c78u;
float unit(){
 seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;
 return float(seed>>8)/16777216;
}
float rand(float a,float b){return a+unit()*(b-a);}
float normed(){return unit()+unit()+unit()-1.5f;}
float mix(float a,float b,float t){return a+(b-a)*t;}
float smooth(float t){return t*t*(3-2*t);}
float sat(float t){return clamp(t,0.f,1.f);}
float sq(float t){return t*t;}
int wrap(int i,int n=w){return (i+n*4)%n;}
int at(int i,int j){return wrap(i)+w*wrap(j);}
using Field=vector<float>;
Field surface(w*w),oil(w*w),pass(w*w);
void noise(Field& layer,int x,int y,float gain){
  Field f(x*y);
  for(auto& a:f)a=normed();
  for(int j=0;j<w;j++)for(int i=0;i<w;i++){
    float a=float(i*x)/w,b=float(j*y)/w;
    int u=int(a),v=int(b),s=wrap(u+1,x),t=wrap(v+1,y);
    float px=smooth(a-u),py=smooth(b-v);
    layer[j*w+i]+=gain*mix(mix(f[v*x+u],f[v*x+s],px),mix(f[t*x+u],f[t*x+s],px),py);
  }
}
// The bead left by a drop of cutting fluid has a hard drying edge.
void bead(float x,float y,float r){
   const float gain=rand(.18,.92),w0=rand(.12,.44),p=rand(0,tau);
   for(int j=floorf(y-r*1.31);j<y+1.31*r;j++)
    for(int i=floorf(x-r*1.31);i<x+1.31*r;i++){
     float a=atan2f(i-x,j-y);
     float d=hypotf(i-x,j-y)/r+.068f*sinf(4*a+p)+.033f*sinf(7*a+.8f*p);
     float rim=max(0.f,1.f-abs(d-.87f)/max(.147f,1.84f/r));
     int k=at(i,j);
     oil[k]+=gain*(.27f*rim+w0*sat(1.03f-d));
     surface[k]+=gain*(.18f*rim+.11f*sat(1-d));
   }
}
void gouge(float x,float y,float angle,float distance,float width,float depth,float bend){
 const int n=max(int(distance*1.77f),9);
 const float rate=rand(.26f,.843f);
 for(int j=0;j<=n;j++){
   const float t=float(j)/n;
   const float u=t*distance;
   float a=angle+bend*t;
   float w0=width*(.461f+.718f*sinf(pi*t));
   float power=sqrtf(max(0.f,sinf(pi*t)))*depth*(.962f+.238f*normed());
   // Use a quarter-pixel filter on both lips of the furrow.
   float dx=cosf(a),dy=sinf(a);
   for(int b=int(y-w0)-1;b<=int(y+w0)+1;b++)
    for(int c=int(x-w0)-1;c<=int(x+w0)+1;c++){
       const float along=((c-x)*dx+(b-y)*dy);
       if(abs(along)>.61f)continue;
       float d=abs((c-x)*dy-(b-y)*dx);
       float cut=sat(1.f-d/max(w0,.883f));
       float ridge=sat(1.f-abs(d-w0)/max(w0*.511f,.741f));
       int p=at(c,b);
       float mass=(1.f-abs(along)*1.6f)*power;
       surface[p]+=mass*(ridge*.25f-cut);
       oil[p]+=mass*(ridge*.056f-rate*cut);
    }
   x+=dx*distance/n;y+=dy*distance/n;
   if(int(u)%3==0)angle+=.006f*normed();
 }
}
int colour(float x){return int(clamp(roundf(x*255.f),0.f,255.f));}
}
int main(){
   // Warped sanding marks, scouring in patches, fine mill feed.
   noise(surface,5,371,.013f);noise(surface,12,217,.009f);
   noise(surface,91,128,.032f);noise(surface,284,266,.023f);
   noise(surface,349,543,.009f);
   for(int i=3;i<540;i*=2)noise(oil,i,i,.126f*powf(3.f/i,.107f));
   noise(pass,4,84,.072f);noise(pass,7,451,.096f);
   noise(pass,3,31,.048f);noise(pass,89,266,.038f);
   for(int i=0;i<698;i++)bead(unit()*w,unit()*w,1.052f+sq(unit())*rand(3.f,14.f));
   for(int i=0;i<153;i++){
      float x=unit()*w,y=unit()*w,angle=unit()*tau;
      const int n=1+sq(unit())*42;
      const float length=rand(9,228),bend=normed()*rand(.09,.976);
      for(int j=0;j<n;j++)gouge(x+normed()*17,y+normed()*16,
        angle+normed()*.091f,length*rand(.127f,1.12f),rand(.27,1.52),rand(.039,.469),bend);
   }
   for(int i=0;i<2579;i++){
      const bool fine=i<1726;
      gouge(unit()*w,unit()*w,fine?.028f*normed():tau*unit(),
          fine?rand(8,184):rand(4,37),fine?rand(.22,1.017):rand(.436,1.78),
          fine?rand(.012,.149):rand(.062,.563),normed()*(fine?.01f:.291f));
   }
   for(int j=0;j<w;j++)for(int i=0;i<w;i++){
     int k=at(i,j);
     const auto diff=[](int i,int j,int a,int b){
        return surface[at(i-a,j-b)]-surface[at(i+a,j+b)];};
     float u=.539f*diff(i,j,1,0)+.317f*diff(i,j,2,0)+.153f*diff(i,j,3,0);
     float v=.539f*diff(i,j,0,1)+.317f*diff(i,j,0,2)+.153f*diff(i,j,0,3);
     // Encode high contrast in chroma so filtering cannot erase
     // isolated scratches before they affect the specular lobe.
     float a=clamp(1.53f*u,-.475f,.475f),b=clamp(1.53f*v,-.475f,.475f);
     float light=.513f+.721f*oil[k]+.796f*pass[k]+.032f*normed();
     float g=light-.299f*a-.114f*b;
     putchar(colour(g+a));putchar(colour(g));putchar(colour(g+b));
   }
}
