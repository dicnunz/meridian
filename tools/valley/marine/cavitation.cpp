// Periodic channels for a displaced breaking crest. The renderer uses
// the two flow components to move the bubbles, the roughness below the
// foam and the boundary of each whitecap at different rates.
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <vector>
using std::max;
using std::min;
extern "C" size_t WebPEncodeLosslessRGB(const uint8_t*,int,int,int,uint8_t**);
extern "C" void WebPFree(void*);
constexpr int side=384;
inline float unit(float x){return max(0.f,min(1.f,x));}
inline double unit(double x){return max(0.,min(1.,x));}
static double bend(double x){x=unit(x);return x*x*(3.-2.*x);}
static double mix(double x,double y,double u){return x+(y-x)*u;}
static int wrap(int x,int k){int u=x%k;return u<0?u+k:u;}
static double hash(int i,int j,int k,uint32_t seed){
  uint32_t x=(wrap(i,k)*272121u+wrap(j,k)*329291u+seed)*93563947u;
  x=(x^(x>>16))*0x7feb352dU;
  x=(x^(x>>15))*0x846ca68bU;
  return (x^(x>>16))*(1./4294967296.);
}
static double noise(double x,double z,int f,int seed){
  x*=f;z*=f;
  int a=floor(x),b=floor(z);
  double u=bend(x-a),v=bend(z-b);
  return mix(mix(hash(a,b,f,seed),hash(a+1,b,f,seed),u),
             mix(hash(a,b+1,f,seed),hash(a+1,b+1,f,seed),u),v)-.5;
}
static double field(double x,double z,int seed){
  // The octaves retain the displaced boundaries of a longer eddy.
  const double a=noise(x,z,3,seed),b=noise(x,z,4,seed+1);
  x+=.086*b;z-=.079*a;
  return .917*a+.572*noise(x,z,7,seed+3)+.416*noise(x,z,15,seed+4)+
    .267*noise(z,-x,33,seed+5)+.184*noise(x,z,66,seed+6)+.109*noise(x,z,137,seed+7);
}
static double bubble(double x,double z,int f,int seed){
  double d=4.,d2=4.,r=0.;
  x*=f;z*=f;
  int i=floor(x),j=floor(z);
  for(int h=j-1;h<=j+1;h++)for(int g=i-1;g<=i+1;g++){
    double a=g+.037+.926*hash(g,h,f,seed)-x;
    double b=h+.037+.926*hash(g,h,f,seed+1)-z;
    double v=(a*a+b*b)*(.858+.248*hash(g,h,f,seed+2));
    if(v<d){d2=d;d=v;r=hash(g,h,f,seed+3);}
    else d2=min(d2,v);
  }
  double film=1.-bend((sqrt(d2)-sqrt(d)-.017)/.193);
  double hollow=bend((sqrt(d)-(.213+.23*r))/.097);
  return (film*.741+.353*hollow)*(.263+.737*r);
}
static std::array<double,3> sample(double x,double z){
  double a=field(x,z,49048),b=field(z,x,8511);
  double px=x+.013*a+.0037*b,pz=z+.0157*b-.0057*a;
  double marbling=field(px*2+pz,pz*2-px,778911);
  double gas=.765*bubble(px,pz,41,5917)+.738*bubble(pz,-px,89,3878);
  return {unit(.5+.867*a),unit(.5+.864*b),unit(.016+gas+.416*marbling)};
}
int main(int argc,char**argv){
  assert(argc==2);
  std::vector<uint8_t> data(3*side*side);
  for(int i=0;i<96;i++){
    const double q=(i+.27)/96;
    auto a=sample(q,0.),b=sample(q,1.),c=sample(0.,q),d=sample(1.,q);
    for(int k=0;k<3;k++)assert(std::abs(a[k]-b[k])<1e-10&&std::abs(c[k]-d[k])<1e-10);
  }
  #pragma omp parallel for
  for(int j=0;j<side;j++)for(int i=0;i<side;i++){
    double sum[3]{};
    for(auto y:{.25,.75})for(auto x:{.25,.75}){
      auto v=sample((i+x)/side,(j+y)/side);
      for(int k=0;k<3;k++)sum[k]+=v[k];
    }
    for(int k=0;k<3;k++)data[3*(i+j*side)+k]=uint8_t(std::lround(sum[k]*63.75));
  }
  for(int k=0;k<3;k++){
    double m=0,v=0;
    for(size_t i=k;i<data.size();i+=3){m+=data[i];v+=double(data[i])*data[i];}
    m/=side*side;v=sqrt(v/(side*side)-m*m);
    printf("%d mean %.3f rms %.3f\n",k,m,v);
    assert(m>80.&&m<160.&&v>26.);
  }
  uint8_t* encoded=nullptr;
  size_t n=WebPEncodeLosslessRGB(data.data(),side,side,side*3,&encoded);
  assert(n>0&&encoded);
  FILE *file=fopen(argv[1],"wb");
  assert(file&&fwrite(encoded,1,n,file)==n);
  fclose(file);
  WebPFree(encoded);
  printf("wrote %zu bytes\n",n);
}
