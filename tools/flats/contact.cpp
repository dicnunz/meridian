#include <cstdio>
#include <vector>
#include <cstdint>
#include <cmath>
#include <algorithm>
extern "C" uint8_t* WebPDecodeRGBA(const uint8_t*,size_t,int*,int*);
extern "C" void WebPFree(void*);
using namespace std;
// Project the same three lamp passes and perspective as a pedestrian
// looking into each flat. Emit an RGB sheet for inspecting the sets.
int main(int argc,char** argv){
  if(argc<2)return 1;
  FILE* f=fopen(argv[1],"rb");
  if(!f)return 1;
  fseek(f,0,SEEK_END);
  vector<uint8_t> data(ftell(f));
  rewind(f);
  if(fread(data.data(),1,data.size(),f)!=data.size())return 1;
  fclose(f);
  int w,h;
  auto pixels=WebPDecodeRGBA(data.data(),data.size(),&w,&h);
  if(!pixels||w%16!=0)return 1;
  int side=w/16, count=h/side*2, trim=max(3,side/28);
  int cols=argc<3?4:atoi(argv[2]), rows=(count+cols-1)/cols;
  const float eyeX=argc<4?.5f:atof(argv[3]),eyeY=.482f;
  const int size=argc<5?226:atoi(argv[4]);
  printf("P6\n%d %d\n255\n",size*cols,size*rows);
  const float dist[]={.8501102f,.529998f,.200098f};
  for(int j=0;j<size*rows;j++)for(int i=0;i<size*cols;i++){
     int slot=i/size+j/size*cols;
     if(slot>=count||i%size==0||j%size==0){fwrite("\0\0\0",1,3,stdout);continue;}
     float x=(i%size+.5f)/size,y=1-(j%size+.5f)/size;
     float dx=(x-eyeX)*4.083f/5.721f,dy=(y-eyeY)*4.083f/5.721f;
     float tx=((dx>=0)-x)/(abs(dx)<.00001f?.00001f:dx);
     float ty=((dy>=0)-y)/(abs(dy)<.00001f?.00001f:dy);
     float u=min(1.f,min(tx,ty));
     uint8_t rgb[3]={};
     auto blend=[&](int k,float s,float t){
       int a=clamp(trim+int(s*(side-2*trim)),0,side-1);
       int b=clamp(trim+int((1-t)*(side-2*trim)),0,side-1);
       auto q=pixels+4*(w*(b+side*(slot/2))+a+side*(k+8*(slot%2)));
       for(int l=0;l<3;l++)rgb[l]=(rgb[l]*(255-q[3])+q[l]*q[3]+127)/255;
     };
     if(u==1)blend(0,x+dx,y+dy);
     else if(u==tx)blend(dx>0?2:1,u,y+dy*u);
     else blend(dy>0?4:3,x+u*dx,u);
     for(int k=0;k<3;k++)if(u>dist[k])blend(5+k,x+dx*dist[k],y+dy*dist[k]);
     fwrite(rgb,1,3,stdout);
  }
  WebPFree(pixels);
}
