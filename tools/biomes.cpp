// Build a seamless aerial land-cover map from the same survey used by the mesh.
// Input is 2048x2048 RGBA: 16-bit height, forest density, opaque.
// Output is packed 8-bit RGB, from north to south.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;
constexpr int n=2048;
constexpr float circumference=94247.77960769f, lengthZ=100000.f;
constexpr float pi=3.14159265f;
float sat(float x){return clamp(x,0.f,1.f);}
float mix(float a,float b,float f){return a+(b-a)*f;}
float ramp(float a,float b,float f){
    float g=sat((f-a)/(b-a));return g*g*(3.f-2.f*g);
}
struct rgb{
    float r,g,b;
    rgb operator*(float v)const{return {r*v,g*v,b*v};}
    rgb operator+(rgb v)const{return {r+v.r,g+v.g,b+v.b};}
};
rgb mix(rgb a,rgb b,float f){return a*(1-f)+b*f;}
int indexAt(int x,int z){return clamp(z,0,n-1)*n+(x&(n-1));}
float unit(int x,int z,int k){
    uint32_t h=(uint32_t(x)*1597334677u)^(uint32_t(z)*3812015801u)^uint32_t(k);
    h=(h^(h>>16))*0x7feb352du;
    h=(h^(h>>15))*0x846ca68bu;
    return float(h^(h>>16))*(1.f/4294967296.f);
}
int cycle(int x,int k){int i=x%k;return i<0?i+k:i;}
float noise(float x,float z,int k,int seed){
    x=x*k;z=z*k;
    int a=floor(x),b=floor(z),l=cycle(a,k),h=cycle(a+1,k);
    float u=ramp(0,1,x-a),v=ramp(0,1,z-b);
    return mix(mix(unit(l,b,seed),unit(h,b,seed),u),
               mix(unit(l,b+1,seed),unit(h,b+1,seed),u),v);
}
struct Data{
    vector<float> heights=vector<float>(n*n);
    vector<float> woods=vector<float>(n*n);
    vector<float> runoff=vector<float>(n*n,1.f);
    bool load(){
        vector<uint8_t> raw(n*n*4);
        if(fread(raw.data(),4,n*n,stdin)!=n*n)return false;
        for(int i=0;i<n*n;i++){
            heights[i]=raw[i*4]*4+raw[i*4+1]/64.f-256;
            woods[i]=raw[i*4+2]/255.f;
        }
        // Compute drainage over the eight immediate slopes. Depressions collect
        // water locally. Streams get wider where their catchments meet.
        vector<int> order(n*n);
        iota(order.begin(),order.end(),0);
        sort(order.begin(),order.end(),[&](int a,int b){
            return heights[a]!=heights[b]?heights[a]>heights[b]:a<b;
        });
        for(int i:order){
            if(heights[i]<0)continue;
            int to=i;
            float fall=0;
            for(int v=-1;v<=1;v++)for(int u=-1;u<=1;u++){
                if(!v&&!u)continue;
                int k=indexAt(i%n+u,i/n+v);
                float drop=(heights[i]-heights[k])*(v&&u?.70710678f:1.f);
                if(drop>fall){fall=drop;to=k;}
            }
            if(to!=i)runoff[to]+=runoff[i];
        }
        for(float &f:runoff)f=ramp(1.45f,6.7f,log(f));
        return true;
    }
    float sample(const vector<float>&arr,float x,float z)const{
        float a=x*n,b=z*n;
        int i=floor(a),j=floor(b);
        return mix(mix(arr[indexAt(i,j)],arr[indexAt(i+1,j)],a-i),
                   mix(arr[indexAt(i,j+1)],arr[indexAt(i+1,j+1)],a-i),b-j);
    }
};
struct Farm{
    float crop,edge,dist,band,plough;
};
// Each independently rotated group follows the local pattern of parcels,
// with rougher boundaries around the larger groups and grass at the edges.
Farm farmland(float u,float v){
    constexpr int k=74;
    float x=(u+.0011f*noise(u,v,86,283)+.00037f*noise(u,v,251,431))*k;
    float z=(v+.0009f*noise(u,v,118,457)+.00038f*noise(u,v,227,411))*k;
    int i=floor(x),j=floor(z);
    float d=4.f,d2=5.f,lx=0,lz=0;
    int a=0,b=0;
    for(int m=i-1;m<=i+1;m++)for(int t=j-1;t<=j+1;t++){
        int q=cycle(m,k);
        float dx=x-m-.18f-.64f*unit(q,t,12345),dz=z-t-.19f-.62f*unit(q,t,17414);
        float dd=dx*dx+dz*dz;
        if(dd<d){
            a=q;b=t;lx=dx;lz=dz;d2=d;d=dd;
        }else d2=min(d2,dd);
    }
    float phi=(unit(a,b,18771)-.5f)*1.68f;
    float spacing=3.25f+4.6f*unit(a,b,84311);
    float sx=spacing*(lx*cos(phi)+lz*sin(phi));
    float sz=spacing*(lz*cos(phi)-lx*sin(phi))*(.48f+.64f*unit(a,b,311));
    sx+=.49f*unit(a,int(floor(sz))+b*32,19225);
    int m=floor(sx),t=floor(sz);
    float h=unit(a*61+m,t+b*47,3141);
    float edge=ramp(.013f,.076f,min(abs(sx-round(sx)),abs(sz-round(sz))));
    float extent=ramp(.003f,.067f,d2-d);
    float crop=mix(h,unit(a,b,19162),.15f);
    return {crop,edge,extent,unit(a,b,1237),cos(sx*22.f+sz*.5f)};
}
rgb color(const Data&data,float u,float v,int x,int z){
    float hx=data.sample(data.heights,u+1.f/n,v)-data.sample(data.heights,u-1.f/n,v);
    float hz=data.sample(data.heights,u,v+1.f/n)-data.sample(data.heights,u,v-1.f/n);
    float h=data.sample(data.heights,u,v);
    float f=data.sample(data.woods,u,v);
    float slope=sqrt(hx*hx+hz*hz)/96.f;
    float vein=data.sample(data.runoff,u,v);
    float variation=.4f*noise(u,v,248,733)+.31f*noise(u,v,608,453)+.18f*noise(u,v,1399,222)+.11f*noise(u,v,2716,96);
    float moisture=.55f*noise(u,v,12,71)+.3f*noise(u,v,45,33)+.15f*variation;
    float grain=unit(x,z,237)-.5f;
    float bank=ramp(35,0,h);
    float hill=ramp(115,412,h);
    float steep=ramp(.082f,.32f,slope);
    Farm a=farmland(u,v);
    float forest=ramp(.455f,.629f,f+.18f*(variation-.5f)+.093f*vein+.037f*grain);
    float watercourse=ramp(.25f,.91f,vein);
    float garden=(1-ramp(.41f,.57f,f))*(1-.82f*steep)*(1-.88f*hill)*(1-.63f*bank);
    garden*=ramp(.12f,.65f,.64f*a.band+.36f*noise(u,v,34,485));
    // Muted pasture, stubble, rye, dark soil and sunlit wheat.
    rgb pasture=mix({109,115,64},{64,99,57},ramp(.23f,.74f,moisture));
    pasture=mix(pasture,{133,141,68},ramp(.31f,.72f,variation)*.58f);
    rgb cropColor=mix({68,95,45},{166,163,83},a.crop);
    cropColor=mix(cropColor,{201,166,104},ramp(.64f,.77f,a.crop));
    cropColor=mix(cropColor,{119,92,65},ramp(.89f,.96f,a.crop));
    cropColor=cropColor*(.90f+.17f*a.edge+.05f*a.plough);
    rgb c=mix(pasture,cropColor,garden*a.dist);
    rgb wild=mix({61,86,51},{91,122,60},moisture);
    c=mix(c,wild,.54f*(1-a.dist)*garden);
    c=mix(c,{44,87,60},watercourse*.75f);
    rgb grove=mix({36,66,42},{64,95,42},variation);
    grove=grove*(.86f+.28f*noise(u,v,875,716)+.21f*grain);
    c=mix(c,grove,forest);
    rgb scrag=mix({99,108,92},{137,133,115},variation);
    c=mix(c,scrag,.61f*steep+.31f*hill);
    c=mix(c,{80,112,78},.31f*bank);
    // Indirect shadow in local concavities, retaining live lighting in WebGL.
    float basin=0.f;
    for(int nhood:{1,3,8}){
        float s=float(nhood)/n;
        float sum=data.sample(data.heights,u-s,v)+data.sample(data.heights,u+s,v)
                 +data.sample(data.heights,u,v-s)+data.sample(data.heights,u,v+s)-4*h;
        basin+=clamp(sum/(64.f*nhood),-.16f,.28f);
    }
    float light=1.f-.31f*basin+.27f*(variation-.5f)+.107f*grain;
    return c*light;
}
int main(int argc,char**argv){
    Data data;
    if(!data.load())return 1;
    int size=argc>1?atoi(argv[1]):3072;
    vector<uint8_t> pixels(3*size*size);
    #pragma omp parallel for schedule(static)
    for(int row=0;row<size;row++)for(int col=0;col<size;col++){
        float u=(col+.5f)/size,v=(row+.5f)/size;
        rgb c=color(data,u,v,col,row);
        int i=(row*size+col)*3;
        for(float a:{c.r,c.g,c.b})pixels[i++]=uint8_t(clamp(a+.5f,0.f,255.f));
    }
    fwrite(pixels.data(),1,pixels.size(),stdout);
}
