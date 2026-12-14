// Orthographic material and relief plates for Bellwether's windows.
// Build with tools/town/tiles.js. Requires a C++20 compiler and libwebp.
// Coordinates are metres from the middle of the bay at floor level.
#include <vector>
#include <string>
#include <fstream>
#include <cstdint>
#include <algorithm>
#include <cmath>
#include <iostream>
#include <cstdio>
#include <omp.h>
using namespace std;
extern "C" size_t WebPEncodeRGB(const uint8_t*,int,int,int,float,uint8_t**);
extern "C" void WebPFree(void*);
using Byte = uint8_t;
constexpr float pi=3.14159265f;
inline float sq(float x){return x*x;}
inline float sat(float x){return max(.0f,min(x,1.f));}
inline float frac(float x){return x-floorf(x);}
inline float tooth(float x){return abs(frac(x+.5f)-.5f);}
inline float radial(float x,float y){return sqrtf(x*x+y*y);}
inline float randomAt(int a,int b,int n){
 uint32_t v=uint32_t(a)*1597334677u ^ uint32_t(b)*3812015801u ^ (uint32_t)n;
 v=(v^(v>>16))*0x7feb352du;v=(v^(v>>15))*0x846ca68bu;
 return float(v^(v>>16))*(1.f/4294967296.f);
}
struct Order{ int wall;float r,l,h,a;int style,nx,ny,kind; };
struct Sample {
 float z=0,wall=.98f,trim=0,pane=0;
 void put(float d,float r,float g=0,float b=0){z=d;wall=r;trim=g;pane=b;}
 void tint(float f){wall*=f;trim*=f;pane*=f;}
};
struct Draw:Sample {
 float x,y,u;
 Order q;
 int i;
 void masonry(){
   switch(q.wall){
     case 0:{
       // Stretcher bond, with headers on every fifth course.
       const float v=y*12.5f;int j=(int)floorf(v);
       const float s=(x+1.6f)*4.0625f*(j%5?1:2)+.5f*(j&1);
       const float t=min(tooth(s)*(j%5?.24615f:.123077f),tooth(v)*.08f);
       float r=randomAt(int(floorf(s)),j,i+90);
       const float d=sat((t-.00349f)*249);
       const float a=1.f-d;
       put((d-1.f)*.0085f+(r-.5f)*.00378f,(.818f+.315f*r)*d+.463f*a,.429f*a);
       break;
     }
     case 1:{
       float v=y*2.8125f;int j=(int)floorf(v);
       float s=(x+1.6f)*3.125f/4.f+.5f*(j&1);
       float t=min(tooth(s)*1.28f,tooth(v)*.355556f);
       float r=randomAt(int(floorf(s)),j,i+412);
       float k=sat((t-.0021f)*74);
       put((k-1)*.017f+(r-.5f)*.0041f,(.927f+.124f*r)*(.64f+.36f*k));
       break;
     }
     case 2:put(0,1.f);break;
     case 3:{
       float s=(x+1.6f)*2.5f;
       float d=tooth(s)*.4f;
       put(d<.016f?.012f:0,d<.005f?.48f:d<.025f?1.04f:.881f);
       break;
     }
     case 4:{
       float v=frac(y*5.625f);
       put(.018f*(1.f-v),(.925f+.091f*randomAt(i,int(floorf(y*5.625f)),71))*(1.f-.37f*v*v*v*v));
       break;
     }
     case 5:{
       float s=(x+1.6f)*5.f;
       float d=tooth(s)*.2f;
       put(d<.02f?.024f:0, (.917f+.086f*randomAt(i,int(floorf(s)),154))*(d<.02f?1.12f:.923f));
       break;
     }
   }
 }
 void mould(float offset,float axis,bool metal=false){
   float k=max(.0f,sinf(axis*pi));
   float d=offset+.014f*k+.0048f*cosf(4*pi*axis);
   float p=axis<.11f?.73f:axis<.213f?1.056f:axis<.311f?.644f:.926f;
   if(metal)put(d,.047f,.214f*p);
   else put(d,.064f,.918f*p);
 }
 void block(float cx,float cy,float w,float h,float z,float r,float g,float bevel=.008f){
   float left=.5f*w-abs(cx-x),up=.5f*h-abs(cy-y);
   if(left>=0&&up>=0){
      float edge=sat(min(left,up)/bevel);
      put(z-(1-edge)*bevel,r,g);
   }
 }
 void band(float cy,float h,float z,float r,float g){
   if(abs(y-cy)<h*.5f)put(z,r,g);
 }
 void frieze(){
   if(q.kind==1||q.kind==2||q.kind==6||q.kind==7){
     band(.096f,.161f,.043f,q.wall?.25f:.774f,q.wall?.653f:.023f);
     band(.143f,.038f,.082f,.051f,.93f);
     band(.029f,.034f,.086f,.125f,.92f);
     band(3.15f,.107f,.059f,.097f,.862f);
   }
   if(q.kind==2||q.kind==6){
     float a=tooth((x+1.6f)*8.75f);
     band(3.119f,.041f,.104f,.052f,.971f);
     if(a<.29f)band(3.054f,.096f,.091f,.081f,.893f);
   }
   if(q.kind==3||q.kind==7||q.kind==9){
     float d=1.6f-u;
     if(d<.201f&&q.kind==9){
       float t=cosf(d/.04f*2.f*pi);
       put(.049f+.011f*t,.747f+.189f*t,.038f);
     }else if(d<.17f&&q.kind==7){
       float t=abs(.086f-d);
       put(.114f+.023f*sat(1.f-t/.073f),.123f,.847f);
       if(y<.33f||y>2.613f)put(.171f,.114f,.813f);
       for(float a:{.116f,.153f,.324f,2.635f,2.71f,3.068f})band(a,.036f,.213f,.091f,.934f);
     }else if(d<.091f&&q.kind==3){
       float k=sat((.091f-d)*99.f);
       put(.067f*k,.851f,.046f);
       if(q.wall==3&&d<.049f)put(.186f,.23f,.461f);
     }
   }
   if(q.kind==10||q.kind==11){
     band(2.711f,.452f,.079f,.231f,.141f);
     band(2.729f,.269f,.087f,.083f,.179f);
     for(float a:{2.526f,2.895f,2.952f})band(a,.033f,.116f,.209f,.536f);
     band(3.043f,.116f,.193f,.063f,.942f);
   }
 }
 void lintel(float a,float b,bool arch){
   float t=max(a,b);
   bool arc=arch&&a<.0f&&y>q.h-q.a;
   if(arch)t=b;
   float w=(q.style==1||q.style==3||q.style==7)?.178f:q.style==2?.213f:q.style==8?.114f:q.style==9?.142f:.073f;
   if(q.style==4)w=.063f;
   if(t>=.0f&&t<w) {
      float k=t/w;
      if(q.style==2){
        float h=(y>q.h-q.a&&q.a>0)?tooth(atan2f(x,y-q.h+q.a)*11.14f)*.122f:y>q.h?tooth(x*10.291f)*.097f:tooth(y*12.5f)*.08f;
        float h1=sat(h*146.f);
        float d=.029f+.0132f*h1-.019f*sat((k-.897f)*10.f);
        put(d,.831f*h1+.102f,.469f*(1-h1)+.042f);
      }else if(q.style==8){
        float t=cosf(k*6.0f*pi);
        put(.044f+.021f*t,.068f,.617f+.14f*t);
      }else if(q.style==3){
        float h=y>q.h-q.a&&q.a>0?tooth(atan2f(x,y-q.h+q.a)*5.763f):tooth(y*6.25f);
        float e=radial(k-.5f,(h-.251f)*1.36f);
        put(.061f+.01f*cosf(k*4*pi)+.028f*sat(1.f-e*4.f),.084f,e<.119f?.571f:.899f);
      }else if(q.style==5||q.style==7){
        put(.053f+.011f*cosf(k*pi),.055f,.891f);
      }else{
        mould(q.style==9?.097f:.046f,k,q.style==4||q.style==6||q.style==10);
      }
      if(q.style==1&&y>q.h-q.a&&abs(x)<.096f+.174f*t)put(.143f,.083f,.96f);
      if(q.style==1&&u>q.r&&y<q.h-q.a&&tooth((y-q.l)*2.82f)<.023f)tint(.729f);
   }
   if(y<q.l&&y>q.l-.143f&&u<q.r+w+.068f&&q.l>.151f){
       put(.086f,.121f,.757f);
       band(q.l-.044f,.069f,.168f,.072f,.918f);
       band(q.l-.101f,.023f,.139f,.164f,.739f);
   }
   if(q.kind==6){
     float h=q.h+.231f-.138f*u;
     if(y>q.h+.087f&&u<q.r+.224f){
       band(h,.117f,.148f,.119f,.819f);
       band(h+.055f,.027f,.192f,.063f,.923f);
       band(q.h+.121f,.038f,.137f,.083f,.794f);
     }
   }
   if(q.kind==4&&u>q.r+w+.017f&&u<q.r+w+.472f&&y>q.l-.012f&&y<q.h){
      float k=u-q.r-w-.017f,v=y-q.l;
      bool ed=k<.062f||k>.393f||min(v,q.h-y)<.086f||abs(v-.871f)<.042f;
      put(ed?.096f:.061f+.016f*frac(v*21.611f),ed?.237f:.096f,ed?.137f:.104f);
      if(abs(k-.052f)<.039f&&min(v,q.h-y)<.173f)put(.141f,.06f,.082f);
   }
 }
 void casement(float side,float up,bool arch){
   bool light=q.style==5||q.style==7;
   bool door=q.kind==11||q.kind==12||q.kind==14;
   float edge=max(side,up);
   float base=q.style==4?-.063f:q.style==9?-.155f:-.163f;
   float wood=light?.85f:q.style==9?.183f:.109f;
   put(base,0,0,1);
   const float mid=q.h-q.a;
   const float dx=q.r*2/q.nx;
   float xx=x+q.r;
   float xbar=tooth(xx/dx)*dx;
   float dy=(mid-q.l)/q.ny;
   float ybar=tooth((y-q.l)/dy)*dy;
   float thick=q.nx<=3?.023f:.014f;
   if(arch){
     float r=y-mid;
     xbar=tooth(atan2f(x,r)*7.f/pi)*radial(x,r)*pi/7;
     ybar=abs(radial(x,r*q.r/q.a)-q.r*.359f);
     thick=.014f;
   }
   bool transom=q.kind==8||q.kind==10||q.kind==11||q.kind==12||q.kind==14;
   if(transom&&!arch){
     float t=mid-.396f;
     ybar=abs(y-t);
     if(y>t)xbar=tooth(xx*2.652f)*.377f;
   }
   float crown=min(ybar,xbar);
   if(q.a>.0f)crown=min(crown,abs(y-mid)*.736f);
   if(crown<thick+.013f)put(base+.044f,.061f,.085f);
   if(crown<thick)put(base+.065f,.042f,wood);
   if(crown<.0085f)put(base+.073f,.051f,wood+.127f);
   if(edge>-.083f)put(base+.046f,.027f,.086f);
   if(edge>-.069f)mould(-.097f,(edge+.069f)/.069f,!light);
   if(edge>-.014f)put(-.021f,.144f,.189f);
   if(door&&y<mid-.384f){
     float t=abs(y-(q.l+.254f));
     if(y<q.l+.431f)put(base+.061f,.054f,.142f);
     if(t<.094f&&u<q.r-.121f)put(base+.064f,.165f,.259f);
     if(q.kind==12&&y<q.l+1.393f){
        float a=tooth(xx/q.r);
        float b=tooth((y-q.l)/.657f);
        put(base+.078f,.178f,.209f);
        if(a>.108f&&b>.114f)put(base+.044f+.021f*cosf(min(a,b)*12),.097f,.187f);
        if(abs(y-q.l-.868f)<.048f&&u<.199f)put(base+.116f,.182f,.541f);
     }
     float h=(q.kind==12?q.r*.756f:.109f);
     if(abs(u-h)<.032f&&abs(y-1.146f)<.302f){
       put(.056f,.119f,.672f);
     }
   }
   if(q.kind==13){
     float h=frac(y*(i==5?19.5f:8.1f));
     if(edge<-.031f)put(base+.027f*h,.102f+.159f*h,.091f+.164f*h);
     if(i!=5&&abs(y-1.357f)<.127f&&abs(x)<1.219f&&tooth(x*1.271f)>.072f)put(base-.061f,0,0,1.f);
   }
 }
 Sample operator()(float xx,float yy,Order m,int id){
    x=xx;y=yy;u=abs(x);q=m;i=id;
    masonry();frieze();
    if(q.r<=0)return *this;
    float side=u-q.r;
    float up=max(q.l-y,y-q.h);
    bool arch=q.a>.0001f&&y>q.h-q.a;
    if(arch){
       float t=y-q.h+q.a;
       float r=.5f*(sq(q.r)/q.a+q.a);
       up=radial(x,t+r-q.a)-r;
    }
    lintel(side,up,arch);
    if(side<0&&up<0)casement(side,up,arch);
    if(q.kind==5){
       float r=tooth(x*8.71f);
       if(y>.284f&&y<1.022f&&r<.108f&&u<q.r+.141f)put(.172f,.061f,.08f);
       if(u<q.r+.19f){
          band(1.073f,.056f,.213f,.152f,.164f);
          band(1.004f,.028f,.189f,.079f,.132f);
          band(.378f,.028f,.189f,.068f,.132f);
       }
    }
    return *this;
 }
};
struct Canvas{
 int w,h;
 vector<Byte> pixels;
 Canvas(int x,int y):w(x),h(y),pixels(x*y*3){}
 void plot(int x,int y,float r,float g,float b){
    int i=(y*w+x)*3;
    pixels[i]=roundf(255*sat(r)); pixels[i+1]=roundf(255*sat(g));pixels[i+2]=roundf(255*sat(b));
 }
 void write(string file,float quality){
    uint8_t* out;size_t len=WebPEncodeRGB(pixels.data(),w,h,w*3,quality,&out);
    ofstream f(file,ios::binary);
    f.write((char*)out,len);
    WebPFree(out);
    cout<<file<<" "<<w<<"x"<<h<<" "<<len<<endl;
 }
};
int main(int argc,char** argv){
 string root=argv[1];
 int n=atoi(argv[2]);
 int padding=n/32;
 int inner=n-2*padding;
 vector<Order> all;
 Order q;
 ifstream in(root+"/bay.txt");
 while(in>>q.wall>>q.r>>q.l>>q.h>>q.a>>q.style>>q.nx>>q.ny>>q.kind)all.push_back(q);
 if(all.size()!=48||n%32||n<96)return 7;
 Canvas height(n*8,n*6), detail(n*8,n*6), normals(n*8,n*6), overview(n*8,n*6);
 float step=3.2f/inner;
 #pragma omp parallel for schedule(dynamic,1) num_threads(3)
 for(int id=0;id<48;id++){
    vector<Sample> atlas(n*n);
    for(int y=0;y<n;y++)for(int x=0;x<n;x++){
       Sample m={};m.wall=0;
       for(int j=0;j<3;j++)for(int i=0;i<3;i++){
          float u=((x-padding+(i+.5f)/3.0f)*step)-1.6f;
          float v=(y-padding+(j+.5f)/3.f)*step;
          Sample s=Draw()(clamp(u,-1.597f,1.597f),clamp(v,.003f,3.197f),all[id],id);
          m.z+=s.z/9;m.wall+=s.wall/9;m.trim+=s.trim/9;m.pane+=s.pane/9;
       }
       atlas[y*n+x]=m;
    }
    auto field=[&](int x,int y){return atlas[clamp(y,0,n-1)*n+clamp(x,0,n-1)].z;};
    for(int y=0;y<n;y++)for(int x=0;x<n;x++){
      auto& m=atlas[y*n+x]; int i=n*(id%8)+x,j=n*(id/8)+n-y-1;
      float a=(field(x-1,y)-field(x+1,y))*.352f/step;
      float b=(field(x,y-1)-field(x,y+1))*.352f/step;
      float inv=1/sqrtf(1+a*a+b*b);
      a*=inv;b*=inv;
      float shade=0;
      for(int az=0;az<8;az++){
        float ca=cosf(pi*.25f*az),sa=sinf(pi*.25f*az),occ=0;
        for(int r:{1,2,4,7,13,24,44,73}){
          float t=field(x+lroundf(r*ca),y+lroundf(r*sa))-m.z-.0032f;
          occ=max(occ,t/(step*r+.009f));
        }
        shade+=min(1.f,occ*.78f)*(.128f+.037f*sa);
      }
      float occ=max(.343f,1.f-shade*.862f);
      float light=(.853f+.282f*b-.145f*a)*(.901f+.099f*inv);
      m.tint(occ);
      detail.plot(i,j,m.wall*.768f,m.trim*.768f,m.pane);
      float front=.5f+m.z*2.1f;
      height.plot(i,j,front,front,front);
      normals.plot(i,j,.5f+.5f*a,.5f+.5f*b,.5f+m.z*2.1f);
      float p=.579f*m.wall+.883f*m.trim;
      overview.plot(i,j,p*light+.157f*m.pane,(.339f*m.wall+.849f*m.trim)*light+.264f*m.pane,(.211f*m.wall+.739f*m.trim)*light+.336f*m.pane);
    }
 }
 height.write(root+"/lintel.webp",98);
 detail.write(root+"/mullion.webp",96);
 normals.write(root+"/mouldings.webp",94);
 overview.write(root+"/look.webp",92);
}
