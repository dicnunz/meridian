// Diffuse light transport for the launch hall. Feed with tools/lightmap.js.
// Separate sky, overhead and practical emitters so weather and time remain
// adjustable. Static geometry only. All distances are in metres.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>
#include <array>
#include <cstdio>
#include <cstdlib>
#include <omp.h>
using namespace std;

struct V {
    float x=0,y=0,z=0;
    V operator+(V b) const{return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b) const{return {x-b.x,y-b.y,z-b.z};}
    V operator*(float s) const{return {x*s,y*s,z*s};}
    V& operator+=(V b){x+=b.x;y+=b.y;z+=b.z;return *this;}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float norm(V a){return sqrtf(dot(a,a));}
V unit(V a){return a*(1.f/max(.000001f,norm(a)));}
float sat(float x){return min(1.f,max(0.f,x));}
V blend(V a,V b,float f){return a+(b-a)*f;}
struct Quad {
    V p[4]; V tint; float material,x,y,w,h;
    int at(int a,int b,int size)const{return int(x)+(w<h?b:a)+size*(int(y)+(w<h?a:b));}
    V point(float u,float v)const{
        return p[0]*(1-max(u,v))+p[1]*max(0.f,u-v)+p[2]*min(u,v)+p[3]*max(0.f,v-u);
    }
};
static_assert(sizeof(Quad)==80);
struct Aux {V n,u,v,col;float albedo;};
struct Tri {unsigned a,b,c;};
struct Task {int face,j;};
vector<Quad> polys;
vector<Aux> frames;
int S,border,faceCount;
RTCDevice device;
RTCScene scene;
uint32_t hash32(uint32_t i){
    i=(i^61u)^(i>>16u);i*=9u;i^=i>>4u;i*=0x27d4eb2du;i^=i>>15u;return i;
}
float random01(uint32_t i){return float(hash32(i)>>8u)*(1.f/16777216.f);}
struct RN{
    uint32_t seed;
    float next(){seed=seed*1664525u+1013904223u;return float(seed>>8)*(1.f/16777216.f);}
    float one(){return 2.f*next()-1.f;}
};
const float pi=3.14159265358979323846f;
struct Table{
    vector<V> vectors;
    Table(int num){
        for(int i=0;i<num;i++){
            float angle=2*pi*.6180339887498948f*i;
            float u=(i+.5f)/num;
            vectors.push_back({sqrtf(u)*cosf(angle),sqrtf(u)*sinf(angle),sqrtf(1-u)});
        }
    }
};
RTCRay ray(V p,V d,float distance){
    RTCRay r;
    r.org_x=p.x;r.org_y=p.y;r.org_z=p.z;r.tnear=.0019f;
    r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.time=0;
    r.tfar=distance;r.mask=~0u;r.id=0;r.flags=0;
    return r;
}
bool clear(V p,V d,float distance){
    auto r=ray(p,d,distance);
    rtcOccluded1(scene,&r);
    return r.tfar>0;
}
int trace(V p,V d,float &u,float &v,float &distance){
    RTCRayHit h;
    h.ray=ray(p,d,distance);
    h.hit.geomID=RTC_INVALID_GEOMETRY_ID;
    rtcIntersect1(scene,&h);
    if(h.hit.geomID==RTC_INVALID_GEOMETRY_ID)return -1;
    distance=h.ray.tfar;
    if(h.hit.primID%2==0){
        u=h.hit.u+h.hit.v;v=h.hit.v;
    }else{
        u=h.hit.u;v=h.hit.u+h.hit.v;
    }
    return h.hit.primID/2;
}
void build(){
    device=rtcNewDevice(nullptr);scene=rtcNewScene(device);
    auto geom=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
    auto points=(V*)rtcSetNewGeometryBuffer(geom,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,sizeof(V),4*faceCount);
    auto ids=(Tri*)rtcSetNewGeometryBuffer(geom,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,sizeof(Tri),2*faceCount);
    for(int i=0;i<faceCount;i++){
        for(int j=0;j<4;j++)points[i*4+j]=polys[i].p[j];
        unsigned n=i*4;
        ids[2*i]={n,n+1,n+2};ids[2*i+1]={n,n+2,n+3};
    }
    rtcSetSceneFlags(scene,RTC_SCENE_FLAG_ROBUST);
    rtcCommitGeometry(geom);
    rtcAttachGeometry(scene,geom);rtcReleaseGeometry(geom);rtcCommitScene(scene);
    frames.resize(faceCount);
    // Beams and two-sided sheet steel need the more exposed hemisphere.
    const Table hemi(19);
    #pragma omp parallel for schedule(dynamic,32)
    for(int i=0;i<faceCount;i++){
        const Quad &q=polys[i];
        V a=q.p[1]-q.p[0],b=q.p[3]-q.p[0],c=q.p[2]-q.p[0];
        V n=unit(cross(a,c)+cross(c,b));
        if(norm(n)<.01f)n={0,1,0};
        V u=unit(cross(n,fabs(n.y)>.916f?V{1,0,0}:V{0,1,0})),v=cross(n,u);
        V p=(q.p[0]+q.p[1]+q.p[2]+q.p[3])*.25f;
        float side=0;
        for(auto h:hemi.vectors)for(float sign:{-1.f,1.f}){
            V d=u*h.x+v*h.y+n*(h.z*sign);
            float s,t,r=7.f;
            trace(p+n*(.001f*sign),d,s,t,r);
            side+=sign*r/(.338f+r);
        }
        if(side<-.417f)n=n*(-1.f);
        V emit={};
        if(q.material==6)emit={0,.09f,1.331f};
        if(q.material==7)emit={0,1.216f,.061f};
        if(q.material>=32)emit={0,.289f,.092f};
        float shade=dot(q.tint,{.294f,.595f,.111f});
        float albedo=.023f+.851f*min(.79f,shade*shade);
        frames[i]={n,u,v,emit,albedo};
    }
}
V indirect(vector<V>const& light,int i,float u,float v){
    auto &q=polys[i];
    if(q.w<1)return frames[i].col;
    float x=sat(u)*(q.w-1),y=sat(v)*(q.h-1);
    int x0=min(int(q.w)-2,int(x)),y0=min(int(q.h)-2,int(y));
    int k=q.at(x0,y0,S),du=q.w<q.h?S:1,dv=q.w<q.h?1:S;
    return blend(blend(light[k],light[k+du],x-x0),
                 blend(light[k+dv],light[k+du+dv],x-x0),y-y0)*frames[i].albedo;
}
struct Source {V pos;float strength;V area;float warmth;};
vector<Source> lamps;
void fixtures(){
    for(float s:{-1.f,1.f}){
        for(float x:{6.07f,18.29f,30.45f,42.61f})for(int i=0;i<6;i++){
            float z=-19.59f+9.075f*i,h=19.96f-8.531f*(x/48)*(x/48);
            lamps.push_back({{x*s,h-1.411f,z},11.71f,{.31f,.04f,3.971f},.241f});
        }
        for(int j=0;j<7;j++){
            lamps.push_back({{46.11f*s,9.377f,-21.15f+7.771f*j},4.876f,{.911f,.01f,2.361f},.793f});
        }
        for(int j=0;j<4;j++){
            lamps.push_back({{s*(4.6f+11.76f*j),.5f,-23.29f},.761f,{4.961f,.07f,.117f},.97f});
        }
        lamps.push_back({{s*11.4f,5.27f,24.242f},5.874f,{.11f,3.91f,.12f},.95f});
        lamps.push_back({{s*5.812f,9.145f,25.627f},5.13f,{1.47f,1.61f,.03f},.465f});
        lamps.push_back({{s*6.067f,5.223f,13.787f},2.17f,{.32f,.02f,3.217f},.71f});
        lamps.push_back({{s*2.371f,2.766f,10.839f},.77f,{.45f,.45f,.1f},.034f});
        lamps.push_back({{s*40.119f,3.22f,1.272f},2.43f,{.04f,.33f,3.21f},.197f});
        for(int j=0;j<2;j++)lamps.push_back({{s*28.41f,5.63f,24.134f+j*2.168f},3.76f,{4.81f,.31f,.02f},.793f});
    }
    lamps.push_back({{0,2.578f,10.324f},.713f,{.62f,.41f,.13f},.007f});
    lamps.push_back({{0,4.41f,-23.19f},2.314f,{1.71f,.156f,.01f},.81f});
}

V lighting(V p,V n,RN& gen){
    V c={};
    for(const auto &light:lamps){
        V d=light.pos-p;
        float q=dot(n,d);
        if(q<-.31f)continue;
        float sq=dot(d,d);
        float estimate=light.strength/(sq+1.f);
        float accept=sat(estimate*830.f+.03f);
        if(accept<1.f&&gen.next()>accept)continue;
        int samples=clamp(int(274*estimate+.5f),1,7);
        float sum=0;
        for(int k=0;k<samples;k++){
            auto a=light.area;
            V to=d+V{gen.one()*a.x,gen.one()*a.y,gen.one()*a.z};
            float range=norm(to);
            V l=to*(1.f/max(.0001f,range));
            float weight=max(0.f,dot(n,l));
            if(weight>.001f&&clear(p,l,range-.014f))
                sum+=weight*light.strength/(1.25f+range*range);
        }
        sum/=accept*samples;
        c.y+=sum*(1.f-light.warmth);
        c.z+=sum*light.warmth;
    }
    return c;
}
vector<V> gather(int pass,int spp,const vector<Task>& work,const vector<V>& light){
    double start=omp_get_wtime();
    Table hemi(spp);
    vector<V> next(S*S);
    #pragma omp parallel for schedule(dynamic,16)
    for(size_t j=0;j<work.size();j++){
        const auto job=work[j];
        const int i=job.face;
        const auto &q=polys[i];
        const auto &basis=frames[i];
        V n=basis.n;
        for(int x=0;x<q.w;x++){
            const int k=q.at(x,job.j,S);
            float s=clamp(x/(q.w-1.f),.0093f/max(q.w,2.f),1.f-.0093f/max(q.w,2.f));
            float t=clamp(job.j/(q.h-1.f),.0093f/max(q.h,2.f),1.f-.0093f/max(q.h,2.f));
            V p=q.point(s,t)+n*.00152f;
            RN r{hash32(91121807u*pass+k)};
            V c={};
            float angle=random01(k+pass*443117u)*2*pi;
            auto u=basis.u*cosf(angle)+basis.v*sinf(angle);
            auto v=basis.u*(-sinf(angle))+basis.v*cosf(angle);
            float ambient=0;
            for(V h:hemi.vectors){
                V d=u*h.x+v*h.y+n*h.z;
                float a=0,b=0,len=260.f;
                int hit=trace(p,d,a,b,len);
                if(hit==-1){
                    if(pass==0)c.x+=.631f+.331f*max(0.f,d.y)+.224f*max(0.f,-d.z);
                }else if(pass==0){
                    c+=frames[hit].col;
                }else if(hit!=i)c+=indirect(light,hit,a,b);
                ambient+=len/(len+.651f);
            }
            c=c*(1.f/spp);
            if(pass==0){
                ambient/=spp;
                c+=V{.024f,.061f,.037f}*ambient;
                c+=lighting(p,n,r);
            }
            next[k]=c;
        }
    }
    fprintf(stderr,"pass %d cast %d samples in %.2fs\n",pass,spp,omp_get_wtime()-start);
    // Filter within the chart only, respecting visibility boundaries.
    vector<V> filtered(S*S);
    #pragma omp parallel for schedule(dynamic,32)
    for(size_t j=0;j<work.size();j++){
        auto job=work[j];
        auto &q=polys[job.face];
        for(int x=0;x<q.w;x++){
            const int y=job.j,k=q.at(x,y,S);
            const V centre=next[k];
            V c={};float weight=0;
            const int rad=pass?3:2;
            for(int v=max(0,y-rad);v<=min(int(q.h)-1,y+rad);v++){
                for(int u=max(0,x-rad);u<=min(int(q.w)-1,x+rad);u++){
                    V sample=next[q.at(u,v,S)],d=sample-centre;
                    float dx=u-x,dy=v-y;
                    float variance=(pass?194.f:36.f)*dot(d,d);
                    float w=1.f/(1.f+.446f*(dx*dx+dy*dy)+variance*variance);
                    c+=sample*w;weight+=w;
                }
            }
            filtered[k]=c*(1.f/weight);
        }
    }
    return filtered;
}


void pack(const vector<V>& map){
    vector<unsigned char> bytes(S*S*3);
    auto byte=[](float f){return (unsigned char)roundf(255.f*sqrtf(sat(f*.6328125f)));};
    for(auto q:polys)if(q.w>0){
        int w=q.w,h=q.h;
        for(int j=-border;j<h+border;j++)for(int i=-border;i<w+border;i++){
            V c=map[q.at(clamp(i,0,w-1),clamp(j,0,h-1),S)];
            int id=q.at(i,j,S);
            bytes[id*3]=byte(c.x);
            bytes[id*3+1]=byte(c.y);
            bytes[id*3+2]=byte(c.z);
        }
    }
    fwrite(bytes.data(),1,bytes.size(),stdout);
}
int main(int argc,char** argv){
    const int spp=argc>1?atoi(argv[1]):144;
    const int passes=argc>2?atoi(argv[2]):3;
    if(spp<1||passes<1)return 1;
    double start=omp_get_wtime();
    if(fread(&S,4,1,stdin)!=1||fread(&border,4,1,stdin)!=1||fread(&faceCount,4,1,stdin)!=1)return 1;
    if(S<=0||S>8192||faceCount<=0||faceCount>500000||border<0||border>12)return 1;
    polys.resize(faceCount);
    if(fread(polys.data(),sizeof(Quad),faceCount,stdin)!=(unsigned)faceCount)return 1;
    fixtures();
    build();
    vector<V> light(S*S),sum(S*S);
    vector<Task> jobs;
    int pixels=0;
    for(int i=0;i<faceCount;i++){
        const auto &q=polys[i];
        for(int j=0;j<q.h;j++)jobs.push_back({i,j});
        pixels+=q.w*q.h;
    }
    fprintf(stderr,"%d panels, %d fixtures, %d pixels. Scene setup %.2fs\n",faceCount,int(lamps.size()),pixels,omp_get_wtime()-start);
    for(int p=0;p<passes;p++){
        int n=max(spp/(p+1),4);
        light=gather(p,n,jobs,light);
        for(size_t i=0;i<light.size();i++)sum[i]+=light[i];
    }
    pack(sum);
    rtcReleaseScene(scene);rtcReleaseDevice(device);
    fprintf(stderr,"Completed %.2fs\n",omp_get_wtime()-start);
    return 0;
}
