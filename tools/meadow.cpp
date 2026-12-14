// Original turf atlas. Each plant is grown along centre lines with a
// changing blade width, curl and venation. Coordinates are millimetres.
// The alpha channel is supersampled, so thin curved stems survive a mip.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>

using std::min;
using std::max;
using std::sin;
using std::cos;
using std::abs;
constexpr double tau=6.283185307179586;
constexpr int W=640,H=448,N=3;
struct Vec {double x,y;};
struct Tint {double r,g,b;};
struct Pixel {uint8_t r,g,b,a;};
Vec operator+(Vec a,Vec b){return {a.x+b.x,a.y+b.y};}
Vec operator-(Vec a,Vec b){return {a.x-b.x,a.y-b.y};}
Vec operator*(Vec p,double a){return {p.x*a,p.y*a};}
Tint operator+(Tint a,Tint b){return {a.r+b.r,a.g+b.g,a.b+b.b};}
Tint operator*(Tint p,double a){return {p.r*a,p.g*a,p.b*a};}
Tint mix(Tint a,Tint b,double f){return a*(1.-f)+b*f;}
uint8_t pack(double q){return uint8_t(std::clamp(q+.5,.0,255.));}
Pixel color(Tint h,int alpha=255){return {pack(h.r),pack(h.g),pack(h.b),uint8_t(alpha)};}
Vec dir(double angle){return {sin(angle),cos(angle)};}
struct Tuft {
    uint32_t state;
    std::vector<Pixel> field;
    explicit Tuft(uint32_t seed):state(seed),field(W*H*N*N){}
    double rnd(){
        state^=state<<13;state^=state>>17;state^=state<<5;
        return (state>>9)/8388608.;
    }
    double span(double a,double b){return a+rnd()*(b-a);}
    void stroke(Vec a,Vec b,double wa,double wb,Tint start,Tint end,double ridge=.0){
        a=a*N;b=b*N;wa*=N;wb*=N;
        const double dx=b.x-a.x,dy=b.y-a.y,r=max(wa,wb)+1.2;
        const double inv=1./max(.0001,dx*dx+dy*dy);
        const int left=max(N*3,int(min(a.x,b.x)-r)),right=min(W*N-N*3,int(max(a.x,b.x)+r));
        const int low=max(N*3,int(min(a.y,b.y)-r)),high=min(H*N-3*N,int(max(a.y,b.y)+r));
        for(int y=low;y<=high;y++)for(int x=left;x<=right;x++){
            double u=x+.5-a.x,v=y+.5-a.y;
            double t=std::clamp((u*dx+v*dy)*inv,.0,1.);
            double p=u-dx*t,q=v-dy*t;
            double w=wa*(1-t)+wb*t;
            if(p*p+q*q>w*w)continue;
            double k=(p*dy-q*dx)*std::sqrt(inv)/max(.014,w);
            double illumination=1.+ridge*(.15*std::exp(-k*k*44)-.091*k-.203*k*k)+.054*(rnd()-.5);
            field[y*N*W+x]=color(mix(start,end,t)*illumination);
        }
    }
    void sprout(Vec p,double a,double arc,double len,double width,Tint hue,double bend,double jump=0.){
        Vec origin=p;
        const int steps=8+int(len/14.);
        double last=width*.63;
        Tint tint=hue*.656;
        const double delta=span(-.87,.87),phase=span(0,tau);
        for(int i=1;i<=steps;i++){
            double t=i/double(steps);
            Vec q=p+dir(a+arc*t+bend*t*t+.07*sin(8*t+phase))*(len/steps);
            double w=width*(1.-std::pow(t,1.54))*(.661+.339*sin(3.6*t))*(1.-.45*abs(sin(delta+t*3.51)));
            double k=(.446+.57*t+.163*t*t)*(.933+q.y*.00071);
            Tint next=hue*(k*(1.+.079*sin(phase+t*8)));
            next=next+Tint{39.,27.,5.}*(jump*std::pow(t,4.));
            stroke(p,q,last,max(.085,w),tint,next,.991);
            last=w;p=q;tint=next;
            if(q.y<origin.y-4)break;
        }
    }
    void seeds(Vec p,double a,double len,double swing,Tint hue){
        Vec lead=p;
        const int n=26;
        for(int j=0;j<n;j++){
            const double t=j/double(n);
            double theta=a+swing*t;
            Vec end=lead+dir(theta)*(len/n);
            double h=sin(t*3.09);
            double side=(j%2)?1.:-1.;
            double d=theta+side*span(.239,.981)*(.558+.442*h);
            double reach=span(.086,.246)*(.595+.559*h)*len;
            Tint c=hue*span(.705,1.277);
            Vec base=lead+dir(d)*(.18*reach);
            Vec tip=base+dir(d)*(.81*reach);
            stroke(lead,base,.44,.514,c*.724,c);
            stroke(base,tip,1.41,.163,c,c*1.21,.59);
            stroke(tip,tip+dir(d)*reach*.62,.298,.167,c,c*1.232);
            stroke(lead,end,.628,.525,hue*.83,hue);
            lead=end;
        }
    }
    void head(Vec p,double radius,int kind){
        const int n=kind==2?7:14;
        double theta=span(.0,5.3),aspect=span(.363,.969);
        const double tilt=span(-.364,.364);
        Tint a=kind==0?Tint{237,239,222}:kind==1?Tint{243,168,37}:Tint{164,154,225};
        for(int i=0;i<n;i++){
            double t=theta+i*tau/n;
            Vec b=Vec{sin(t),cos(t)*aspect+tilt*sin(t)}*(radius*span(.76,1.09));
            Tint c=a*span(.73,1.09);
            Vec q=p+b*.741;
            double w=radius*(kind==2?.356:.165);
            stroke(p,q,.62,w,c*.696,c);
            stroke(q,p+b*.984,w,w*.233,c,c*1.071);
        }
        for(int i=0;i<32;i++){
            double t=i*2.39996;
            Vec s=p+Vec{sin(t),cos(t)*aspect+tilt*sin(t)}*(std::sqrt(i)*radius*.057);
            Tint c=Tint{210,124,27}*span(.652,1.256);
            stroke(s,s,.917,.917,c,c);
        }
    }
    void stalk(double x,double y,double h,double lean,int kind){
        Tint base=mix({68,91,27},{139,146,63},rnd());
        double angle=lean;
        Vec p={x,y};
        const double arch=span(-.353,.353);
        int n=20;
        for(int i=0;i<n;i++){
            double t=i/double(n);
            angle=lean+arch*std::sin(t*3.11);
            Vec q=p+dir(angle)*(h/n);
            stroke(p,q,1.22-.67*t,1.22-.67*t,base*(.47+.746*t),base*(.47+.746*t),.71);
            if((i==6||i==11||i==14)&&rnd()>.173){
                double side=i==11?1:-1;
                sprout(p,angle+.398*side,.81*side,h*(.379-.24*t),span(1.84,4.16),base*1.117,side*.51);
            }
            p=q;
        }
        if(kind<5)seeds(p,angle,span(47.,83.),span(-.871,.74),mix({143,135,63},{231,211,154},rnd()));
        else head(p,span(5.86,13.21),kind-5);
    }
    void plant(int kind){
        double rake=span(-.272,.23);
        const bool dry=kind==1||kind==3;
        const int bunches=kind==0?17:kind==4?9:12;
        for(int k=0;k<bunches;k++){
            double sx=span(89.,552.),sy=span(7.,26.);
            double norm=std::abs(sx-320.)/232.;
            double size=(1-.248*norm)*span(.617,1.09);
            double reach=(kind==0?269.:kind==3?302.:219.)*size;
            if(sx<137||sx>492)reach*=.75;
            Tint c=mix({58,86,33},{139,150,48},span(.12,.81));
            if(dry)c=mix(c,{215,182,81},span(.386,.758));
            if(k<6&&kind>=2&&kind<5){
                for(int l=0;l<3;l++)stalk(sx,sy,span(186.,331.)*size,rake+span(-.61,.64),kind);
            }
            for(int l=0;l<(kind==4?19:28);l++){
                double angle=rake+span(-.553,.553);
                double dir=angle>.0?1.:-1.;
                double len=reach*span(.364,1.24);
                double w=(kind==4?span(4.,9.):span(1.356,3.53));
                double bend=span(-.046,.908)*dir;
                double arch=dir*span(-.456,1.241);
                double u=sx+span(-27.,27.);
                if(u<105.||u>535.){angle*=.511;len*=.754;}
                sprout({u,sy},angle,arch,len,w,c*span(.436,1.179),bend,span(.0,1.));
            }
            if(kind>=5&&k<9)for(int j=0;j<2;j++)
                stalk(sx+span(-27.,27.),sy,span(182.,362.)*size,rake+span(-.716,.673),kind);
        }
    }
    Pixel pixel(int x,int y){
        int hits=0;
        Tint c={0,0,0};
        for(int j=0;j<N;j++)for(int i=0;i<N;i++){
            Pixel v=field[(y*N+j)*N*W+x*N+i];
            if(!v.a)continue;
            hits++;
            c=c+Tint{double(v.r),double(v.g),double(v.b)};
        }
        if(!hits)return {81,86,29,0};
        return color(c*(1./hits),int(.5+255.*hits/(N*N)));
    }
};
int main(){
    std::vector<Pixel> atlas(4*W*2*H);
    #pragma omp parallel for
    for(int k=0;k<8;k++){
        Tuft t(26192841u+k*817u);
        t.plant(k);
        for(int y=0;y<H;y++)for(int x=0;x<W;x++){
            atlas[((1-k/4)*H+H-1-y)*W*4+x+(k%4)*W]=t.pixel(x,y);
        }
    }
    return std::fwrite(atlas.data(),sizeof(Pixel),atlas.size(),stdout)==atlas.size()?0:1;
}

