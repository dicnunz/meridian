// Periodic gradient and cellular noise to erode the edges of a cloud volume.
// Flat slices are stacked in row order for an 8-bit 2048 x 1024 PNG.
#include <cstdio>
#include <cmath>
#include <algorithm>
#include <cstdint>
using namespace std;
using U=uint32_t;
constexpr int n=128;
U hash3(int x,int y,int z,U seed){
    U u=(U(x)*2311275691U)^(U(y)*117990479U)^(U(z)*589981927U)^seed;
    u=(u^(u>>16))*0x7feb352du;
    u=(u^(u>>15))*0x846ca68bu;
    return u^(u>>16);
}
float mix(float a,float b,float t){return a+(b-a)*t;}
float smooth(float t){return t*t*t*(t*(t*6-15)+10);}
float gradient(float x,float y,float z,int f,U seed){
    x*=f;y*=f;z*=f;
    int i=floor(x),j=floor(y),k=floor(z);
    float dx=x-i,dy=y-j,dz=z-k;
    auto dot=[&](int a,int b,int c){
        U h=hash3((i+a)&(f-1),(j+b)&(f-1),(k+c)&(f-1),seed)&15;
        float u=h<8?dx-a:dy-b;
        float v=h<4?dy-b:h==12||h==14?dx-a:dz-c;
        return (h&1?-u:u)+(h&2?-v:v);
    };
    float u=smooth(dx),v=smooth(dy),w=smooth(dz);
    auto lerp=[&](int t){
        return mix(mix(dot(0,0,t),dot(1,0,t),u),mix(dot(0,1,t),dot(1,1,t),u),v);
    };
    return mix(lerp(0),lerp(1),w);
}
float cells(float x,float y,float z,int f,U seed){
    x*=f;y*=f;z*=f;
    int i=floor(x),j=floor(y),k=floor(z);
    float r=3.f;
    for(int c=k-1;c<=k+1;c++)for(int b=j-1;b<=j+1;b++)for(int a=i-1;a<=i+1;a++){
        U h=hash3(a&(f-1),b&(f-1),c&(f-1),seed);
        float dx=x-a-.047f-(h&1023)*.000884f;
        float dy=y-b-.047f-((h>>10)&1023)*.000884f;
        float dz=z-c-.047f-((h>>20)&1023)*.000884f;
        r=min(r,dx*dx+dy*dy+dz*dz);
    }
    return .51f-sqrt(r);
}
// R preserves the original macro field used by the surface simulation.
// G stores tightly nested cellular peaks. Swapping the inversion of a
// peak by height gives a blunt head and branching, evaporating tails.
// B is a curl displacement source. Quantize it to 6 bits for transport.
uint8_t pixels[n*n*n*3];
uint8_t sample(float x) {return uint8_t(255*clamp(x,0.f,1.f)+.5f);}
int main(){
    #pragma omp parallel for schedule(static)
    for(int i=0;i<n*n*n;i++){
        float x=(i%n+.5f)/n,y=(i/n%n+.5f)/n,z=(i/(n*n)+.5f)/n;
        float f=.468f*gradient(x,y,z,4,283)+.197f*gradient(x,y,z,8,655)+.114f*gradient(x,y,z,16,339);
        x+=f*.041f;y+=f*.042f;z+=f*.036f;
        f+=.49f*cells(x,y,z,4,543)+.28f*cells(x,y,z,8,568)+.193f*cells(x,y,z,16,283)+.129f*cells(x,y,z,32,714);
        float eddy=.87f*gradient(x,y,z,8,914)+.355f*gradient(x,y,z,16,91);
        float bx=x+.053f*eddy,by=y+.046f*eddy,bz=z-.028f*eddy;
        float cellular=.666f*cells(bx,by,bz,4,7530)+.355f*cells(bx,by,bz,8,874)+.228f*cells(bx,by,bz,16,3521);
        pixels[3*i  ]=sample(.514f+f);
        pixels[3*i+1]=sample(.493f+1.55f*cellular);
        pixels[3*i+2]=(sample(.5f+.884f*eddy)&252)+2;
    }
    fwrite(pixels,1,sizeof(pixels),stdout);
}
