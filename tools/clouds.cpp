#include <cmath>
#include <cstdio>
#include <algorithm>
#include <cstdlib>
using namespace std;
float field[128][128][128];
float fade(float a){return a*a*(3-2*a);}
float lerp(float a,float b,float t){return a+(b-a)*t;}
float noise(float x,float y,float z){
 x+=128;y+=128;z+=128;
 int i=x,j=y,k=z;
 float u=fade(x-i),v=fade(y-j),w=fade(z-k);
 auto slice=[&](int a){
 auto value=[&](int b){return lerp(field[a&127][b&127][i&127],field[a&127][b&127][(i+1)&127],u);};
 return lerp(value(j),value(j+1),v);};
 return lerp(slice(k),slice(k+1),w);
}
const int W=768,H=320,D=192;
float density[H][D][W];
unsigned char out[H*4][W][4];
int main(){
 for(auto&a:field)for(auto&b:a)for(float&c:b)c=rand()*1./RAND_MAX-.5;
 for(int id=0;id<4;id++){
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int k=0;k<D;k++)for(int i=0;i<W;i++){
 float x=(i-W/2.)/W,y=(j-H*.65)/H,z=(k-D/2.)/D;
 float v=.47-x*x*2.8-y*y*1.65-z*z*2.2-max(y-.08,0.)*2.4;
 if(v<-.4){density[j][k][i]=0;continue;}
 float a=.97;
 for(float f=4.;f<900.;f*=2.04){
 v+=a*noise(x*f+id*14,y*f*.55,z*f*.4);
 a*=.56;
 }
 density[j][k][i]=clamp((v-.16f)*.56f,0.f,.12f);
 }
 #pragma omp parallel for
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 float a=0,l=0;
 for(int k=0;k<D&&a<.997;k++){
 float d=density[j][k][i];
 if(d<.0001)continue;
 float occ=0;
 for(int s=1;s<185&&j-s>=0&&i+s<W&&k+s/2<D;s+=3)occ+=density[j-s][k+s/2][i+s]*.36;
 l+=(1-a)*d*(.55+.65*exp(-occ)-.17*j/H);
 a+=(1-a)*d;
 }
 auto p=out[id*H+j][i];
 p[0]=p[1]=p[2]=min(255.,210.*l/max(a,.001f));p[3]=a*255;
 }
 }
 fwrite(out,1,sizeof(out),stdout);
}
