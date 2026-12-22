// Meridian • woody plants. A single branching model produces the full
// directional cutouts for distant trees, and the skeleton and terminal
// shoots used by the near mesh. Compile as C++17. Files are raw RGBA and
// a short little-endian table of limbs in normalised object space.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>
#include <string>
#include <cstdio>
#include <cstring>
#include <random>
#include <fstream>
using namespace std;
constexpr double pi=3.14159265358979323846, tau=2*pi;
double sat(double v){return max(.0,min(1.,v));}
struct V{
 double x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(double v)const{return{x*v,y*v,z*v};}
 V operator/(double v)const{return{x/v,y/v,z/v};}
 double dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 double norm()const{return sqrt(dot(*this));}
 V unit()const{return *this/max(.0000001,norm());}
 V flat()const{return {x,y,0};}
};
const V X{1,0,0},Y{0,1,0},Z{0,0,1};
V side(double a){return{sin(a),0.,cos(a)};}
V direction(double a){return{sin(a),cos(a),0};}
struct Random{
 mt19937 state;
 explicit Random(unsigned int s):state(s){}
 double u(){return double(state())/4294967296.;}
 double span(double a,double b){return a+(b-a)*u();}
 double sym(){return 2*u()-1;}
 V rnd(){return V{sym(),sym(),sym()};}
};
struct Pixel{uint8_t r,g,b,a;};
uint8_t channel(double v){return (uint8_t)min(255.,max(0.,round(v)));}
Pixel pixel(V c,double a=255){return {channel(c.x),channel(c.y),channel(c.z),channel(a)};}
V rgb(Pixel c){return{double(c.r),double(c.g),double(c.b)};}
struct Frame{
 int size;
 vector<Pixel> data;
 explicit Frame(int s):size(s),data(s*s){}
 Pixel &operator()(int x,int y){return data[y*size+x];}
 void splat(int x,int y,V color){
   if(unsigned(x)<unsigned(size)&&unsigned(y)<unsigned(size))(*this)(x,y)=pixel(color);
 }
 void triangle(V a,V b,V c,V paint,V end){
   int x0=clamp(int(min({a.x,b.x,c.x})),0,size-1);
   int x1=clamp(int(max({a.x,b.x,c.x}))+1,0,size-1);
   int y0=clamp(int(min({a.y,b.y,c.y})),0,size-1);
   int y1=clamp(int(max({a.y,b.y,c.y}))+1,0,size-1);
   V u=b-a,v=c-a;
   double det=u.x*v.y-u.y*v.x;
   if(abs(det)<1.e-8)return;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
     double i=x-a.x,j=y-a.y;
     double p=(i*v.y-j*v.x)/det,q=(j*u.x-i*u.y)/det;
     if(p>=0&&q>=0&&p+q<=1)splat(x,y,paint+(end-paint)*q);
   }
 }
 void stroke(V a,V b,double r,double s,V color){
   V axis=b-a,l=V{-axis.y,axis.x,0}.unit();
   triangle(a-l*r,a+l*r,b-l*s,color,color);
   triangle(b-l*s,b+l*s,a+l*r,color,color);
 }
 Frame reduce(int scale)const{
   int n=size/scale;
   Frame ans(n);
   for(int y=0;y<n;y++)for(int x=0;x<n;x++){
     V c{};int weight=0;
     for(int j=0;j<scale;j++)for(int i=0;i<scale;i++){
       auto p=data[(y*scale+j)*size+x*scale+i];
       c=c+rgb(p)*p.a;weight+=p.a;
     }
     if(weight>0)ans(x,y)=pixel(c/weight,min(255.,weight*1.05/(scale*scale)));
   }
   return ans;
 }
};
void atlas(const string &path,vector<Frame> &pieces,int columns){
 const int s=pieces.front().size;
 FILE *f=fopen(path.c_str(),"wb");
 for(size_t j=0;j<pieces.size();j+=columns)for(int y=s-1;y>=0;y--)for(int i=0;i<columns;i++){
   fwrite(&pieces[j+i](0,y),sizeof(Pixel),s,f);
 }
 fclose(f);
}
// Curved bilayer from a collected specimen. Coordinates follow the
// midrib in half-resolution scanning space. A blade is resampled in the
// local frame of its parent twig, with a bend, a roll and a varying fold.
// Keep a separate generator. The skeleton and the plant positions should
// not depend on how a specimen is shaded.
struct Cutting {
 double bx,by,tx,ty,half;
 int left,top,right,bottom;
};
const Cutting broad[]={
 {47,203,46,11,33,7,8,79,210},
 {141,200,141,10,48,82,7,176,203},
 {211,184,205,16,33,182,13,250,186},
 {305,185,299,26,35,261,21,336,188},
 {384,212,359,11,33,350,7,421,216},
 {46,497,42,322,42,5,318,96,501},
 {161,504,143,295,35,108,291,185,507},
 {252,504,257,309,36,211,306,290,507}
};
const Cutting spurs[]={
 {157,158,145,24,63,93,19,222,162},
 {414,188,426,21,73,329,19,481,192},
 {285,114,288,50,15,271,46,306,120},
 {277,205,261,133,47,244,129,324,207},
 {246,395,256,205,88,155,201,329,399},
 {404,424,431,233,82,323,229,489,428}
};
const Cutting fronds[]={
 {133,129,505,110,117,128,7,510,241},
 {490,409,139,432,110,118,297,511,512}
};

struct Specimen {
 Frame scan{1024};
 V average;
 explicit Specimen(V a):average(a){}
 void load(const string &path){
   FILE *fp=fopen(path.c_str(),"rb");
   if(!fp||fread(scan.data.data(),sizeof(Pixel),scan.data.size(),fp)!=scan.data.size()){
     fprintf(stderr,"Missing or truncated plant plate %s\n",path.c_str());exit(1);
   }
   fclose(fp);
 }
 void print(Frame &paper,const Cutting &q,V root,double angle,double length,double width,
    double bend,double roll,V tint)const{
   V e=direction(angle),f=direction(angle+pi*.5);
   double dx=q.tx-q.bx,dy=q.ty-q.by;
   double wide=q.half/hypot(dx,dy);
   V tip=root+e*length;
   double extent=abs(width)*(1.67+abs(roll))+abs(bend)+1.;
   int l=clamp(int(min(root.x,tip.x)-extent),0,paper.size);
   int r=clamp(int(max(root.x,tip.x)+extent)+1,0,paper.size);
   int b=clamp(int(min(root.y,tip.y)-extent),0,paper.size);
   int t=clamp(int(max(root.y,tip.y)+extent)+1,0,paper.size);
   const double a=1./length;
   for(int y=b;y<t;y++)for(int x=l;x<r;x++){
     V p{x-root.x,y-root.y,0.};
     double u=p.dot(e)*a;
     if(u<-.039||u>1.102)continue;
     double s=p.dot(f)-bend*u*u;
     double v=s/(width*(1.+roll*(s>0.?1.:-1.)*u));
     if(abs(v)>1.64)continue;
     double i=q.bx+dx*u-dy*(v*wide);
     double j=q.by+dy*u+dx*(v*wide);
     if(i<q.left||j<q.top||i>=q.right||j>=q.bottom)continue;
     const Pixel &px=scan.data[int(j*2)*1024+int(i*2)];
     if(px.a<103)continue;
     V t=rgb(px);
     V patina{.147+.853*t.x/average.x,.102+.898*t.y/average.y,.412+.588*t.z/average.z};
     double form=.772+.283*u+.52*roll*(v>0?1.:-1.)-.049*v*v;
     paper.splat(x,y,V{tint.x*patina.x,tint.y*patina.y,tint.z*patina.z}*form);
   }
 }
};
Specimen oak({97,102,33}),fir({76,87,45}),fern({112,125,66});

// A terminal shoot has many twisted, folded leaves on distinct petioles.
// Shape and pigmentation vary per branch, including along the same crown.
struct Spray{
 int kind,N;
 Random r,pressure;
 Frame im;
 V bark{83,69,41};
 Spray(int k,int n,int seed):kind(k),N(n),r(seed),pressure(seed+1099),im(n){}
 void leaf(V root,double angle,double length,double weight){
   V e=direction(angle),f=direction(angle+pi*.5);
   double width=length*(kind==0?.282:kind==3?.329:.207)*r.span(.37,1.24);
   V tint=kind==0?V{122,142,71}:kind==1?V{115,146,72}:V{88,128,64};
   tint=tint*r.span(.572,1.319)*weight+V{r.span(-6,17),r.span(-12,6),r.span(-2,17)};
   double curl=width*r.span(-.58,.58);
   double twist=r.sym()*.31;
   const int steps=kind==0?14:9;
   auto spine=[&](double t){return root+e*(length*t)+f*(curl*t*t);};
   auto edge=[&](double t,int side,int i){
     double bulge=pow(max(.0,sin(t*pi)),.71);
     bulge*=1.-(t-.45)*(kind==0?-.59:.29);
     double lobe=(kind==0?i%2?.79:1.:i%2?.94:1.);
     return spine(t)+f*(side*width*bulge*lobe*(1.+twist*side*t))+e*(t*(1.-t)*length*.2);
   };
   im.stroke(root-e*(length*.1),root+e*(length*.17),.75,.44,tint*.79);
   if(pressure.u()<(kind==0?.723:kind==1?.897:.94)){
     const auto &specimen=broad[int(8*pressure.u())];
     double span=width*pressure.span(.784,1.132)*(pressure.u()<.5?-1.:1.);
     oak.print(im,specimen,root,angle,length,span,curl,twist,tint);
     return;
   }
   for(int s:{-1,1}){
     double sideLight=.93+s*twist*.61;
     for(int i=0;i<steps;i++){
       double a=double(i)/steps,b=double(i+1)/steps;
       V c=tint*(sideLight*(.76+.28*b));
       V p=spine(a),q=spine(b),u=edge(a,s,i),v=edge(b,s,i+1);
       im.triangle(p,u,q,c,c*1.12);
       im.triangle(u,v,q,c,c*1.13);
       if(i%3==1&&i<steps-2)im.stroke(spine(a*.81),v,.59,.16,c*1.34);
     }
   }
   im.stroke(root,spine(.73),max(.36,length*.008),.24,tint*1.28);
 }
 void pine(V a,double angle,double len,double bright){
   V axis=direction(angle);
   im.stroke(a,a+axis*len,1.89,.67,bark*bright);
   if(pressure.u()<.71){
     const auto &specimen=spurs[int(6*pressure.u())];
     double span=len*pressure.span(.187,.429)*(pressure.u()<.5?-1.:1.);
     V color=V{79.,106.,61.}*(bright*pressure.span(.817,1.35));
     fir.print(im,specimen,a,angle,len*1.13,span,len*pressure.span(-.073,.073),pressure.sym()*.2,color);
     return;
   }
   for(int j=0;j<96;j++){
     double f=r.u();
     V p=a+axis*(len*f);
     V end=p+direction(angle+((j&1)?1:-1)*r.span(.11,1.21))*(len*r.span(.09,.23));
     V color=V{79.,106.,61.}*(bright*r.span(.63,1.43));
     im.stroke(p,end,r.span(1.21,3.6),.37,color);
   }
 }
 void twig(V a,double angle,double length,double factor){
   V axis=direction(angle);
   V end=a+axis*length;
   im.stroke(a,end,N*.00179,N*.00072,bark*factor);
   if(kind==2){
     for(int j=1;j<=12;j++){
       double u=double(j)/12;
       pine(a+axis*(.95*length*u),angle+(j%2?1:-1)*r.span(.19,.91),
            length*r.span(.31,.57)*(1.-u*.49),factor*(.77+.49*u));
     }
     return;
   }
   if((kind==1||kind==3)&&pressure.u()<(kind==1?.317:.236)){
     double span=length*pressure.span(.211,.394)*(pressure.u()<.5?-1.:1.);
     V tint=kind==1?V{122,143,71}:V{89,128,60};
     tint=tint*(factor*pressure.span(.736,1.329));
     fern.print(im,fronds[int(2*pressure.u())],a,angle,length*1.26,span,
                length*pressure.span(-.127,.127),pressure.sym()*.23,tint);
     return;
   }
   const int pairs=kind==3?8:7;
   for(int j=0;j<pairs;j++){
     double u=double(j+1.73)/(pairs+1.81);
     V p=a+axis*(length*u);
     double dir=angle+(j%2?1:-1)*r.span(.46,1.91);
     double len=N*r.span(.021,.055)*(kind==3?.958:1.);
     leaf(p,dir,len,factor*(.74+u*.39));
     if(r.u()<.257)leaf(p,dir+r.span(-.37,.56),len*.77,factor*r.span(.67,1.36));
   }
   leaf(end,angle,N*r.span(.031,.066),factor*1.11);
 }
 Frame grow(){
   struct Bud{V a;double ang,len,illum;};
   vector<Bud> tips;
   V start{N*.5,N*.018,0},origin=start;
   double sign=r.sym()*.107;
   const bool evergreen=kind==2;
   const double high=evergreen?.706:r.span(.637,.697);
   int first=(r.u()>.5?1:0);
   for(int j=0;j<11;j++){
     V prev=start;
     double v=(j+.5)/11;
     V top=origin+V{N*(sign*v*v+.012*sin(v*9)),N*high*v,0};
     im.stroke(prev,top,N*(.0067-.0046*v),N*(.0061-.0046*v),bark*(.69+.4*v));
     start=top;
     if(j==0)continue;
     for(int k:{-1,1}){
       // Alternate opening and constricted whorls. On deciduous
       // branches a side bud can have seven or eight little fans of
       // its own, or it can remain dormant behind the other leaves.
       if(!evergreen&&(j+first+(k<0?1:0))%3==0)continue;
       double angle=k*(r.span(.668,1.656)-v*.363);
       double stretch=evergreen?.91:r.span(.72,1.121);
       double length=N*stretch*r.span(.132,.307)*pow(1.-v*.748,.513);
       V end=top+direction(angle)*length;
       im.stroke(top,end,N*.00281,N*.00098,bark*(.77+.4*v));
       int count=evergreen?5:5+int(5*r.u());
       double bright=r.span(.682,1.204);
       for(int i=0;i<count;i++){
         double u=(i+.77)/(count+.17);
         double a=angle*.723+sign+((i&1)?-1:1)*r.span(.21,1.391);
         V pos=top+(end-top)*u;
         double len=N*r.span(.066,evergreen?.193:.163)*(1.-.179*v);
         V d=direction(a);
         if(evergreen)a+=angle*.21;
         for(int j=0;j<5;j++){
           V q=(pos+d*len)/N;
           if(q.x>.097&&q.x<.903&&q.y>.083&&q.y<.91)break;
           len*=.687;
         }
         tips.push_back({pos,a,len,bright*(.711+.463*v)*r.span(.762,1.213)});
       }
     }
   }
   shuffle(tips.begin(),tips.end(),r.state);
   for(auto b:tips)twig(b.a,b.ang,b.len,b.illum);
   return im.reduce(3);
 }
};
struct Limb {V a,b;double r,s;};
struct Plume {V root,across,forward;int kind;double value;int fold=0;};
struct Tree{
 int kind;
 Random r;
 vector<Limb> limbs;
 vector<Plume> tips;
 Tree(int type,int seed):kind(type),r(seed){}
 void sprig(V a,V axis,double len,double w){
   const V d=axis.unit();
   const V t=d.cross(r.rnd()).unit();
   int tile=kind+(r.u()<.51?4:0);
   if(kind<2&&r.u()<.079)tile=3;
   tips.push_back({a,t*(len*w*.5),d*len,tile,r.span(.76,1.23)});
 }
 V stem(V a,V d,double rad0,double rad1){
   V b=a+d;
   limbs.push_back({a,b,rad0,rad1});
   return b;
 }
 void branch(V a,V axis,double len,double width,int generation){
   V dir=axis.unit();
   double f=kind==1?.62:kind==3?.29:.11;
   V target=dir*len, bend{};
   if(generation>=2){
     V mid=a+(dir+r.rnd()*.138)*(len*.45);
     bend=mid-(a+target*.45);
     stem(a,mid-a,width,width*.89);
     stem(mid,a+target-mid,width*.9,width*.663);
   }else stem(a,target,width,width*.637);
   V p=a+target;
   if(generation==0){
     for(int k=0;k<(kind==3?3:4);k++){
       double b=r.span(.26,.91);
       V v=(dir*.49+r.rnd()*.73+Y*(f+.161)).unit();
       double span=(kind==1?1.74:kind==3?1.23:2.32)*r.span(.72,1.18);
       V location=k==0?a+target*b:p;
       sprig(location,v,span,r.span(.59,1.07));
     }
     return;
   }
   const int count=generation>1?3:2;
   for(int k=0;k<count;k++){
     double u=k?1.:r.span(.521,.88);
     V v=(dir*.877+r.rnd()*.62+Y*f).unit();
     if(v.y<-.56)v.y*=.17;
     size_t first=limbs.size();
     branch(a+target*u,v,len*r.span(.49,.79),width*.571,generation-1);
     // Bind side branches to the bent living wood, preserving
     // the tip location and the surveyed outline of the canopy.
     if(!k&&generation>=2)limbs[first].a=limbs[first].a+bend*((1.-u)/.55);
   }
 }
 void trunk(){
   const int steps=kind==2?20:kind==1?9:6;
   double h=kind==2?18.2:kind==1?12.32:7.1;
   double width=kind==0?.396:kind==1?.296:.318;
   double radius=width;
   V pos{0.,-.51,0.};
   vector<V> axis;
   vector<double> radii;
   for(int k=0;k<=steps;k++){
     double u=double(k+1)/(steps+1);
     double s=width*(1.-.94*u);
     V d=r.rnd()*(kind==0?.29:.098);
     d.y=h/(steps+1)+r.span(-.1,.1);
     pos=stem(pos,d,radius,s);
     axis.push_back(pos);
     radii.push_back(s);
     radius=s;
   }
   for(int k=0;k<9;k++){
     V e=side(k*2.4)*r.span(.71,1.52);
     V b=stem({0.,.41,0.},e*.432-Y*.29,width*.493,width*.367);
     stem(b,e*.52-Y*.278,width*.37,.018);
   }
   if(kind==2){
     for(int i=0;i<72;i++){
       double f=i/72.;
       int k=2+int(f*(steps-2));
       V p=axis[k]+(axis[k+1]-axis[k])*r.u();
       V e=side(i*2.4+r.sym()*.31);
       double w=3.34*(1.-f*.94)*r.span(.79,1.22);
       V d=e*w+Y*(w*r.span(-.49,.095)+.19);
       double thick=.076*(1.-f*.9);
       V q=stem(p,d*.53-Y*.21,thick,thick*.621);
       V tip=stem(q,d*.49+Y*.214,thick*.641,.016);
       for(int m=0;m<7;m++){
          V at=m<3?p+(q-p)*(.21+.27*m):q+(tip-q)*((m-3)*.276);
          V v=e+e.cross(Y)*(r.span(.411,.78)*(m%2?1:-1))+Y*r.span(-.51,.67);
          sprig(at,v,(1.69-.88*f)*r.span(.74,1.21),r.span(.75,1.15));
       }
       sprig(tip,e+Y*.64,.61+r.u()*.57,.72);
     }
     for(int k=0;k<8;k++)sprig(pos,side(k*2.4)*.53+Y,.9*r.span(.71,1.13),.75);
     return;
   }
   if(kind==0){
     for(int j=0;j<8;j++){
       int k=2+(j>>1);
       V start=axis[k]+(axis[k+1]-axis[k])*r.u();
       V v=side(j*2.4+r.sym()*.37)+Y*(.33+r.u()*.58+.099*j);
       branch(start,v,r.span(2.96,4.86),radii[k]*.82,3);
     }
     branch(pos,Y,3.09,.093,2);
   }else{
     for(int j=0;j<23;j++){
       int k=1+int(j/3.);
       V start=axis[k]+(axis[k+1]-axis[k])*r.u();
       V v=side(j*2.4+r.sym()*.33)+Y*(.48+r.u()*.49+j*.053);
       branch(start,v,r.span(1.94,3.69),radii[k]*.468,2);
     }
     for(int j=0;j<3;j++)branch(pos,r.rnd()*.47+Y,1.74,.048,2);
   }
 }
 void generate(){
   if(kind!=3)trunk();
   else for(int i=0;i<13;i++)branch({r.sym()*.27,-.064,r.sym()*.31},
     side(i*2.4)+Y*r.span(.05,2.3),r.span(.56,1.32),.042,1);
   double width=.0,h=.0;
   for(auto &s:tips){
     V tip=s.root+s.forward;
     h=max(h,tip.y+abs(s.across.y)*.65);
     width=max({width,hypot(tip.x,tip.z)+s.across.norm()*.48,hypot(s.root.x,s.root.z)+s.across.norm()*.67});
   }
   double scale=.96/max(h,2.*width);
   for(auto &v:limbs){
     v.a=v.a*scale;v.b=v.b*scale;
     v.r*=scale;v.s*=scale;
   }
   for(auto &s:tips){
     s.root=s.root*scale;s.across=s.across*scale;s.forward=s.forward*scale;
   }
 }
 void pack(ofstream &f)const{
   auto push=[&](int v){
     uint16_t u=uint16_t(v);f.put(char(u&255));f.put(char(u>>8));
   };
   auto put=[&](double v){push(clamp(int(round(v*30720)),-32767,32767));};
   auto vec=[&](V p){put(p.x);put(p.y);put(p.z);};
   push(limbs.size());push(tips.size());
   for(auto &v:limbs){vec(v.a);vec(v.b);put(v.r);put(v.s);}
   for(auto &s:tips){vec(s.root);vec(s.across);vec(s.forward);push(s.kind+s.fold*16);push(int(s.value*4096));}
 }
};

// Train the outer sprays around the trunk. Secondary tips start part
// way down a plume. Shorten them as they approach the crown envelope.
// The branches and radii under the canopy never move. This matters on
// the narrow public pavements and at the bases of the tree guards.
void leafOut(Tree &tree, int model) {
  const double limit[]={.479,.322,.492,.492,.482,.321,.495,.489,.477,.359,.487,.489};
  const int kind=tree.kind;
  Random r(383725+model*137);
  const int count=tree.tips.size();
  if(kind==2)return;
  for(int i=0;i<count;++i){
    Plume initial=tree.tips[i];

    double outer=hypot(initial.root.x,initial.root.z);
    double top=initial.root.y;
    double young=sat((top-.34)*2.6);
    double k=sin((model+1)*9.75+top*4.6)*.5+.5;
    double slack=limit[model]-outer;
    if(slack<.033)continue;
    // The bending can be seen in profile. In a narrow lime, the
    // leading branch mostly climbs, but its lateral twigs turn down.
    const auto shoot=[&](V p, V d, double span, double spread, int tile, bool extra){
      V t=Y.cross(d).unit();
      if(t.norm()<.51)return;
      // Some shoots rest edge-on in profile, others turn a broader
      // surface to the light. Keep each secondary stem in the plane.
      V bend=d.cross(t);
      t=(t+bend*r.span(-1.5,1.5)).unit();
      V half=t*(span*spread*.5);
      double edge=limit[model];
      for(int j=0;j<20;++j){
        V e=d*span;
        bool ok=true;
        for(double u:{.0,1.})for(double v:{-1.,1.}){
          V q=p+e*u+half*v;
          if(q.y>.981||hypot(q.x,q.z)>edge||q.y<(kind==0?.092:kind==1?.234:.009))ok=false;
        }
        if(ok){
          Plume q{p,half,e,tile,r.span(.747,1.204)};
          if(extra)tree.tips.push_back(q);
          else tree.tips[i]=q;
          return;
        }
        if(span<.041)return;
        span*=.91;
        half=half*.923;
      }
    };
    double fill=kind==1?.687:kind==0?.491:.296;
    V hedge=V{initial.root.x,0,initial.root.z}.unit();
    if(r.u()<fill&&top>(kind==1?.26:.111)){
      V axis=(initial.forward.unit()*.443+hedge*.708+r.rnd()*.61+Y*r.span(-.741,.291)).unit();
      double scale=r.span(.672,1.18);
      if(axis.y<-.34)axis.y*=.534;
      shoot(initial.root,axis,initial.forward.norm()*scale,
            r.span(.82,1.34),initial.kind,false);
    }
    if(r.u()<.262+.115*k&&top>.238&&young<.962){
      V anchor=initial.root+tree.tips[i].forward*r.span(.071,.57);
      V drift=hedge*.523+r.rnd()+Y*r.span(-.85,.184);
      V axis=drift.unit();
      const double size=kind==0?.153:kind==1?.115:.122;
      shoot(anchor,axis,size*r.span(.731,1.292),
          r.span(.81,1.249),(kind==3?0:kind)+(r.u()<.5?4:0),true);
    }
  }
}


// Terminal growth ends in lateral buds. The oldest twigs lose the
// exposed leaders, leaving small, irregular gaps between boughs. The
// sparsest spurs bend toward daylight around the outside of a tree.
void buds(Tree &tree, int model){
 if(tree.kind>1)return;
 Random r(710293+model*61);
 for(auto &q:tree.tips){
   V a=q.root,b=q.forward;
   V out=V{a.x,0,a.z}.unit();
   double rise=b.unit().y;
   double high=sat((a.y-.57)*2.86);
   double open=sat((hypot(a.x,a.z)-.099)*4.217);
   double tip=sat((b.norm()-.071)*11.31);
   double m=tip*(1.-.26*high);
   double span=1.-m*r.span(.061,.279);
   V d=(b.unit()*.824+(out*(.507*open)+r.rnd()*.53+Y*(.32*high-.48*rise-.13))*m).unit();
   V f=d.cross(q.across).cross(d).unit();
   V half=f*q.across.norm()*r.span(.873,1.173);
   V axis=d*(b.norm()*span);
   // Preserve the existing clearances below a crown.
   double low=min(a.y,a.y+b.y)-abs(q.across.y);
   const double tube[]= {.475,.316,.487,.485,.475,.316,.487,.485,.475,.351,.487,.485};
   for(int j=0;j<=4;j++){
     bool ok=true;
     for(double u:{.0,1.})for(double v:{-1.,1.}){
       V p=a+axis*u+half*v;
       if(hypot(p.x,p.z)>tube[model]||p.y>.977||p.y<min(low,.277))ok=false;
     }
     if(ok){
       q.across=half;q.forward=axis;
       break;
     }
     half=half*.938;
     axis=axis*.932;
   }
 }
}

// Short, irregular new growth on open tips. The adjacent leaflet turns
// a different way to the mother branch, thinning the bright contour.
void spursOut(Tree &tree,int model){
 if(tree.kind>1)return;
 Random r(552123+model*8);
 const double limit[]={.472,.313,.487,.485,.472,.313,.487,.485,.472,.345,.487,.485};
 const auto n=tree.tips.size();
 for(size_t i=0;i<n;i++){
   auto &old=tree.tips[i];
   V a=old.root,b=old.forward;
   double len=b.norm();
   V d=b/len;
   if(len<.067)continue;
   V outer=(a+V{0,-.456,0});
   double rim=sat((outer.norm()-.143)*3.8);
   double longTip=sat((len-.048)*13.712);
   if(r.u()>.065+longTip*.169+rim*.353)continue;
   double cut=.883+.102*r.u();
   V anchor=a+b*r.span(.379,.667);
   V out=outer.unit();
   V across=old.across.unit()*(r.u()<.5?1.:-1.);
   V other=across.cross(d)*(r.u()<.5?1.:-1.);
   V axis=(d*.453+out*.227+r.rnd()*.427+across*r.span(.162,.528)+other*r.span(.151,.648)
        +Y*r.span(-.544,.133)).unit();
   V normal=other.cross(axis).cross(axis).unit();
   double scale=len*r.span(.389,.639);
   V half=normal*(scale*r.span(.487,.648));
   V forward=axis*scale;
   bool keep=true;
   for(int s:{-1,1})for(double u:{0.,1.}){
     V p=anchor+forward*u+half*s;
     if(p.y<.218||p.y>.968||hypot(p.x,p.z)>limit[model])keep=false;
   }
   if(!keep)continue;
   old.forward=b*cut;
   old.across=old.across*(.69+.31*cut);
   int tile=(r.u()>.293?1:0)+(r.u()>.5?0:4);
   tree.tips.push_back({anchor,half,forward,tile,r.span(.869,1.319)});
 }
}

// At the rim a whorl seen edge on has depth. Fold each of the
// largest leafy fans around its stem. The angle and orientation
// travel with the skeleton, including into all three projections
// and the irradiance field.
void curl(Tree &tree,int model){
 Random r(301833+model*482);
 const double limit[]={.475,.316,.487,.485,.475,.316,.487,.485,.475,.351,.487,.485};
 for(auto &s:tree.tips){
   double size=s.across.norm();
   double span=size+s.forward.norm()*.333;
   double cutoff=(tree.kind==2?.045:.066)+r.u()*(tree.kind==2?.018:.027);
   if(span<cutoff)continue;
   V n=s.across.cross(s.forward).unit();
   double original=min(s.root.y,s.root.y+s.forward.y)-abs(s.across.y);
   double angle=r.span(.291,.641);
   if(r.u()<.37+.37*sat(n.y))angle=-angle;
   for(int j=0;j<4;j++){
     int twist=int(round(angle*1024.));
     double a=twist/1024.;
     V lift=n*(size*sin(a));
     bool clear=true;
     for(int sign:{-1,1})for(double u:{0.,1.}){
       V p=s.root+s.forward*u+lift+s.across*(sign*cos(a));
       if(p.y>.98||hypot(p.x,p.z)>limit[model]||p.y<min(original,.22))clear=false;
     }
     if(clear){s.fold=twist;break;}
     angle=-angle*(j%2?.61:1.);
   }
 }
}

// A low-frequency field shared by all the views and the 3D twigs.
// Each cell integrates directions on a Fibonacci hemisphere with
// increased weight toward the zenith. Treat overlapping leaves as
// translucent near a surface, especially on the shadow side of a spray.
struct Dome{
 static constexpr int n=53, stride=n*n, count=stride*n;
 static constexpr int rays=26;
 vector<float> field;
 Dome():field(count){}
 double sky(V p)const{
   p=(p+V{.5,.0,.5})*(n-1);
   int x=clamp(int(p.x),0,n-2),y=clamp(int(p.y),0,n-2),z=clamp(int(p.z),0,n-2);
   double u=sat(p.x-x),v=sat(p.y-y),w=sat(p.z-z);
   auto interp=[&](int a){
     const float *b=&field[a*stride+y*n+x];
     return (b[0]*(1.-u)+b[1]*u)*(1.-v)+(b[n]*(1.-u)+b[n+1]*u)*v;
   };
   return interp(z)*(1.-w)+interp(z+1)*w;
 }
 void bake(Tree &model,const vector<Frame> &sprays);
};

struct Project{
 int N;
 Frame picture;
 vector<float> depth;
 V forward,right,up,origin;
 double zoom;
 Project *sun=nullptr;
 const Dome *dome=nullptr;
 Project(int n,V d,bool shade=false):N(n),picture(n),depth(n*n,-2.){
   forward=d.unit();right=abs(d.x)+abs(d.z)<1.e-8?X:Y.cross(forward).unit();up=forward.cross(right);
   origin=V{0,.5,0};zoom=(shade?.697:1.)*n;
 }
 V dir(V p)const{return {p.dot(right)*zoom,p.dot(up)*zoom,p.dot(forward)};}
 V point(V a)const{return dir(a-origin)+V{N*.5,N*.5,0};}
 double shadow(V position)const{
   V q=sun->point(position);
   const int x=int(q.x),y=int(q.y);
   if(x<=2||y<=2||x>=sun->N-3||y>=sun->N-3)return 1.;
   double total=0.;
   for(int v=-1;v<=1;v++)for(int u=-1;u<=1;u++){
     double blocked=sun->depth[(y+v)*sun->N+x+u]-q.z;
     total+=1.-sat((blocked-.0011)*244.);
   }
   return total/9.;
 }
 void line(Limb b){
   V a=point(b.a),u=dir(b.b-b.a);
   double len=max(.1,u.flat().norm());
   V normal=V{-u.y,u.x,0.}/len;
   const int steps=int(ceil(len*1.32))+1;
   for(int k=0;k<=steps;k++){
     double t=double(k)/steps;
     double r=max((b.r*(1.-t)+b.s*t)*zoom,.62);
     V center=a+u*t;
     for(double j=-r;j<=r+.46;j+=.78){
       V sample=center+normal*j;
       int x=int(sample.x),y=int(sample.y);
       if(unsigned(x)>=unsigned(N)||unsigned(y)>=unsigned(N)||sample.z<=depth[y*N+x])continue;
       depth[y*N+x]=sample.z;
       if(sun){
         V world=b.a+(b.b-b.a)*t;
         double bright=.363+.422*dome->sky(world)+shadow(world)*.466;
         double form=j/r;
         double fibre=sin((t*2.73+form+.023*sin(t*23.))*40.)*.041;
         picture(x,y)=pixel(V{96,82,66}*(bright*(.98+.232*form-.118*form*form+fibre))+V{3,5,7});
       }
     }
   }
 }
 void shoot(const Plume &s,const Frame &tile){
   if(!s.fold){
     panel(s.root-s.across,s.across*2,s,tile,0.,1.);
     return;
   }
   double a=s.fold/1024.;
   V lift=s.across.cross(s.forward).unit()*(s.across.norm()*sin(a));
   V l=s.across*cos(a)-lift,r=s.across*cos(a)+lift;
   panel(s.root-l,l,s,tile,0.,.5);
   panel(s.root,r,s,tile,.5,.5);
 }
 void panel(V root,V width,const Plume &s,const Frame &tile,double bias,double scale){
   V u=dir(width),v=dir(s.forward),base=point(root);
   double det=u.x*v.y-u.y*v.x;
   if(abs(det)<.25)return;
   int x0=max(0,int(base.x+min(.0,u.x)+min(.0,v.x)));
   int y0=max(0,int(base.y+min(.0,u.y)+min(.0,v.y)));
   int x1=min(N,int(base.x+max(.0,u.x)+max(.0,v.x))+1);
   int y1=min(N,int(base.y+max(.0,u.y)+max(.0,v.y))+1);
   for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){
     double dx=x+.5-base.x,dy=y+.5-base.y;
     double i=(dx*v.y-dy*v.x)/det,j=(dy*u.x-dx*u.y)/det;
     if(i<0||j<0||i>=1||j>=1)continue;
     double h=base.z+i*u.z+j*v.z;
     if(depth[y*N+x]>=h)continue;
     Pixel p=tile.data[int(j*tile.size)*tile.size+int((bias+scale*i)*tile.size)];
     if(p.a<102)continue;
     depth[y*N+x]=h;
     if(sun){
       V point=root+s.forward*j+width*i;
       double trans=shadow(point);
       double sky=dome->sky(point),up=sat(point.y*1.3);
       double open=sqrt(sky);
       double soft=.128+.328*open+.101*up;
       double glint=trans*trans*(.199+.155*open);
       double light=soft+.481*trans+glint;
       V colour=rgb(p)*(light*s.value)+V{2.8,6.6,8.3};
       colour.x*=.818+.218*trans;
       colour.y*=.966+.071*open;
       colour.z*=1.18-.196*trans;
       colour=colour+V{14.,13.,11.}*(sky*glint);
       picture(x,y)=pixel(colour);
     }
   }
 }
 void render(const Tree &model,const vector<Frame> &sprays){
   for(auto &limb:model.limbs)line(limb);
   for(auto &tip:model.tips)shoot(tip,sprays[tip.kind]);
 }
};
void Dome::bake(Tree &model,const vector<Frame> &sprays){
 double total=0;
 for(int i=0;i<rays;i++){
   double altitude=(i+.5)/rays;
   V dir=side(i*2.39996323)*sqrt(1.-altitude*altitude)+Y*altitude;
   Project view(408,dir,true);
   view.render(model,sprays);
   double weight=.424+altitude*.834;
   total+=weight;
   int cell=0;
   const double dm=1./(n-1);
   const V step=view.dir(X*dm);
   for(int z=0;z<n;z++)for(int y=0;y<n;y++){
     V p=view.point({-.5,y*dm,z*dm-.5});
     for(int x=0;x<n;x++,p=p+step){
       int a=int(p.x),b=int(p.y);
       double transmission=1.;
       if(unsigned(a)<unsigned(view.N)&&unsigned(b)<unsigned(view.N)){
         double dz=view.depth[b*view.N+a]-p.z;
         transmission=1.-sat((dz-.0024)*17.);
       }
       field[cell++]+=weight*transmission;
     }
   }
 }
 for(float &v:field)v/=total;
}
void gild(Tree &tree,const Dome &light){
 for(auto &s:tree.tips){
   V mid=s.root+s.forward*.523;
   double v=.193*light.sky(s.root+s.forward*.177)
           +.347*light.sky(mid)+.273*light.sky(s.root+s.forward*.83)
           +.0935*(light.sky(mid+s.across*.36)+light.sky(mid-s.across*.36));
   s.value*=.624+.679*sqrt(v);
 }
}
int main(int argc,char **argv){
 const string dir=argc>1?argv[1]:"/tmp/meridian";
 const int sprig=argc>2?atoi(argv[2]):576;
 const int tree=argc>3?atoi(argv[3]):768;
 vector<Frame> sprays,crowns,oblique,nadir;
 const int distant=argc>4?atoi(argv[4]):384;
 const string plates=argc>5?argv[5]:"/tmp";
 oak.load(plates+"/island_tree_02.rgba");
 fern.load(plates+"/jacaranda_tree.rgba");
 fir.load(plates+"/fir_tree_01.rgba");
 ofstream file(dir+"-trees.dat",ios::binary);
 for(int i=0;i<8;i++)sprays.push_back(Spray(i%4,3*sprig,6423+i*777).grow());
 atlas(dir+"-boughs.rgba",sprays,4);
 for(int k=0;k<12;k++){
   Tree t(k%4,98215+k*6913);
   t.generate();
   leafOut(t,k);
   buds(t,k);
   spursOut(t,k);
   curl(t,k);
   Dome sky;
   sky.bake(t,sprays);
   Project sun(tree*2,{-.641,.843,.41},true);
   sun.render(t,sprays);
   Project view(tree*2,Z);
   view.sun=&sun;
   view.dome=&sky;
   view.render(t,sprays);
   crowns.push_back(view.picture.reduce(2));
   // Match projected samples at 41 and 90 degrees to the ground sprite.
   // Preserve the azimuthal basis for rays parallel to the trunk.
   for(int j=0;j<2;j++){
     const double angle=(j==0?41.:90.)*acos(-1.)/180.;
     Project high(distant*3,{0.,sin(angle),cos(angle)});
     high.sun=&sun;
     high.dome=&sky;
     high.render(t,sprays);
     (j==0?oblique:nadir).push_back(high.picture.reduce(3));
   }
   gild(t,sky);
   t.pack(file);
   fprintf(stderr,"Model %2d     limbs %4zu    shoots %4zu\n",k,t.limbs.size(),t.tips.size());
 }
 atlas(dir+"-grove.rgba",crowns,4);
 oblique.insert(oblique.end(),nadir.begin(),nadir.end());
 atlas(dir+"-overstory.rgba",oblique,4);
}
