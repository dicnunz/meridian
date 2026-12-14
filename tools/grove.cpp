// Bake leaf clusters in object space with an orthographic sun depth pass.
#include <bits/stdc++.h>
using namespace std;
struct V{
 double x,y,z;
 V operator+(V p)const{return{x+p.x,y+p.y,z+p.z};}
 V operator*(double t)const{return{x*t,y*t,z*t};}
 double dot(V p)const{return x*p.x+y*p.y+z*p.z;}
 V unit() const{return (*this)*(1/sqrt(dot(*this)));}
 V cross(V p) const{return {y*p.z-z*p.y,z*p.x-x*p.z,x*p.y-y*p.x};}
};
double rnd(){return (rand()+.5)/(RAND_MAX+1.);}
V rv(){return V{rnd()-.5,rnd()-.5,rnd()-.5}.unit();}
struct S{V p,c;double r;};
vector<S> pts;
int type;
void stick(V p,V d,double length,double r,int gen){
 int steps=int(length*750)+1;
 V a=p;
 for(int i=0;i<steps;i++){
   a=a+d*(length/steps);
   d=(d+rv()*.027).unit();
   pts.push_back({a,V{85,69,51}*(.68+.38*rnd()),r*(1.-.37*i/steps)});
 }
 if(gen==0){
   for(int i=0;i<14;i++){
     V m=a+rv()*(.064*rnd());
     double g=rnd()*.41+.7;
     for(int j=0;j<88;j++){
      V v=rv();
      V l=m+v*(.026*rnd());
      pts.push_back({l,V{132,146,53}*(g*(.61+.61*rnd())*(.94+.25*v.y)),.0013+.0025*rnd()});
     }
   }
   return;
 }
 int count=gen==5?8:3;
 for(int i=0;i<count;i++){
   double angle=i*2.4+.54*rnd();
   V dir=V{cos(angle),.26+rnd()*.76,sin(angle)}.unit();
   V b=(d*.66+rv()*.64+V{0,.12,0}).unit();
   if(gen==5)b=dir;
   if(type==1)b=V{b.x*.63,b.y+.33,b.z*.63}.unit();
   double size=gen==5?.69: .52+.29*rnd();
   stick(gen==5?p+d*(length*(.39+i*.076)):a,b,length*size,r*.55,gen-1);
 }
}
const int W=1024,H=1024;
unsigned char im[H][W*4][4];
double sm[W*2][W*2],dep[H][W];
void render(){
 double width=.01,top=.01;
 for(auto &s:pts){width=max(width,abs(s.p.x)+s.r);top=max(top,s.p.y+s.r);}
 double scale=.97*W/max(width*2,top);
 V sun=V{.69,.55,-.48}.unit(),u=V{0,1,0}.cross(sun).unit(),v=u.cross(sun);
 memset(sm,0,sizeof(sm));memset(dep,0,sizeof(dep));
 for(auto &s:pts){
   int x=s.p.dot(u)*scale+W,y=s.p.dot(v)*scale+W;
   double z=2+s.p.dot(sun);
   int r=ceil(scale*s.r);
   for(int i=-r;i<=r;i++)for(int j=-r;j<=r;j++)if(i*i+j*j<=r*r&&unsigned(x+i)<2*W&&unsigned(y+j)<2*W)
   sm[x+i][y+j]=max(sm[x+i][y+j],z);
 }
 for(auto &s:pts){
   int x=s.p.x*scale+W*.5,y=H-2-s.p.y*scale;
   double z=2+s.p.z;
   int r=ceil(scale*s.r),m=s.p.dot(u)*scale+W,n=s.p.dot(v)*scale+W;
   if(unsigned(m)>=2*W||unsigned(n)>=2*W)continue;
   double occ=sm[m][n]-s.p.dot(sun)-2;
   double lum=(.26+.22*s.p.y+.8*exp(-occ*35))*(.87+.16*rnd());
   for(int i=-r;i<=r;i++)for(int j=-r;j<=r;j++){
    if(i*i+j*j>r*r||unsigned(x+i)>=W||unsigned(y+j)>=H||dep[y+j][x+i]>z)continue;
    dep[y+j][x+i]=z;
    auto &c=im[y+j][x+i+type*W];
    V col=s.c*(lum*(1.+.21*(i-j)/r))+V{4,11,13};
    c[0]=min(col.x,255.);c[1]=min(col.y,255.);c[2]=min(col.z,255.);c[3]=255;
   }
 }
}
int main(){
 for(type=0;type<4;type++){
 srand(817+type*480);pts.clear();
 if(type<2)stick({0,0,0},{0,1,0},.34,.021,5);
 else if(type==2){
 for(int i=0;i<36;i++){
 double h=.18+.021*i,t=i*2.399;
 stick({0,h,0},V{cos(t),-.14,sin(t)}.unit(),.135*(1.-h),.006,3);
 }
 for(double h=0;h<.98;h+=.001)pts.push_back({V{0,h,0},V{80,65,40},.016*(1-h)});
 }else{
 for(int i=0;i<12;i++)stick({0,0,0},V{cos(i*2.4),rnd(),sin(i*2.4)}.unit(),.14,.008,4);
 }
 render();
 }
 fwrite(im,1,sizeof(im),stdout);
}
