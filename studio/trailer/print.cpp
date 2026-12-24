// Work in 8-bit sRGB camera values, accumulate glow and finish in floating point.
// Usage W H brightness contrast saturation warmth diffusion grain cornerFalloff
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <array>
#include <vector>
#include <cstdint>
using namespace std;
float sat(float v){return max(0.f,min(1.f,v));}
float ease(float v){ v=sat(v);return v*v*(3.f-2.f*v); }
uint8_t channel8(float c){return uint8_t(min(255.f,max(0.f,c+.5f)));}
int main(int argc,char**argv){
 if(argc<10)return 3;
 int W=atoi(argv[1]), H=atoi(argv[2]),width=W/8,height=H/8,L=W*H;
 if(W%8||H%8) return 4;
 float light=atof(argv[3]), c=atof(argv[4]), s=atof(argv[5]), warm=atof(argv[6]),glow=atof(argv[7]),grain=atof(argv[8]),corn=atof(argv[9]);
 vector<uint8_t> frame(3*L);
 vector<float> a(width*height),b(width*height),bloom(width*height),wing(L);
 auto blur=[&](const vector<float>& x,vector<float>& y,int r){
   for(int j=0;j<height;j++){
    int ix=j*width;float acc=0;
    for(int k=-r;k<r;k++)acc+=x[ix+max(0,k)];
    for(int i=0;i<width;i++){acc+=x[ix+min(width-1,i+r)]; b[ix+i]=acc/(2*r+1);acc-=x[ix+max(0,i-r)];}
   }
   for(int i=0;i<width;i++){
    float acc=0;for(int k=-r;k<r;k++)acc+=b[i+max(0,k)*width];
    for(int j=0;j<height;j++){acc+=b[i+min(height-1,j+r)*width]; y[j*width+i]=acc/(2*r+1);acc-=b[i+max(0,j-r)*width];}
   }
 };
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   float X=(x+.5f)/W-.5f,Y=(y+.5f)/H-.5f,q=X*X*2.32f+Y*Y*1.72f;
   wing[y*W+x]=1.f-corn*q*(.35f+.65f*q);
 }
 float nor[65536];uint32_t state=81459;
 auto rnd=[&](){state=state*1664525u+1013904223u;return float(state>>8)/16777216.f;};
 for(auto& e:nor)e=(rnd()+rnd()+rnd()+rnd()-2)*1.73205f*grain;
 vector<float> lut(1024*4);
 for(int i=0;i<1024;i++){
   float l=i*.25f,z=sat(l/255.f),c1=(z-.5f)*4*z*(1-z);
   float curve=l+255*(c-1)*c1+light*4*z*(1-z);
   float shadow=1-ease((l-8)/110),highlight=ease((l-122)/116);
   float ink=1-ease((l-2)/52);
   float f=1.95f*ink+curve-1.85f*highlight;
   lut[4*i]=f+highlight*1.85f-shadow*.40f+warm*3.01f*(1-ink)*(1-.4f*highlight);
   lut[4*i+1]=f+shadow*1.02f+highlight*.84f;
   lut[4*i+2]=f+shadow*2.65f-highlight*2.27f-warm*3.77f*(1-ink)*(1-.35f*highlight);
   lut[4*i+3]=s*(1-.075f*highlight-.06f*shadow);
 }
 int fr=0;
 while(fread(frame.data(),1,frame.size(),stdin)==frame.size()){
   for(int j=0;j<height;j++)for(int i=0;i<width;i++){
     int ys=j*8*W+i*8; float sm=0;
     for(int sy=0;sy<8;sy+=2)for(int sx=0;sx<8;sx+=2){
       int k=3*(ys+sy*W+sx); float z=sat((.26f*frame[k]+.68f*frame[k+1]+.06f*frame[k+2]-157.f)/98.f);
       sm+=z*z;
     }
     a[j*width+i]=sm/16;
   }
   blur(a,bloom,1);blur(bloom,a,2);
   blur(a,bloom,6);for(int j=0;j<width*height;j++)a[j]=glow*(.62f*a[j]+.38f*bloom[j]);
   uint32_t off=124*fr++ + (state>>10);
   for(int y=0;y<H;y++){
     int yy=y*W, a0=clamp((y-4)>>3,0,height-1)*width, a1=clamp(((y-4)>>3)+1,0,height-1)*width;
     float r=((y+4)&7)/8.f;off+=int(rnd()*65535);
     for(int x=0;x<W;x++){
       int k=3*(yy+x),x0=clamp((x-4)>>3,0,width-1),x1=clamp(((x-4)>>3)+1,0,width-1);
       float q=((x+4)&7)/8.f;
       float fog=(1-r)*((1-q)*a[a0+x0]+q*a[a0+x1])+r*((1-q)*a[a1+x0]+q*a[a1+x1]);
       float R=frame[k],G=frame[k+1],B=frame[k+2],Y=.24f*R+.685f*G+.075f*B;
       int ix=int(4*Y)*4;
       float gain=wing[yy+x],chroma=lut[ix+3];
       float n=nor[(off+x)&65535]*(.44f+.56f*4.f*(Y/255.f)*(1.f-Y/255.f));
       float X=(lut[ix]+chroma*(R-Y))*gain, P=(lut[ix+1]+chroma*(G-Y))*gain, Q=(lut[ix+2]+chroma*(B-Y))*gain;
       frame[k]=channel8(X+n+fog*.071f*(255-X));frame[k+1]=channel8(P+n+fog*.047f*(255-P));frame[k+2]=channel8(Q+n+fog*.038f*(255-Q));
     }
   }
   if(fwrite(frame.data(),1,frame.size(),stdout)!=frame.size())return 5;
 }
 return fr>0?0:6;
}
