// Aerial canopy, using periodic crown height fields and directional shadow tests.
// R = dense forest light, G = scattered tree light, B = scattered leaf cover.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;
constexpr int w=1024;
constexpr int at(int i,int j){return (j&(w-1))*w+(i&(w-1));}
mt19937 engine(55623);
float random01(){return (float(engine())+.5f)/4294967296.f;}
float tau=6.283185307f;
struct Stand{
    vector<float> height=vector<float>(w*w,0);
    vector<float> grain=vector<float>(w*w,1);
    void lobe(float x,float y,float r,float h,float g){
        for(int j=floor(y-r);j<=ceil(y+r);j++)for(int i=floor(x-r);i<=ceil(x+r);i++){
            float f=1-((x-i)*(x-i)+(y-j)*(y-j))/(r*r);
            if(f<0)continue;
            float th=h+r*sqrt(f)+1.6f*random01()-.8f;
            int k=at(i,j);
            if(th>height[k]){
                height[k]=th;
                grain[k]=g*(.84f+.34f*random01());
            }
        }
    }
    void crown(float x,float y,float w,float g){
        float h=w*(1.48f+random01()*.84f);
        float phase=random01()*tau;
        int count=14+int(random01()*20);
        for(int i=0;i<count;i++){
            float n=(float(i)+.5f)/count;
            float radius=sqrt(n)*w;
            float a=phase+i*2.4f;
            float y0=h+w*(.68f-.94f*n)+.37f*w*random01();
            float r=w*(.132f+.234f*random01());
            lobe(x+radius*cos(a),y+radius*sin(a),r,y0,g*(.89f+.24f*random01()));
            for(int j=0;j<7;j++){
                float b=j*2.43f,r1=r*(.54f+.55f*random01());
                lobe(x+radius*cos(a)+r1*cos(b),y+radius*sin(a)+r1*sin(b),r*.47f,y0+r*.27f,g);
            }
        }
    }
    uint8_t light(int x,int z) const{
        int index=at(x,z);
        float h=height[index];
        float ao=0,sun=1;
        for(int t=1;t<138;t+=2){
            float block=height[at(x+int(round(.88f*t)),z-int(round(.48f*t)))]-h-.89f*t;
            sun=min(sun,clamp(1-block/(1.34f+.08f*t),0.f,1.f));
            if(sun<=.001f)break;
        }
        for(int k=0;k<8;k++){
            float a=tau*k/8,c=cos(a),s=sin(a),knee=0.f;
            for(float r:{3.f,7.f,15.f,34.f}){
                float slope=(height[at(x+round(c*r),z+round(s*r))]-h)/r;
                knee=max(knee,slope);
            }
            ao+=knee/sqrt(1+knee*knee);
        }
        float dx=height[at(x-1,z)]-height[at(x+1,z)];
        float dz=height[at(x,z-1)]-height[at(x,z+1)];
        float facing=(1.85f+dx*.88f-dz*.48f)/sqrt(dx*dx+dz*dz+4);
        float flat=h<.01f;
        float diffuse=flat?(sun*.51f+.52f):(.5f+sun*(.37f+.51f*max(.0f,facing)));
        return uint8_t(clamp(diffuse*(1-.053f*ao)*grain[index]*(flat?125.f:121.f),0.f,255.f));
    }
};
int main(){
    Stand forest,meadow;
    for(int k=0;k<2430;k++){
        float x=w*random01(),y=w*random01(),r=4.2f+12.8f*random01();
        float g=.76f+.46f*random01();
        forest.crown(x,y,r,g);
        if(k<127)meadow.crown(x,y,r,g);
    }
    vector<uint8_t> out(w*w*3);
    #pragma omp parallel for schedule(static)
    for(int y=0;y<w;y++)for(int x=0;x<w;x++){
        int j=y*w+x;
        out[3*j]=forest.light(x,y);
        out[3*j+1]=meadow.light(x,y);
        out[3*j+2]=meadow.height[j]>.01f?255:0;
    }
    fwrite(out.data(),1,out.size(),stdout);
}
