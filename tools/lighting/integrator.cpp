// Static diffuse solution for independent playable rooms.
// build with tools/lighting/build.sh. Input is the metric, pre-batch geometry.
// Each pass gathers at the original texel positions. No camera is involved.
#include <embree4/rtcore.h>
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <omp.h>
#include <vector>
#include <string>
#include <stdexcept>
using namespace std;

constexpr float tau=6.283185307179586f;
struct V {
    float x=0,y=0,z=0;
    V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float s)const{return {x*s,y*s,z*s};}
    V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
    V& operator+=(V b){x+=b.x;y+=b.y;z+=b.z;return *this;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float energy(V v){return .259f*v.x+.637f*v.y+.104f*v.z;}
V cross(V a,V b){return {a.y*b.z-b.y*a.z,a.z*b.x-b.z*a.x,a.x*b.y-a.y*b.x};}
float length(V a){return sqrtf(dot(a,a));}
float sat(float v){return clamp(v,0.f,1.f);}
V unit(V a){return a*(1.f/max(1.e-9f,length(a)));}
float sq(float v){return v*v;}
uint32_t scramble(uint32_t a){
    a=(a^(a>>16))*0x7feb352dU;
    a=(a^(a>>15))*0x846ca68bU;
    return a^(a>>16);
}
float noise(uint32_t seed){return (scramble(seed)>>8)*5.96046447754e-8f;}
float frac(float x){return x-floorf(x);}
struct Pair {
    V sky,lamp;
    Pair operator+(Pair b)const{return {sky+b.sky,lamp+b.lamp};}
    Pair operator*(float s)const{return {sky*s,lamp*s};}
    Pair operator*(V c)const{return {sky*c,lamp*c};}
    Pair& operator+=(Pair b){sky+=b.sky;lamp+=b.lamp;return *this;}
};
Pair blend(Pair a,Pair b,float f){return a*(1.f-f)+b*f;}
int width,height,gutter;
struct Surface {
    V corner[4], reflectance;
    float material,x,y,w,h,form,inactive,reverse,flag;
    int at(int u,int v)const{
        return int(x)+(w<h?v:u)+width*(int(y)+(w<h?u:v));
    }
    // Barycentric interpolation, matching triangles 012 and 023 even for
    // the collapsed end of a cap, an arch, or a tapered furniture leg.
    V point(float u,float v)const{
        return corner[0]*(1.f-max(u,v))+corner[1]*max(0.f,u-v)+corner[2]*min(u,v)+corner[3]*max(0.f,v-u);
    }
    V site(int i,int j)const{
        float u=(i+.422f)/(w-.156f),v=(j+.422f)/(h-.156f);
        if(dot(corner[2]-corner[3],corner[2]-corner[3])<1.e-13f && v>u) v=u*.875f;
        return point(u,v);
    }
};
struct Emitter {
    V o;float r; V power; float directivity; V axis;
};
struct Axis {V u,v,n;};
struct Span {int face,row;};
struct Tri {unsigned a,b,c;};
static_assert(sizeof(Surface)==96 && sizeof(Emitter)==44 && sizeof(Pair)==24);
RTCScene scene;
RTCDevice device;
vector<Surface> polys;
vector<Axis> frames;
vector<Span> jobs;
vector<array<V,4>> curves;
Axis tangentFrame(V n){
    V u=unit(cross(abs(n.y)>.87f?V{1,0,0}:V{0,1,0},n));
    return {u,cross(n,u),n};
}
V surfaceNormal(int face,float u,float v){
    const V* c=curves[face].data();
    return unit(c[0]*(1.f-max(u,v))+c[1]*max(0.f,u-v)+c[2]*min(u,v)+c[3]*max(0.f,v-u));
}
vector<Emitter> lights;
using Image=vector<Pair>;

RTCRay ray(V p,V dir,float end){
    RTCRay r{};
    r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;r.tnear=.00034f;
    r.dir_x=dir.x;r.dir_y=dir.y;r.dir_z=dir.z;r.tfar=end;r.mask=~0u;
    return r;
}
bool visible(V p,V d,float end){
    auto r=ray(p,d,end);
    rtcOccluded1(scene,&r);
    return r.tfar>0;
}
int intersect(V p,V d,float& u,float& v,float& dist){
    RTCRayHit h;
    h.ray=ray(p,d,dist);
    h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&h);
    if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)return -1;
    dist=h.ray.tfar;
    if(h.hit.primID%2==0){u=h.hit.u+h.hit.v;v=h.hit.v;}
    else{u=h.hit.u;v=h.hit.u+h.hit.v;}
    return int(h.hit.primID/2);
}
float opening(V p,V n){
    if(visible(p,n,1.6f))return 1.61f;
    float u,v,d=1.6f;
    intersect(p,n,u,v,d);
    return d;
}

void assemble(){
    device=rtcNewDevice(nullptr);
    if(!device)throw runtime_error("Cannot initialise trace device");
    scene=rtcNewScene(device);
    rtcSetSceneFlags(scene,RTC_SCENE_FLAG_ROBUST);
    rtcSetSceneBuildQuality(scene,RTC_BUILD_QUALITY_HIGH);
    RTCGeometry geometry=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    auto vert=static_cast<V*>(rtcSetNewGeometryBuffer(geometry,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,4*polys.size()));
    auto idx=static_cast<Tri*>(rtcSetNewGeometryBuffer(geometry,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,2*polys.size()));
    for(unsigned k=0;k<polys.size();k++){
        const auto& s=polys[k];
        for(unsigned j=0;j<4;j++)vert[4*k+j]=s.corner[s.inactive?0:j];
        unsigned a=4*k;
        idx[k*2]={a,a+1,a+2};
        idx[k*2+1]={a,a+2,a+3};
        for(int row=0;row<int(s.h);row++)jobs.push_back({int(k),row});
    }
    rtcCommitGeometry(geometry);
    rtcAttachGeometry(scene,geometry);
    rtcReleaseGeometry(geometry);
    rtcCommitScene(scene);
    if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw runtime_error("Unexpected acceleration structure error");
    for(const auto& s:polys){
        const V* c=s.corner;
        V n=unit(cross(c[2]-c[0],c[3]-c[1]));
        // Beam sections run along the axis before crossing the face.
        if(s.form==3)n=n*(-1.f);
        if(s.form==1 && !s.reverse && s.w>0){
            V p=s.point(.526f,.311f);
            if(opening(p,n*(-1.f))>1.19f*opening(p,n)+.001f)n=n*(-1.f);
        }
        if(s.reverse==1 || (s.reverse==2 && n.y>0))n=n*(-1.f);
        if(s.flag>0&&dot(n,surfaceNormal(frames.size(),.5f,.5f))<0)n=n*(-1.f);
        frames.push_back(tangentFrame(n));
    }
}

// Sample luminous discs and strips directly, keeping their radiance in a
// second image to allow a live change of time, colour and power.
V practicals(V p,V n,int count,uint32_t seed){
    V light;
    for(const Emitter& l:lights){
        V line=l.o-p;
        float cos0=dot(n,line);
        if(cos0 < -l.r-abs(dot(n,l.axis)))continue;
        float axis2=dot(l.axis,l.axis);
        V near=line-l.axis*clamp(dot(line,l.axis)/max(.000001f,axis2),-1.f,1.f);
        if(dot(near,near)>l.power.x*2300.f) continue;
        V d=unit(line),u=unit(cross(d,abs(d.y)>.87f?V{0,0,1}:V{0,1,0})),v=cross(d,u);
        float loc=noise(seed);
        float angle=noise(seed+357)*tau;
        seed=scramble(seed+43);
        // Keep the full shadow penumbra estimate near a fitting. On larger
        // bakes exchange samples under very small solid angles for extra
        // hemispherical paths. Keep strip lights and strong lamps longer.
        float range=6.5f+min(8.f,sqrtf(l.power.x)*1.741f);
        float span=max(.156f,min(1.f,range/sqrtf(.0001f+dot(near,near))));
        int nDisk=count>4 ? max(2,int(count*span+.5f)) : count;
        int N=axis2>1 ? nDisk*2: nDisk;
        float integrate=0;
        for(int k=0;k<N;k++){
            float r=l.r*sqrtf((k+.5f)/N);
            float a=angle+float(k)*2.39996323f;
            float offset=2*frac(loc+k*.754877666f)-1.f;
            V L=line+u*(cosf(a)*r)+v*(sinf(a)*r)+l.axis*offset;
            float cosI=dot(n,L);
            if(cosI<=0)continue;
            float d2=dot(L,L);
            float len=sqrtf(d2);
            if(len<.0005f)continue;
            L=L*(1.f/len);
            float falloff=1.f-l.directivity*(1.f-max(0.f,L.y));
            if(falloff<.002f)continue;
            if(!visible(p,L,len-.001f))continue;
            integrate+=cosI*falloff/(len*(d2+.67f*sq(l.r)+.024f));
        }
        light+=l.power*(integrate/N);
    }
    return light;
}
V outside(V d){
    float sun=max(.0f,d.x*.693f+d.y*.654f-d.z*.303f);
    float soft=powf(sun,12.f)*.414f;
    float sky=.72f+.42f*sat(d.y);
    V high=V{.675f,.963f,1.292f}*sky+V{1.f,.9f,.737f}*soft;
    float towardsSky=sat(.52f+d.y*7.6f);
    return high*towardsSky + V{.296f,.319f,.207f}*(1.f-towardsSky);
}
Pair sample(const Surface& s,float u,float v,const Image& field){
    float x=clamp(u*(s.w-.156f)-.422f,0.f,s.w-1);
    float y=clamp(v*(s.h-.156f)-.422f,0.f,s.h-1);
    int a=int(x),b=int(y);
    int a2=min(int(s.w)-1,a+1), b2=min(int(s.h)-1,b+1);
    return blend(
         blend(field[s.at(a,b)],field[s.at(a2,b)],x-a),
         blend(field[s.at(a,b2)],field[s.at(a2,b2)],x-a),y-b
    );
}
vector<V> hemisphere(int n){
    vector<V> v;
    for(int i=0;i<n;i++){
        float r=(i+.5f)/n, t=2.39996323f*i;
        v.push_back({cosf(t)*sqrtf(r),sinf(t)*sqrtf(r),sqrtf(1-r)});
    }
    return v;
}

void solve(int bounce,int samples,int emit,const Image& field,const Image& first,Image& next){
    auto disk=hemisphere(samples);
    #pragma omp parallel for schedule(dynamic,8)
    for(int task=0;task<int(jobs.size());task++){
        auto [k,j]=jobs[task];
        const auto& f=polys[k];
        Axis frame=frames[k];
        for(int i=0;i<int(f.w);i++){
            int pixel=f.at(i,j);
            V p=f.site(i,j)+frames[k].n*.000227f;
            if(f.flag>0){
                V n=surfaceNormal(k,(i+.422f)/(f.w-.156f),(j+.422f)/(f.h-.156f));
                frame=tangentFrame(n);
            }
            uint32_t seed=pixel+bounce*1335621647u;
            // A Cranley-Patterson rotation keeps the estimate decorrelated
            // between adjacent texels and between successive gathers.
            float turn=noise(seed)*tau;
            float cs=cosf(turn),sn=sinf(turn);
            V x=frame.u*cs+frame.v*sn, y=frame.v*cs-frame.u*sn;
            Pair sum{};
            for(V s:disk){
                V ray=x*s.x+y*s.y+frame.n*s.z;
                float a,b,d=496.f;
                int hit=intersect(p,ray,a,b,d);
                if(hit<0){
                    if(bounce==0)sum.sky+=outside(ray);
                    continue;
                }
                if(bounce==0||hit==k)continue;
                auto& target=polys[hit];
                // For a concealed face with no light coordinates use a
                // small exterior return where the ray can escape the room.
                if(!target.w){
                    if(d>3.f)sum.sky+=target.reflectance*.089f;
                    continue;
                }
                if(dot(ray,frames[hit].n)>.071f)continue;
                sum+=sample(target,a,b,field)*target.reflectance;
            }
            sum=sum*(1.f/samples);
            if(!bounce)sum.lamp=practicals(p,frame.n,emit,seed+97821);
            else sum+=first[pixel];
            next[pixel]=sum;
        }
    }
}

// Short range à trous filter on each chart. Never cross a UV seam or
// mix the lamp and sky gradients. Work in a compressed energy domain.
void filter(Image& pixels,int stride,float strength){
    const array<float,5> kernel={1,4,6,4,1};
    Image tmp(pixels.size());
    for(int dir=0;dir<2;dir++){
        #pragma omp parallel for schedule(dynamic,16)
        for(int t=0;t<int(jobs.size());t++){
            auto [k,j]=jobs[t];
            auto& f=polys[k];
            for(int i=0;i<int(f.w);i++){
                int pixel=f.at(i,j);
                auto p=pixels[pixel];
                V sky{},lamp{};
                float a=0,b=0;
                auto edge=[&](float delta){
                    return 1.f/(1.f+strength*delta*delta);
                };
                float s=sqrtf(max(0.f,energy(p.sky)));
                float l=sqrtf(max(0.f,energy(p.lamp)));
                for(int r=-2;r<=2;r++){
                    int x=clamp(i+stride*r*(1-dir),0,int(f.w)-1);
                    int y=clamp(j+stride*r*dir,0,int(f.h)-1);
                    auto q=pixels[f.at(x,y)];
                    float w=kernel[r+2];
                    float u=w*edge(s-sqrtf(max(0.f,energy(q.sky))));
                    float v=w*edge((l-sqrtf(max(0.f,energy(q.lamp))))/(1.f+.95f*l));
                    sky+=q.sky*u;lamp+=q.lamp*v;
                    a+=u;b+=v;
                }
                tmp[pixel]={sky*(1.f/a),lamp*(1.f/b)};
            }
        }
        pixels.swap(tmp);
    }
}

void store(const string& file,const Image& pixels){
    int offset=width*height;
    vector<uint8_t> output(offset*6);
    long long n=0;
    double sky=0,lamp=0;
    float peak1=0,peak2=0;
    for(const auto& f:polys)if(f.w>0){
        for(int y=-gutter;y<int(f.h)+gutter;y++)
        for(int x=-gutter;x<int(f.w)+gutter;x++){
            int p=f.at(x,y);
            int source=f.at(clamp(x,0,int(f.w)-1),clamp(y,0,int(f.h)-1));
            const auto& px=pixels.at(source);
            auto encode=[&](V c,int dst,float factor){
                auto at=[&](float v){return uint8_t(255.f*sat(sqrtf(max(0.f,v))/factor)+.5f);};
                output.at(3*dst)=at(c.x);
                output.at(3*dst+1)=at(c.y);
                output.at(3*dst+2)=at(c.z);
            };
            encode(px.sky,p,1.35f);
            encode(px.lamp,p+offset,2.41f);
            if(source==p){
                n++;sky+=energy(px.sky);lamp+=energy(px.lamp);
                peak1=max(peak1,energy(px.sky));peak2=max(peak2,energy(px.lamp));
            }
        }
    }
    auto fd=fopen(file.c_str(),"wb");
    if(!fd || fwrite(output.data(),1,output.size(),fd)!=output.size())throw runtime_error("Could not write light data");
    fclose(fd);
    printf("%lld samples. Mean sky %.4f practical %.4f. Peaks %.4f %.4f\n",n,sky/n,lamp/n,peak1,peak2);
}
#include "probes.hpp"
int main(int argc,char**argv){
    if(argc<3){
        fprintf(stderr,"Input.bin Output.rgb [direct samples] [indirect] [bounces] [lamp]\n");
        return 1;
    }
    setbuf(stdout,nullptr);
    auto file=fopen(argv[1],"rb");
    auto read=[&](auto *p,size_t n){
        if(!file||fread(p,sizeof(*p),n,file)!=n)throw runtime_error("Invalid input");
    };
    uint32_t header[5];
    read(header,5);
    width=header[0];height=header[1];gutter=header[2];
    polys.resize(header[3]);lights.resize(header[4]);
    read(polys.data(),polys.size());read(lights.data(),lights.size());
    curves.resize(polys.size());
    for(size_t j=0;j<polys.size();j++)if(polys[j].flag>0)read(curves[j].data(),4);
    fclose(file);
    int direct=argc>3?atoi(argv[3]):160, indirect=argc>4?atoi(argv[4]):90;
    int passes=argc>5?atoi(argv[5]):3, emitterSamples=argc>6?atoi(argv[6]):16;
    double begin=omp_get_wtime();
    assemble();
    printf("%s %d x %d. %zu faces %zu emitters. %d threads\n",argv[1],width,height,polys.size(),lights.size(),omp_get_max_threads());
    if(direct==0 && argc>7) {
        Image field=readSheet(argv[2]);
        probeField(argv[7],field,argc>8?atoi(argv[8]):384,emitterSamples);
        rtcReleaseScene(scene);
        rtcReleaseDevice(device);
        printf("Read precomputed surface solution. Field took %.3fs\n",omp_get_wtime()-begin);
        return 0;
    }
    Image directField(width*height),field(width*height),next(width*height);
    for(int pass=0;pass<=passes;pass++){
        double start=omp_get_wtime();
        int count=pass==0?direct:pass==passes?indirect:max(6,indirect/2);
        solve(pass,count,emitterSamples,field,directField,next);
        filter(next,1,pass==0?42.f:85.f);
        if(pass==0 || pass==passes)filter(next,2,pass==0?177.f:284.f);
        if(pass==0)directField=next;
        next.swap(field);
        printf("Pass %d  %d directions  %.2fs\n",pass,count,omp_get_wtime()-start);
    }
    store(argv[2],field);
    if(argc>7)probeField(argv[7],field,argc>8?atoi(argv[8]):500,emitterSamples);
    rtcReleaseScene(scene);
    rtcReleaseDevice(device);
    printf("Finished %s after %.3fs\n",argv[2],omp_get_wtime()-begin);
}
