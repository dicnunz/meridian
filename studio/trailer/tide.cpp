// Meridian's release lettering, backlit in the frame of the waterworks window.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
struct RGB {
 float r=0,g=0,b=0;
 RGB operator+(RGB c)const{return {r+c.r,g+c.g,b+c.b};}
 RGB operator*(float v)const{return {r*v,g*v,b*v};}
 RGB&operator+=(RGB c){r+=c.r;g+=c.g;b+=c.b;return *this;}
};
float sat(float k){return min(1.f,max(0.f,k));}
float ease(float k){k=sat(k);return k*k*(3-2*k);}
float blend(float a,float b,float k){return a+(b-a)*k;}
float sq(float a){return a*a;}
float spot(float x,float y){return 1/(1+x*x+y*y);}
float fall(float k){return 1/(1+k*k);}
template<typename T> T lerp(const T&a,const T&b,float k){return a*(1-k)+b*k;}
uint32_t seed=35788;
float random01(){seed=1664525u*seed+1013904223u;return (seed>>8)*(1/16777216.f);}
struct Mask{
 int w,h;
 vector<unsigned char>v;
 Mask(int w,int h,const char*file):w(w),h(h),v(w*h){
  FILE*f=fopen(file,"rb");if(!f||fread(v.data(),1,v.size(),f)!=v.size())exit(2);fclose(f);
 }
 inline float read(int i)const{return float(v[i]+v[i+1]+v[i+w]+v[i+w+1]);}
 float get(float x,float y,float width)const{
   float z=w/width;
   x=x*z+w*.5f-1;y=y*z+h*.5f-1;
   if(y<0||y>=h-2||x<0||x>=w-2)return 0;
   int u=x,a=y,i=u+a*w;
   return blend(blend(read(i),read(i+1),x-u),blend(read(i+w),read(i+w+1),x-u),y-a)*(1/1020.f);
 }
}word(3120,373,"lab/source/type.bin"),sub(2072,132,"lab/source/name.bin");
float lattice[256*256];
float noise(float x,float y){
 int i=(int)floorf(x),j=(int)floorf(y);x=x-i;y=y-j;
 x=x*x*(3-2*x);y=y*y*(3-2*y);
 int l=i&255,r=(i+1)&255,a=(j&255)*256,b=((j+1)&255)*256;
 return blend(blend(lattice[a+l],lattice[a+r],x),blend(lattice[b+l],lattice[b+r],x),y);
}
float fBm(float x,float y){
 float v=noise(x,y)*.57f;v+=noise(x*2.01f-y,y*2.04f+x)*.263f;v+=noise(x*4.58f+11,y*4.3f)*.13f;
 return v+noise(x*9.4f-1,y*9.03f+4)*.047f;
}
struct Dust{float x,y,z,s,w,phase;};
const int W=1920,H=960,M=W/2,N=H/2;
static RGB base[M*N],buf[W*H];
static float hills[M];
static uint8_t pixels[3*W*H];
static float screen[256*256];
float reflect(float x,float h,float t){
 float z=1/(h+.18f),k=x*z*9.5f,u=23.9f*z;
 float v=.46f*noise(k+1.37f*t,u-t*2.64f)+.36f*noise(k*2.16f-1.28f*t,u*2.24f+t*3.39f);
 v+=.25f*noise(k*4.55f-1.3f*t,u*4.98f-3.7f*t)+.095f*noise(k*13.4f-t,u*13.8f+2.9f*t);
 return v;
}
void initialize(){
 for(auto& q:lattice)q=random01()*2-1;
 for(auto& q:screen)q=(random01()+random01()+random01()-1.5f)*1.53f;
 for(int j=0;j<N;j++)for(int i=0;i<M;i++){
  float x=(i-M*.5f)/N,y=(j-N*.5f)/N;
  float r=sqrtf(x*x+sq(y-.178f));
  float cloud=fBm(x*3.7f,y*5.5f);
  float haze=fBm(x*8+3,y*13+.8f);
  float d=.346f + .68f*expf(-1.37f*x*x-2.3f*sq(y+.12f));
  RGB a=RGB{3.6f,10.8f,15.9f}*(d*(1+.34f*cloud));
  float above=sat(1.8f*(.18f-y)),ar=(r-.582f);
  float angle=atan2f(x,.178f-y);
  float skew=cosf(24*angle+.19f);
  float spoke=.46f*ease((skew-.997f)*360);
  float rib=1.36f*fall((ar+.014f)*824)+.7f*fall((ar-.0015f)*1270)+.31f*fall((ar+.0305f)*850)+.71f*fall((ar+.066f)*640);
  float gilt=sat(.52f+cloud*.83f+haze*.32f)*(.55f+.45f*cosf(4.7f*angle+1.7f));
  float edge=sat((.28f-y)*4.1f);
  float gate=ease(-ar*52);
  a+=RGB{5,8,8}*(gate*above*(.98f+.17f*cloud));
  a=a*(1-gate*spoke*.63f*above);
  a+=RGB{30,22,12}*(edge*gilt*(.38f*fall(ar*37)+rib));
  a+=RGB{10,16,20}*(spot((x+.16f)*2.5f,(y+.267f)*5.7f)*gate*(.82f+cloud));
  a+=RGB{21,11,3.6f}*(spot((x+.112f)*3,(y+.392f)*14)*(.97f+.68f*haze));
  a+=RGB{4.5f,7.5f,11}*((haze*.49f+cloud)*gate*above);
  base[j*M+i]=a;
 }
 for(int i=0;i<M;i++){
  float x=(i-M*.5f)/N;
  hills[i]=(.0013f+(.012f+.087f*abs(x))*(.52f+.45f*fBm(i*.018f,.93f)+.08f*noise(i*.071f,.12f)))*ease(abs(x)*3);
 }
}
uint8_t tobyte(float a){return (uint8_t)max(0.f,min(a+.5f,255.f));}
int main(int argc,char**argv){
 int n=argc>1?atoi(argv[1]):183;
 int first=argc>2?atoi(argv[2]):0, end=argc>3?atoi(argv[3]):n-1;
 initialize();
 vector<Dust> dust;
 for(int i=0;i<540;i++){
  float q=random01(),l=random01(); dust.push_back({random01()*W,random01()*H*.81f,q,.37f+q*q*q*q*3.9f,.12f+.93f*l*l,random01()*6.28f});
 }
 for(int f=first;f<=end;f++){
  float t=f/30.f,q=t/(n/30.f),r=expf(-t*2.81f);
  float fl=ease((t+.014f)/.14f)*(.991f-.08f*expf(-t*1.81f));
  float head=ease((t+.018f)/.24f),tail=ease((n-f)/26.f);
  float occ=ease((t-.43f)/.56f)*ease((n-f-6)/30.f);
  float font=1176*(1+.076f*r-.02f*q),sfont=538+42*(1-expf(-t*.46f));
  float glint=-680+1520*ease((t+.19f)/3.75f);
  float sun=1.12f+2.1f*expf(-t*3.8f)+.097f*sinf(t*.79f);
  float horizon=666+13*r-4*q,point=-21.0f+5*q;
  float bearing=blend(-.747f,1.17f,ease(.036f+q*.97f)),lx=960+H*.582f*sinf(bearing),ly=480+H*(.178f-.582f*cosf(bearing));
  float lamp=ease(t/.5f)*(1-ease((q-.63f)/.29f))*(1.2f-.37f*sinf(q*8.f));
  for(int j=0;j<H;j++){
   int j0=j>>1,j1=min(N-1,j0+1);
   float y=j-horizon,water=std::max(0.f,y)/(H-horizon);
   float yp=(j-420.f)/143.f;
   float row=sat(.5f+yp);
   float blue=1-.36f*row-.08f*cosf(yp*8.f);
   float fade=1-.87f*water;
   float intensity=sun*(.82f+expf(-abs(y)*.038f)*.28f);
   int yseed=((j+17*f)&255)*256;
   for(int i=0;i<W;i++){
    int col=i>>1,x1=min(col+1,M-1);
    float x=i-W*.5f,dx=(x-point)/H,gr1=screen[yseed+((i+f*11)&255)];
    RGB b;
    if(y<=0){
      b=lerp(lerp(base[j0*M+col],base[j0*M+x1],(i&1)*.5f),lerp(base[j1*M+col],base[j1*M+x1],(i&1)*.5f),(j&1)*.5f);
      float cloud=spot(dx*2.88f,y*.008f)*sat(1+y*.0031f);
      float near=spot(dx*10,y*.037f);
      b+=RGB{59,29,9}*(intensity*cloud)+RGB{98,60,25}*(intensity*near);
      b+=RGB{158,139,101}*(spot(dx*56,y*.216f)*intensity);
      float hill=H*blend(hills[col],hills[x1],(i&1)*.5f);
      float land=1.f-.79f*ease(y+hill);
      b=b*land;
      float ray=fall(y*.266f)*fall(dx*11);
      b+=RGB{32,19,10}*(ray*sun);
    }else{
      float v=reflect(dx,water,t);
      float yy=sat(.36f+.63f*v);
      float m=dx+.092f*v*(.31f+water);
      float disk=fall(m*17)*fade;
      float broad=fall(m*3.14f)*fade;
      float spec=sq(sat((v-.12f)*3.f))*fall(m*30)*fade;
      float mid=fall((v-.255f)*15.f);
      float kern=1.f-fall(y*.108f);
      b=RGB{1.8f,4,7.7f}+RGB{5.5f,14.2f,19.f}*(yy*fade);
      b+=RGB{51,29,14}*(broad*(.79f-.74f*water)*(.31f+.58f*yy+mid*.32f));
      b+=RGB{71,39,19}*(disk*(.34f+.83f*mid+.22f*v));
      b+=RGB{255,177,91}*(sun*(spec*.83f+disk*(.052f+mid*.29f)*(.22f+yy)+.018f*yy)*kern);
      b+=RGB{210,136,65}*(spot(dx*28,y*.048f)*sun*.87f);
    }
    float edge=1-.53f*sq(x/962.f)-.12f*sq((j-480.f)/480.f);
    b=b*(edge*fl);
    if(j<428&&abs(i-lx)<493.f){
     float uv=(i-lx)*.0025f,vv=(j-ly)*.0025f;
     float dl=sqrtf(uv*uv+vv*vv),aur=fall(dl*3.8f)*.46f+fall(dl*16)*.4f+fall(dl*44)*.48f;
     float aR=(sqrtf(x*x+sq(j-650.88f))-558.72f);
     float rim=(fall(aR*.63f)+fall((aR+12.7f)*.91f)*.61f+fall((aR+63.3f)*.92f)*.41f);
     b+=RGB{55,35,15}*(lamp*(aur+rim*fall(dl*3.1f)*.83f)*ease(1.23f-dl));
    }
    if(j>318&&j<510&&abs(x)<651){
      float u=word.get(x,j-418.f,font);
      if(u>0){
       float sx=(x-glint+yp*47);
       float gl=fall(sx/68);
       float grit=screen[(j&255)*256+(i&255)]*.8f;
       RGB ink=RGB{219+31*blue,185+58*blue,130+96*blue}+RGB{32,54,92}*gl+RGB{4,4.6f,6}*grit;
       u*=head*ease((t+.045f-.098f*abs(x)/617)*6);
       b=lerp(b,ink,u);
      }
    }else if(j>515&&j<581&&abs(x)<326){
      float z=sub.get(x,j-546.f,sfont)*occ;
      b=lerp(b,RGB{245,203,146},z);
    }
    b+=RGB{.89f,.89f,.84f}*gr1;
    buf[j*W+i]=b;
   }
  }
  for(auto& s:dust){
    float x=s.x+(5+21*s.z)*t+5*sinf(t*.6f+s.phase),y=s.y-(3+14*s.z)*t+5*cosf(s.phase+.66f*t);
    if(x>W+12||x<-12||y>horizon-1||y<-12)continue;
    float w=s.w*(.71f+.29f*sinf(s.phase+t))*(1-s.z*.792f)*fl*ease((horizon-y)*.007f);
    int rad=ceil(s.s*2.7f);
    for(int j=max(0,int(y)-rad);j<=min(H-1,int(y)+rad);j++)
     for(int i=max(0,int(x)-rad);i<=min(W-1,int(x)+rad);i++){
       float k=(sq(x-i)+sq(y-j))/sq(s.s);
       buf[j*W+i]+=RGB{155,123,74}*(w*max(0.f,1/(1.f+k*k)-.014f));
     }
  }
  for(int i=0;i<W*H;i++){
   RGB c=buf[i]*tail;
   pixels[3*i]=tobyte(c.r);pixels[3*i+1]=tobyte(c.g);pixels[3*i+2]=tobyte(c.b);
  }
  if(fwrite(pixels,1,sizeof(pixels),stdout)!=sizeof(pixels))return 2;
 }
}
