// Wrapped density and turbulence fields for the habitat cloud deck.
// Usage in README. Produces a row-major 1024 by 1024 RGB image on stdout.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <algorithm>
#include <cstdint>

const int W=1024;
unsigned char out[W][W][3];

double smooth(double x){return x*x*(3.-2.*x);}
double lerp(double a,double b,double u){return a+(b-a)*u;}
double lattice(int x,int y,int period,unsigned seed){
  uint32_t n=uint32_t((x%period+period)%period)*1597334677u;
  n^=uint32_t((y%period+period)%period)*3812015801u;
  n^=seed;
  n=(n^(n>>16))*0x7feb352du;
  n=(n^(n>>15))*0x846ca68bu;
  return double(n^(n>>16))/4294967296.-.5;
}
double noise(double x,double y,int period,unsigned seed){
  x*=period;y*=period;
  int i=std::floor(x),j=std::floor(y);
  double r=smooth(x-i),s=smooth(y-j);
  auto at=[&](int row){return lerp(lattice(i,row,period,seed),lattice(i+1,row,period,seed),r);};
  return lerp(at(j),at(j+1),s);
}
double fbm(double x,double y,int start,unsigned seed,double k){
  double v=0.,a=1.;
  for(int i=start;i<=W;i*=2){
    v+=a*noise(x,y,i,seed+i);
    a*=k;
  }
  return v;
}
unsigned char byte(double x){return std::round(std::clamp(x,0.,1.)*255);}
int main(){
  #pragma omp parallel for
  for(int j=0;j<W;j++)for(int i=0;i<W;i++){
    double x=double(i)/W,y=double(j)/W;
    double u=fbm(x,y,3,411,.51),v=fbm(x,y,5,852,.53);
    double x1=x+.054*v,y1=y+.053*u;
    double p=fbm(x1,y1,5,891,.625);
    double q=fbm(x1+.026*u,y1+.041*p,12,4394,.576);
    double l=fbm(x1+.034*q,y1+.016*v,28,77,.572);
    out[j][i][0]=byte(.5+.64*p);
    out[j][i][1]=byte(.5+.69*q);
    out[j][i][2]=byte(.5+.71*l);
  }
  return fwrite(out,1,sizeof(out),stdout)!=sizeof(out);
}
