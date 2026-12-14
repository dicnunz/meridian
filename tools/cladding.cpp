// Construction details on an arc 1/4096 of the way around the rim.
// A 23.01 x 20.48 metre repeating patch of pressed metal with four courses.
// RG contains the tangent space normal, B is local occlusion and patina.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using std::abs;
using std::min;
using std::max;

constexpr int N=1536, nx=3, ny=4;
constexpr float width=23.00971182f, height=20.48f;
float saturate(float v){ return min(1.f,max(0.f,v)); }
float step(float a,float b,float x){
    float t=saturate((x-a)/(b-a));
    return t*t*(3-2*t);
}
float ring(float center,float radius,float aa,float t){
    return step(radius+aa,radius-aa,abs(t-center));
}
float box(float a,float b,float x,float y){
    float dx=abs(x)-a,dy=abs(y)-b;
    return std::hypot(max(0.f,dx),max(0.f,dy))+min(0.f,max(dx,dy));
}
int wrap(int x,int n){return x<0?(x%n+n)%n:x%n;}
float rnd(int x,int y,int s){
    uint32_t n=uint32_t(x)*0x85ebca6bu+uint32_t(y)*0x517cc1b7u+uint32_t(s)*0x9e3779b9u;
    n^=n>>16; n*=0x7feb352du; n^=n>>15; n*=0x846ca68bu; n^=n>>16;
    return (n>>9)/8388608.f;
}
float field(float u,float v,int sx,int sy,int s){
    u*=sx;v*=sy;
    int i=int(std::floor(u)),j=int(std::floor(v));
    float a=step(0,1,u-i),b=step(0,1,v-j);
    auto h=[&](int x,int y){return rnd(wrap(i+x,sx),wrap(j+y,sy),s);};
    return (1-a)*((1-b)*h(0,0)+b*h(0,1))+a*((1-b)*h(1,0)+b*h(1,1));
}
struct Metal {
    float z,value;
    void emboss(float depth,float d,float tone){
        z+=d*depth;
        value*=1-d*(1-tone);
    }
    void seal(float d){
        emboss(-.053f,ring(0,.036f,.021f,d),.42f);
        emboss(.018f,ring(-.073f,.012f,.011f,d),1.09f);
        emboss(-.007f,ring(-.106f,.012f,.01f,d),.87f);
    }
    void stud(float x,float y){
        float r=std::hypot(x,y);
        if(r>.116f)return;
        emboss(-.019f,ring(.081f,.024f,.013f,r),.54f);
        emboss(.021f,step(.081f,.067f,r),1.13f);
        float hex=max(abs(y),abs(x)*.8660254f+.5f*abs(y));
        emboss(.024f,step(.051f,.036f,hex),1.17f);
        emboss(-.018f,step(.026f,.014f,hex),.47f);
    }
};
Metal plate(float u,float v){
    constexpr float w=width/nx,h=height/ny;
    int i=int(u*nx),j=int(v*ny);
    float x=(u*nx-i-.5f)*w,y=(v*ny-j-.5f)*h;
    float grain=0,tint=0;
    for(int k=0;k<6;k++){
        grain+=.19f*(field(u,v,24<<k,19<<k,7+k)-.5f);
        tint+=(.27f-.028f*k)*(field(u,v,3<<k,2<<k,901-k)-.5f);
    }
    float wear=0;
    for(int k=0;k<5;k++)wear+=.212f*(field(u,v,31<<k,3<<k,311+k)-.5f);
    float runs=step(.057f,.263f,wear+.036f*grain);
    float edge=min(.5f*w-abs(x),.5f*h-abs(y));
    Metal m{grain*.0091f+.013f*tint,.726f+.071f*(rnd(i,j,224)-.5f)+
          .098f*grain+.273f*tint-.038f*runs-.095f*runs*step(1.3f,.13f,edge)};
    m.value*=.833f+.167f*step(.023f,.212f,edge);
    m.emboss(-.039f,step(.043f,.008f,edge),.419f);
    m.emboss(.025f,ring(.064f,.024f,.019f,edge),1.032f);
    m.emboss(-.009f,ring(.277f,.013f,.009f,edge),.776f);
    m.emboss(.023f,ring(.333f,.023f,.019f,edge),1.04f);
    m.stud(std::remainder(x,(w-.333f)/10),abs(y)-h*.5f+.169f);
    if(abs(y)<h*.5f-.362f)m.stud(abs(x)-w*.5f+.169f,std::remainder(y,(h-.333f)/6));
    int scheme=(i+j*2)%5;
    if(scheme==0||scheme==2){
        // Inspection bay with a recessed handle and sprung hinges.
        float a=x+(scheme==0?2.169f:-1.664f),b=y+.315f;
        float d=box(.713f,1.326f,a,b)-.131f;
        m.seal(d);
        m.emboss(.047f,step(-.108f,-.181f,d),.967f);
        m.stud(abs(a)-.679f,abs(b)-1.271f);
        float handle=box(.056f,.154f,a+.451f,b+.127f)-.031f;
        m.emboss(-.042f,step(.018f,-.018f,handle),.472f);
        m.emboss(.056f,step(-.021f,-.061f,handle),1.91f);
        m.emboss(.048f,step(.02f,-.014f,box(.111f,.147f,a-.884f,abs(b)-.872f)),1.056f);
        m.emboss(.053f,step(.02f,-.02f,box(.038f,.153f,a-.849f,abs(b)-.872f)),.797f);
        m.emboss(.008f,step(.016f,-.012f,box(.252f,.095f,a,b-.591f)),.361f);
        for(int k=-1;k<=1;k++)m.emboss(.003f,
            step(.003f,-.008f,box(.198f-.017f*k,.008f,a+.014f,b-.591f+k*.044f)),2.262f);
    }else if(scheme==1){
        float a=x+1.374f,b=y-.952f;
        float d=box(1.337f,.49f,a,b)-.031f;
        m.seal(d);
        float grille=step(-.115f,-.143f,d);
        float blade=std::remainder(b,.0983f);
        m.emboss(-.061f,grille,.273f);
        m.emboss(.057f,ring(.002f,.027f,.014f,blade)*grille,3.062f);
        m.emboss(.019f,step(.017f,-.018f,box(.012f,.378f,abs(a)-.42f,b)),1.27f);
    }else if(scheme==3){
        float a=abs(x),b=y-.031f;
        float d=box(2.93f,1.53f,a,b)-.14f;
        m.emboss(.04f,step(.03f,-.063f,d),1.05f);
        m.emboss(-.025f,ring(-.098f,.032f,.026f,d),.91f);
        m.emboss(.031f,step(.035f,-.066f,box(.048f,1.247f,abs(a-1.56f)-.65f,b)-.033f),1.026f);
    }else{
        float a=x-1.419f,b=y-.691f,r=std::hypot(a,b);
        m.emboss(-.021f,ring(.251f,.027f,.012f,r),.741f);
        m.emboss(.015f,step(.222f,.193f,r),1.072f);
        m.emboss(.021f,ring(.172f,.024f,.015f,r),1.04f);
        m.stud(a,b);
    }
    return m;
}
int main(){
    std::vector<Metal> map(N*N);
    #pragma omp parallel for
    for(int y=0;y<N;y++)for(int x=0;x<N;x++)map[y*N+x]=plate((x+.5f)/N,(y+.5f)/N);
    auto z=[&](int i,int j){return map[wrap(j,N)*N+wrap(i,N)].z;};
    std::vector<uint8_t> rgb(3*N*N);
    #pragma omp parallel for
    for(int y=0;y<N;y++)for(int x=0;x<N;x++){
        float dx=(z(x-1,y)-z(x+1,y))*(.5f*N/width);
        float dy=(z(x,y-1)-z(x,y+1))*(.5f*N/height);
        float inv=.5f/std::sqrt(1+dx*dx+dy*dy);
        float ao=.0f;
        for(int offset:{1,2,5,12}){
            float occ=z(x+offset,y)+z(x-offset,y)+z(x,y+offset)+z(x,y-offset)-4*z(x,y);
            ao+=max(0.f,occ)/(offset+.5f);
        }
        int k=y*N+x;
        rgb[k*3]=uint8_t(std::round(255*(.5f+inv*dx)));
        rgb[k*3+1]=uint8_t(std::round(255*(.5f+inv*dy)));
        rgb[k*3+2]=uint8_t(std::round(255*saturate(map[k].value*std::exp(-1.669f*ao))));
    }
    // The image loader flips Y to match upwards-increasing UVs.
    for(int y=N-1;y>=0;y--)if(std::fwrite(rgb.data()+3*y*N,3,N,stdout)!=N)return 1;
}

