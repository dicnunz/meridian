// Offline crown formation. Grow each spathe, stem and lamina against
// the occupied volume of the actual planter. Use three wind extremes,
// not just the mesh on frame zero. All distances in metres.
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <vector>
#include <array>
#include <numeric>
#include <cstdlib>
#include <cassert>

using namespace std;
using Mask=uint8_t;
enum Part :Mask {fixture=1,flower=2,peduncle=4,leader=8,broad=16,stalk=32,rim=64,sprig=128};
struct P {
 float x,y,z;
 P operator+(P a)const{return{x+a.x,y+a.y,z+a.z};}
 P operator-(P a)const{return{x-a.x,y-a.y,z-a.z};}
 P operator*(float t)const{return{x*t,y*t,z*t};}
 P spin(float c,float s)const{return{c*x-s*z,y,s*x+c*z};}
 float length()const{return sqrtf(x*x+y*y+z*z);}
};
P cross(P a,P b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
P mix(P a,P b,float t){return a+(b-a)*t;}
struct Quad{P a,b,c,d;};
struct Row{float x,y,z,w;};
Row cuts[36][34];
struct Flower {P p;float a,d,h,first,end;};
struct Stem {P base,elbow,head;float r,az,el,len,fall,roll,width,tile;};
struct Leaf {P root;float len;P a;float wide;P b;float fall;P rgb;float tile;};
static_assert(sizeof(Stem)==17*4 && sizeof(Flower)==8*4 && sizeof(Leaf)==16*4);

uint32_t state=1761449;
float randu(){
 state=state*1664525u+1013904223u;
 return float(state>>8)*(1.f/16777216);
}
int choice(float s){
 return lroundf((2*randu()-1)*s);
}

// Split the 50 m hall into sparse 8 cm cubes of 1 cm voxels.
// The grid contains separate bits for drippers, woody stems and tips.
struct Grid {
 static constexpr int W=77,H=128,D=646;
 struct Block{Mask v[512]={};};
 vector<Block> blocks;
 vector<unsigned> map;
 Grid():map(W*H*D,0){
   blocks.push_back({});
   blocks.reserve(90000);
 }
 void paint(int x,int y,int z,Mask flag){
   if(x<0||y<0||z<0||x>=W*8||y>=H*8||z>=D*8)return;
   unsigned &loc=map[((z>>3)*H+(y>>3))*W+(x>>3)];
   if(!loc){loc=blocks.size();blocks.emplace_back();}
   blocks[loc].v[(((z&7)<<6)|((y&7)<<3)|(x&7))]|=flag;
 }
 void paint(P p,Mask m,bool expand=false,Mask border=0){
   int x=int(100*p.x)-600,y=int(100*p.y)+8,z=int(100*p.z+2584);
   paint(x,y,z,m);
   if(!expand)return;
   if(!border)border=m;
   paint(x+1,y,z,border);paint(x-1,y,z,border);
   paint(x,y-1,z,border);paint(x,y+1,z,border);
   paint(x,y,z-1,border);paint(x,y,z+1,border);
 }
 Mask read(P p)const{
   int x=int(100*p.x)-600,y=int(100*p.y)+8,z=int(100*p.z+2584);
   if(x<0||y<0||z<0||x>=W*8||y>=H*8||z>=D*8)return fixture;
   unsigned loc=map[((z>>3)*H+(y>>3))*W+(x>>3)];
   return blocks[loc].v[(((z&7)<<6)|((y&7)<<3)|(x&7))];
 }
} grid;
bool blocked(P p){
 float z=fabsf(p.z-roundf(p.z/7.2f)*7.2f);
 float wall=z>3.046f?9.981f:z>2.374f?10.333f:p.y<2.019f?10.391f:10.791f;
 return p.x>wall||p.y<.024f||(p.y<2.175f&&p.x<7.749f)||fabsf(p.z)>24.91f;
}

template<class Fun>bool fillQuad(const Quad &q,float rate,Fun emit){
 int n=max(1,int(ceilf(max((q.a-q.b).length(),(q.c-q.d).length())*rate)));
 int m=max(1,int(ceilf(max((q.a-q.d).length(),(q.b-q.c).length())*rate)));
 for(int j=0;j<=m;j++){
    float t=j/float(m);
    P a=mix(q.a,q.d,t),b=mix(q.b,q.c,t);
    for(int i=0;i<=n;i++)if(!emit(mix(a,b,i/float(n))))return false;
 }
 return true;
}
void install(const vector<Quad>& mesh,Mask m,bool extend){
 for(auto q:mesh)fillQuad(q,179,[&](P p){grid.paint(p,m,extend);return true;});
}
struct Head {
 int angle=0,rise=0,reach=0;
 float cost()const{return fabsf(angle)*.44f+abs(rise)*6.f+abs(reach)*4.379f;}
};
struct Shoot{
 int turn=0,rise=0,reach=0,twist=0,lift=0,tip=0,shorter=0,narrow=0;
 float cost()const{
    return .817f*abs(turn)+2.4f*abs(rise)+.71f*abs(reach)+.886f*abs(twist)
          +.766f*abs(lift)+.431f*abs(tip)+2.37f*abs(shorter)+1.21f*abs(narrow);
 }
};

// At the foot of a flower only the first three centimetres enter the
// soil. Fit the head before opening the larger leaves around it.
int fitFlower(const vector<Quad>& shapes,const Flower &f,Head opt,bool write,int worst){
 float a=.001f*opt.angle,c=cosf(a),s=sinf(a);
 float r=.001f*opt.rise,extend=.001f*opt.reach;
 float x=cosf(f.a+a)*extend*1.076f,z=sinf(f.a+a)*extend*1.076f;
 int score=0;
 for(int i=f.end-1;i>=int(f.first);i--){
   bool body=i>=int(f.first)+48;
   const auto project=[&](P p){
      P local=p-f.p;
      P w=local.spin(c,s);
      if(body)return f.p+w+P{x,r,z};
      float scale=extend/f.d;
      return f.p+w+P{w.x*scale,(local.y+.017f)*r/f.h,w.z*scale};
   };
   auto q=shapes[i];
   Quad m={project(q.a),project(q.b),project(q.c),project(q.d)};
   if(!fillQuad(m,write?172.f:69.f,[&](P p){
      if(!body&&p.y<f.p.y+.05f)return true;
      if(write){grid.paint(p,body?flower:peduncle,true);return true;}
      if(blocked(p))score+=50000;
      auto code=grid.read(p);
      if(code&(fixture|flower|peduncle))score+=body?260:15;
      if(code&leader)score+=body?44:1;
      return score<worst;
   }))break;
 }
 return score;
}
long long testedFlowers=0;
Head openFlower(const vector<Quad>& q,const Flower &f,bool raw,int &change,int &loss){
 Head chosen;
 float best=1e9;
 int rem=0;
 for(int i=0;i<(raw?1:512);i++){
    float size=(i<32?.32f:i<123?.561f:1.);
    Head h;
    if(i)h={choice(1170*size),choice(min(143.f,f.h*352)*size),choice(min(124.f,f.d*664)*size)};
    if(h.cost()>=best)continue;
    testedFlowers++;
    int score=fitFlower(q,f,h,false,int((best-h.cost())/9.f)+1);
    float cost=h.cost()+9*score;
    if(cost<best){chosen=h;best=cost;rem=score;}
    if(!best)break;
 }
 loss+=rem>0;
 if(chosen.cost())change++;
 fitFlower(q,f,chosen,true,0);
 return chosen;
}

// Construct exactly the frame used by the live vertex program, with
// coordinates from the scan including the asymmetric position of the
// midrib. Keep the free edge free to flex in either direction.
Leaf unfold(Stem &s,const Shoot &o){
 float angle=o.turn*.001f,c=cosf(angle),u=sinf(angle);
 auto shift=[&](P p,float t){
    P v=(p-s.base).spin(c,u);
    float f=1+o.reach*.001f;
    return s.base+P{v.x*f,v.y+t*o.rise*.001f,v.z*f};
 };
 s.head=shift(s.head,1.f);
 s.elbow=shift(s.elbow,.68f);
 s.az+=(o.turn+o.twist)*.001f;s.el+=o.lift*.001f;s.roll+=o.tip*.001f;
 s.len*=1+o.shorter*.001f;s.width*=1+o.narrow*.001f;
 c=cosf(s.az);u=sinf(s.az);
 float e=sinf(s.el),v=cosf(s.el),m=cosf(s.roll),a=sinf(s.roll);
 return {s.head,s.len,{-u*m-c*e*a,v*a,c*m-u*e*a},s.width,{c*v,e,u*v},s.fall,{},s.tile};
}
struct Print{
 P x,y,n,p;
 float size,wide,base,phase,wave;
 Row* rows;
 Print(const Leaf& l){
   x=l.a;y=l.b;n=cross(x,y);p=l.root;
   size=l.len;wide=l.wide;base=l.fall;
   phase=(l.tile-floorf(l.tile))*6.28318531f;
   wave=sinf(phase);
   int id=int(l.tile)-16;
   assert(id>=0&&id<36);
   rows=cuts[id];
 }
 void at(P *line,int row,float stir)const{
    auto u=rows[row];
    float t=u.z,angle=max(.03f,base+stir),turn=(.321f*wave+.413f*stir)*t;
    float r=sinf(t*angle),v=cosf(t*angle);
    P spine=(y*r-n*(1-v))*(1/angle);
    P up=y*r+n*v;
    P side=x*cosf(turn)+up*sinf(turn);
    up=up*cosf(turn)-x*sinf(turn);
    for(int k=0;k<=4;k++){
       float across=u.x+(u.y-u.x)*(.25f*k);
       float b=across*wide,d=fabsf((across-u.w)*wide);
       float w=clamp((d-.0f)/.13f,0.f,1.f);
       float rib=.00625f*cosf(44.7f*(t-.56f*d)+phase)*w*w*(3.f-2.f*w);
       float roll=d*(.161f-.047f*wave)-d*d*(.712f+.211f*wave)+rib;
       line[k]=p+(spine+side*b+up*roll)*size;
    }
 }
};
static long long tests=0,forms=0;
static constexpr auto poses=array<float,3>{0.f,-.141f,.141f};
bool stemPass(const Stem& s,bool write,int allow){
 P prev=s.base;
 for(int i=1;i<=7;i++){
   float t=i/7.f;
   P top=mix(mix(s.base,s.elbow,t),mix(s.elbow,s.head,t),t);
   int steps=int((top-prev).length()*132)+1;
   for(int k=1;k<=steps;k++){
     P p=mix(prev,top,k/float(steps));
     if(p.y<s.base.y+.078f)continue;
     if(write){grid.paint(p,stalk,true);continue;}
     if(blocked(p))return false;
     auto code=grid.read(p);
     if(code&(broad|flower|fixture))return false;
     if(!allow&&(code&(rim|peduncle)))return false;
   }
   prev=top;
 }
 return true;
}
// Bark and petals are hard exclusion zones. A slender fern stem can
// brush the outermost edge of a leaf if a rosette becomes crowded.
bool fits(P p,int allow){
 if(blocked(p))return false;
 if(allow==0)return !grid.read(p);
 if(allow==1)return !(grid.read(p)&Mask(~leader));
 return !(grid.read(p)&(fixture|flower|peduncle|broad|stalk));
}
bool plant(const Stem& raw,const Shoot& opt,bool write,int allow){
 Stem s=raw;
 Print blade(unfold(s,opt));
 tests++;
 if(!stemPass(s,write,allow))return false;
 P a[5],b[5];
 if(!write){
   for(int row:{16,6,26,31,2,11,21}){
      blade.at(a,row,0.f);
      for(auto p:a)if(!fits(p,allow))return false;
   }
 }
 forms++;
 for(auto stir:poses){
   blade.at(a,0,stir);
   for(int row=1;row<=32;row++){
     blade.at(b,row,stir);
     for(int i=0;i<4;i++){
       if(!fillQuad({a[i],a[i+1],b[i+1],b[i]},write?153.f:97.f,[&](P p){
          if(!write)return fits(p,allow);
          grid.paint(p,broad,true,rim);
          return true;
       }))return false;
     }
     copy(b,b+5,a);
   }
 }
 return true;
}

Shoot growLeaf(const Stem& s,bool raw,int &change,int &partial,int &removed){
 Shoot chosen;
 float cost=1e9;
 int level=-1;
 for(int i=0;i<(raw?1:1864);i++){
    int allow=i<349?0:i<1192?1:2;
    if(i>=300&&level==0)break;
    if(i>=802&&level==1)break;
    float v=(i<48?.279f:i<162?.558f:i<346?.817f:i<812?.846f:1.f);
    Shoot h;
    if(i){
      int turn=choice(1241*v);
      int rise=choice(min(233.f,1000.f*(s.head.y-s.base.y)*.533f)*v);
      int reach=choice(392.f*v);
      int twist=choice(477*v),lift=choice(658*v),tip=choice(661*v);
      int shorter=-abs(choice(268*v)),narrow=-abs(choice(251*v));
      if(i>=1230&&i%3==1){
         turn=choice(1876);
         lift=choice(928);
         shorter=-abs(choice(317));
         rise=choice(min(311.f,1000.f*(s.head.y-s.base.y)*.682f));
      }
      h={turn,rise,reach,twist,lift,tip,shorter,narrow};
    }
    float q=h.cost()+allow*2231.f;
    if(q>=cost)continue;
    if(!plant(s,h,false,allow))continue;
    chosen=h;cost=q;level=allow;
    if(!cost)break;
 }
 if(level<0&&!raw){removed++;return {9999};}
 if(chosen.cost())change++;
 if(level>0)partial++;
 plant(s,chosen,true,0);
 return chosen;
}
struct Twist {
 int turn=0,lift=0,roll=0,shorten=0;
 float cost()const{return .96f*abs(turn)+.883f*abs(lift)+.56f*abs(roll)+2.037f*abs(shorten);}
};

Leaf fold(Leaf l,Twist t){
 float az=atan2f(l.b.z,l.b.x),el=asinf(clamp(l.b.y,-1.f,1.f));
 float u=cosf(az),v=sinf(az);
 float s=-sinf(el)*(u*l.a.x+v*l.a.z)+cosf(el)*l.a.y;
 float c=-v*l.a.x+u*l.a.z;
 float roll=atan2f(s,c)+t.roll*.001f;
 az+=t.turn*.001f;el+=t.lift*.001f;
 c=cosf(az);s=sinf(az);
 u=sinf(el);v=cosf(el);
 float a=sinf(roll),m=cosf(roll);
 l.a={-s*m-c*u*a,v*a,c*m-s*u*a};
 l.b={c*v,u,s*v};
 l.len*=1.f+t.shorten*.001f;
 return l;
}
bool pinnaPass(const Leaf &l,bool write,Mask no){
 Print blade(l);
 P a[5],b[5];
 if(!write){
   for(int row:{2,16,28}){
      blade.at(a,row,0.f);
      for(auto p:a)if(blocked(p)||(grid.read(p)&no))return false;
   }
 }
 for(auto stir:poses){
   blade.at(a,0,stir);
   for(int row=1;row<=32;row++){
     blade.at(b,row,stir);
     for(int i=0;i<4;i++){
       if(!fillQuad({a[i],a[i+1],b[i+1],b[i]},write?122.f:123.f,[&](P p){
          if(write){grid.paint(p,sprig);return true;}
          return !blocked(p)&&!(grid.read(p)&no);
       }))return false;
     }
     copy(b,b+5,a);
   }
 }
 return true;
}
struct Clip {unsigned index;Twist angles;};
vector<Clip> refine(const vector<Leaf>& tiny,int &gone){
 vector<Clip> clips;
 long long tests=0;
 constexpr Mask contact=fixture|flower|peduncle|broad|stalk;
 for(unsigned j=0;j<tiny.size();j++){
    auto &l=tiny[j];
    if(pinnaPass(l,false,contact|rim|sprig)){
        pinnaPass(l,true,0);
        continue;
    }
    float cost=1.e9;
    Twist chosen;
    int level=-1;
    for(int k=0;k<274;k++){
       int tier=k<24?0:k<102?1:2;
       if(tier>level&&level>=0)break;
       Mask avoid=contact;
       if(tier<2)avoid|=rim;
       if(!tier)avoid|=sprig;
       float v=tier==0?.398f:tier==1?.78f:1.f;
       Twist a;
       if(k&&k!=24&&k!=102)a={choice(1487*v),choice(976*v),choice(876*v),-abs(choice(367*v))};
       if(a.cost()>=cost)continue;
       tests++;
       if(!pinnaPass(fold(l,a),false,avoid))continue;
       chosen=a;cost=a.cost();level=tier;
       if(cost==0)break;
    }
    if(level<0){
       gone++;
       clips.push_back({j,{9999}});
       continue;
    }
    pinnaPass(fold(l,chosen),true,0);
    if(cost>0)clips.push_back({j,chosen});
 }
 fprintf(stderr,"pin adjustments %zu absent %d candidates %lld\n",clips.size(),gone,tests);
 return clips;
}
template<class V>vector<V> readIn(int n){
 vector<V> data(n);
 if(fread(data.data(),sizeof(V),n,stdin)!=size_t(n))exit(2);
 return data;
}
int main(int argc,char**){
 const bool raw=argc>1;
 auto h=readIn<unsigned>(6);
 if(fread(&cuts,sizeof(cuts),1,stdin)!=1)return 3;
 auto heads=readIn<Flower>(h[0]);
 auto crowns=readIn<Stem>(h[1]);
 auto shapes=readIn<Quad>(h[2]);
 auto copper=readIn<Quad>(h[3]);
 auto wood=readIn<Quad>(h[4]);
 auto tiny=readIn<Leaf>(h[5]);
 install(copper,fixture,true);
 install(wood,leader,false);

 int alter=0,unmet=0;
 vector<Head> buds;
 for(const auto &head:heads)buds.push_back(openFlower(shapes,head,raw,alter,unmet));
 fprintf(stderr,"heads %zu altered %d crowded %d visits %lld\n",heads.size(),alter,unmet,testedFlowers);
 printf("// Grown by tools/works/nursery/train.mjs. Angles in mrad, lengths in mm.\nexport const corollas=[\n");
 for(auto o:buds){
   if(o.cost())printf("[%d,%d,%d]",o.angle,o.rise,o.reach);
   puts(",");
 }
 puts("]\nexport const shoots=[");
 vector<int> order(crowns.size());
 iota(order.begin(),order.end(),0);
 stable_sort(order.begin(),order.end(),[&](int i,int j){
    const auto &a=crowns[i],&b=crowns[j];
    return a.len*a.width>b.len*b.width;
 });
 vector<Shoot> chosen(order.size());
 int revised=0,partial=0,lost=0;
 for(auto i:order)chosen[i]=growLeaf(crowns[i],raw,revised,partial,lost);
 for(auto o:chosen){
   if(o.cost())printf("[%d,%d,%d,%d,%d,%d,%d,%d]",o.turn,o.rise,o.reach,o.twist,o.lift,o.tip,o.shorter,o.narrow);
   puts(",");
 }
 puts("]\nexport const fineShoots=[");
 int gone=0;
 auto edits=refine(tiny,gone);
 for(const auto &e:edits){
    auto t=e.angles;
    printf("[%u,%d,%d,%d,%d],\n",e.index,t.turn,t.lift,t.roll,t.shorten);
 }
 puts("]");
 fprintf(stderr,"crowns %zu resized %d relaxed %d culled %d candidates %lld full %lld blocks %zu small %zu\n",chosen.size(),revised,partial,lost,tests,forms,grid.blocks.size(),tiny.size());
}
