#include "ray.hpp"
// Eight orthogonal plots of each set. Wall details stay on their own
// plane. The three furniture passes keep coverage, including the
// gaps between the legs of a table. Lighting sees all eight passes.
constexpr float W=3.62f,H=3.262f,D=4.083f;
constexpr float fog=.14f;
V finish(V p,V n,V c,int m){
    float x=p.x,z=p.z,y=p.y;
    float u=abs(n.x)>abs(n.z)?z:x,v=abs(n.y)>.69f?z:y;
    float grit=noise(u*177.f,v*189.f);
    float k=.93f+.145f*grit;
    switch(m){
      case 80:{
         float q=x*5.717f;
         float g=z*.657f+random01(int(floorf(q))+53);
         float f=min(min(fract(q),1-fract(q)),5.37f*min(fract(g),1-fract(g)));
         float knot=noise(x*6.33f,z*1.553f);
         float boards=random01(int(floorf(q))+int(floorf(g))*314);
         k=.633f+.211f*knot+.284f*boards+.15f*noise(x*61+5*knot,z*4.27f);
         if(f<.015f)k*=.59f;
      }break;
      case 81:{
         float a=fract(u*4.226f);
         float b=fract(v*3.592f);
         float vein=cosf(tau*a)*.341f+cosf(tau*b)*.471f;
         float flower=sq(a-.5f)+sq(b-.5f);
         k=.902f+.071f*vein+.112f*grit;
         k-=.141f*(abs(vein)<.068f||abs(flower-.056f)<.027f);
      }break;
      case 82: {
         float l=noise(u*3.418f,v*11.27f);
         k=.779f+.236f*noise(u*3.692f,v*92.44f+l*4.112f)+.219f*l;
      }break;
      case 83: {
         float a=noise(u*4.87f+noise(u*3.59f,v*2.295f),v*6.64f);
         k=.822f+.227f*a+.072f*grit;
         k-=.231f*(abs(a-.62f)<.04f);
      }break;
      case 84:{
         float a=u*3.292f,b=v*3.292f;
         k*=((int(floorf(a))+int(floorf(b)))&1)?.42f:1.01f;
         if(fract(a)<.026f||fract(b)<.026f)k*=.489f;
      }break;
      case 87:{
         k*=.93f+.184f*noise(x*5.241f,y*11.77f);
         float band=fract(v*2.956f);
         if((band<.24f&&band>.185f)||(band>.834f&&band<.865f))c=blend(c,V{1,.822f,.54f},.671f);
      }break;
      case 88: {
         k*=.922f+.137f*noise(u*7.871f,v*18.f)+.065f*sinf(321.f*v);
      }break;
      case 89: {
         float a=fract(x*4.112f+z*2.273f),b=fract(y*3.18f);
         k*=.783f+.327f*(sin(tau*a)*sin(tau*b)>.0f);
      }break;
      case 90:{
         float a=u*4.923f,b=v*9.416f;
         if(fract(a+.5f*floorf(b))<.021f||fract(b)<.052f)c=blend(c,grey(.83f),.49f);
         k*=.889f+.176f*random01(int(floorf(a))+int(floorf(b))*23);
      }break;
      case 91:{
         float d=abs(x)+abs(z+2.11f);
         float g=sinf(tau*(3.554f*d+.124f*cosf(x*32.f)));
         if(g>.521f)c=blend(c,V{.939f,.742f,.472f},.53f);
         else if(g<-.672f)k*=.66f;
      }break;
      case 92:{
        k*=.721f+.432f*fract(u*11.9f);
      }break;
    }
    return c*k;
}
V direct(const Scene& s,V at,V n,unsigned seed,int samples){
    V color=grey(.0f);
    for(const auto& lamp:s.lights){
      V e=lamp.p-at;
      if(dot(e,n)<-lamp.r)continue;
      V dir=unit(e);
      V u=unit(cross(dir,abs(dir.y)<.93f?V{0,1,0}:V{1,0,0})),v=cross(u,dir);
      float phase=random01(seed+19);
      for(int j=0;j<samples;++j){
        float a=(phase+j*.6180339887f)*tau;
        float r=sqrtf((j+.413f)/samples)*lamp.r;
        V q=e+u*(cosf(a)*r)+v*(sinf(a)*r);
        float d=len(q);
        V ray=unit(q);
        float f=dot(ray,n);
        if(f<=0)continue;
        if(d>lamp.r&&!s.clear(at,ray,d-lamp.r))continue;
        float energy=(.113f+.887f*f)/((.652f+.572f*d*d)*samples);
        color+=lamp.power*energy;
      }
      seed+=131;
    }
    return color;
}
V radiance(const Scene& s,const Surface& wall,V n,V at,V view,unsigned seed,int rays) {
    const int m=int(wall.mat);
    V base=finish(at,n,wall.c,m);
    if(m==85||m==86)return base*(m==85?2.43f:1.51f);
    const V pos=at+n*.00131f;
    const V axis=abs(n.y)>.883f?V{1,0,0}:V{0,1,0};
    const V u=unit(cross(axis,n)),v=cross(n,u);
    float angle=random01(seed);
    V indirect{};
    for(int i=0;i<rays;i++){
       float a=tau*fract(angle+.6180339887f*i);
       float r=sqrtf((i+.38f)/rays);
       V direction=n*sqrtf(1.f-r*r)+u*(cosf(a)*r)+v*(sinf(a)*r);
       V p,b;
       const auto* other=s.crossRoom(pos,direction,~0U,p,b);
       if(!other){
         indirect+=V{.497f,.567f,.658f}*(.724f+.537f*direction.y);
         continue;
       }
       float span=len(p-pos);
       V colour=other->c;
       float sky=.28f+.376f*max(.0f,b.y);
       float clear=smooth(.0f,.69f,span);
       if(other->mat==85)sky=1.123f;
       indirect+=colour*((.201f+.563f*clear)*sky)+grey(.069f*clear);
    }
    indirect=indirect*(1.f/rays);
    V lit=direct(s,pos,n,seed,clamp(rays/2,1,16));
    float freedom=sat(.041f+.661f*energy(indirect));
    float diff=.119f+(.036f*n.y+.079f)*smooth(-D,.0f,at.z);
    V result=base*(grey(diff)+indirect*1.29f+lit*(.657f+freedom));
    float fresnel=sq(sat(1.f+dot(view,n)));
    if(m==83||m==90||m==82||m==80||m==2||m==18){
       const V out=view-n*(2.f*dot(view,n));
       float flash=powf(max(0.f,out.z),14.f);
       result+=V{.673f,.831f,.935f}*((.019f+fresnel*.096f+flash*.147f)*(.329f+energy(indirect)));
    }
    return result;
}
struct Plate {
  int width,height,pitch,trim,side;
  vector<uint8_t> pixel;
  Plate(int k,int count):width(k*16),height(k*((count+1)/2)),pitch(k),trim(max(3,k/28)),side(k-2*trim),pixel(width*height*4){}
  void tile(const Scene& s,int address,int layer,int rate,int rays){
    const int x0=((address&1)*8+layer)*pitch, y0=(address/2)*pitch;
    const float depths[3]={3.471f,2.164f,.817f};
    const V eye={.0f,H*.482f,5.721f};
    int occupied=0;
    #pragma omp parallel for schedule(dynamic,3) reduction(+:occupied)
    for(int j=0;j<side;j++)for(int i=0;i<side;i++){
      V colour{};
      int n=0;
      for(int a=0;a<rate;a++)for(int b=0;b<rate;b++){
        unsigned seed=hash32(address*3148237+i*740131U+j*120317U+a*171321U+b*440773U);
        float u=(i+(a+.17f+.644f*random01(seed))/rate)/side;
        float v=1-(j+(b+.174f+.637f*random01(seed+6734))/rate)/side;
        float x=(u-.5f)*W,y=v*H;
        V p,d;
        if(layer==0){p={x,y,0};d={0,0,-1};}
        else if(layer<3){p={0,y,-D*u};d={layer==1?-1.f:1.f,0,0};}
        else if(layer<5){p={x,H*.5f,-D*v};d={0,layer==3?-1.f:1.f,0};}
        else{p=eye;d=unit(V{x,y,-depths[layer-5]}-eye);}
        V anchor,normal;
        const auto* face=s.crossRoom(p,d,1U<<layer,anchor,normal);
        if(!face)continue;
        colour+=radiance(s,*face,normal,anchor,d,seed+1493,rays);
        n++;
      }
      int at=4*(x0+i+trim+(y0+j+trim)*width);
      V linear=n?colour*(1.f/n):V{};
      auto channel=[](float v){
         // Preserve lamp bloom and dim corners in the same exposure.
         v=max(.0f,v);
         v=powf(v,.734f)*.886f;
         if(v>.813f)v=.813f+.187f*(1.f-expf(-5.348f*(v-.813f)));
         return uint8_t(.5f+255.f*sat(v));
      };
      pixel[at]=channel(linear.x);
      pixel[at+1]=channel(linear.y);
      pixel[at+2]=channel(linear.z);
      pixel[at+3]=uint8_t(.5f+255.f*n/(rate*rate));
      occupied+=(n>0);
    }
    if(layer<5&&occupied!=side*side)throw runtime_error("Missing wall pixels");
    for(int j=0;j<pitch;j++)for(int i=0;i<pitch;i++){
       int x=clamp(i,trim,pitch-trim-1),y=clamp(j,trim,pitch-trim-1);
       if(x==i&&y==j)continue;
       int a=4*(x0+i+(y0+j)*width),b=4*(x0+x+(y0+y)*width);
       for(int k=0;k<4;k++)pixel[a+k]=pixel[b+k];
    }
  }
  void save(const char* path)const{
     uint8_t* image=nullptr;
     size_t n=WebPEncodeRGBA(pixel.data(),width,height,width*4,92,&image);
     if(!image||!n)throw runtime_error("WebP failed");
     FILE* f=fopen(path,"wb");
     if(!f)throw runtime_error("No output");
     fwrite(image,1,n,f);
     fclose(f);
     WebPFree(image);
     fprintf(stderr,"Wrote %s  %d x %d, %zu bytes\n",path,width,height,n);
  }
};
int main(int argc,char** argv){
  if(argc<6){fprintf(stderr,"render INPUT OUTPUT PITCH GRID RAYS\n");return 1;}
  device=rtcNewDevice("threads=2");
  if(!device||!rtcGetDeviceProperty(device,RTC_DEVICE_PROPERTY_RAY_MASK_SUPPORTED))throw runtime_error("Ray masks required");
  auto start=omp_get_wtime();
  auto source=fopen(argv[1],"rb");
  if(!source)throw runtime_error("Sets not found");
  int n=0;
  if(fread(&n,4,1,source)!=1||n<1||n>64)throw runtime_error("Bad number of rooms");
  Plate data(atoi(argv[3]),n);
  for(int i=0;i<n;i++){
    Scene s;
    s.load(source);
    for(int j=0;j<8;j++)data.tile(s,i,j,atoi(argv[4]),atoi(argv[5]));
    fprintf(stderr,"Room %02d / %d  %.2f s\n",i+1,n,omp_get_wtime()-start);
  }
  data.save(argv[2]);
  rtcReleaseDevice(device);
  fclose(source);
}
