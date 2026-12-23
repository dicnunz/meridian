#pragma once
#include <cstdio>
#include <cmath>
#include <stdexcept>
namespace {
struct V{
 float x=0,y=0,z=0;
 V operator-(V a) const{return{x-a.x,y-a.y,z-a.z};}
 V operator+(V a) const{return{x+a.x,y+a.y,z+a.z};}
 V operator*(float f) const{return{x*f,y*f,z*f};}
 float norm()const{return sqrtf(x*x+y*y+z*z);}
};
struct Frame{
 float c,s,dy,dz;
 V rotate(V p)const{return {p.x,c*p.y-s*p.z,c*p.z+s*p.y};}
 V map(V p)const{return {p.x,c*p.y-s*p.z+dy,c*p.z+s*p.y+dz};}
 V inverse(V p)const{
   float a=p.y-dy,b=p.z-dz;
   return {p.x,c*a+s*b,-s*a+c*b};
 }
};
struct Face{unsigned m,draw,id;V a,b,c;};

void take(void* p,size_t n){if(fread(p,1,n,stdin)!=n)throw std::runtime_error("truncated drawing");}
}
