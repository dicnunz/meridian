// Kept in a shared shader module so terrain, glass, clothing, car paint
// and hardware all receive the same cuts in real world units.
export const beamProfile = `
uniform mat4 lampFrame;
uniform vec4 lampPower,lampShape,lampMap;
uniform vec2 lampDepth;
uniform vec3 lampTail;
float reflectorShadow(vec3 pos,vec3 plane,float side,float split){
 if(lampMap.z<.5||pos.z<.188)return 1.;
 float offset=lampMap.z>1.5?side:lampMap.w;
 vec2 q=(pos.xy-vec2(offset,0.))*lampShape.xy/pos.z;
 float edge=max(abs(q.x),abs(q.y));
 if(edge>.998)return 1.;
 vec2 px=clamp((.5+.5*q)*lampMap.xy-.5,vec2(0.),lampMap.xy-1.001);
 if(lampMap.z>1.5)px.x+=lampMap.x*split;
 ivec2 at=ivec2(floor(px));
 vec2 f=fract(px);
 float level=.5+.5*(lampDepth.x+lampDepth.y/pos.z);
 float bias=.000009+.000319/pos.z;
 vec4 block=vec4(
   texelFetch(detailShade,at,0).r,
   texelFetch(detailShade,at+ivec2(1,0),0).r,
   texelFetch(detailShade,at+ivec2(0,1),0).r,
   texelFetch(detailShade,at+ivec2(1),0).r);
 // Linear receiver plane in homogeneous depth. Resolve each of the
 // four taps at its own pixel centre to avoid stripes at grazing angles.
 float denominator=dot(plane,pos-vec3(offset,0.,0.));
 vec2 slope=abs(denominator)>.007?clamp(lampDepth.y*plane.xy/(denominator*lampShape.xy*lampMap.xy),vec2(-.006),vec2(.006)):vec2(0.);
 block-=vec4(0.,slope.x,slope.y,slope.x+slope.y)-dot(slope,f);
 vec4 clear=smoothstep(vec4(level-2.36*bias),vec4(level-.62*bias),block);
 float facing=mix(mix(clear.x,clear.y,f.x),mix(clear.z,clear.w,f.x),f.y);
 return mix(.041+.959*facing,1.,smoothstep(.871,.998,edge));
}
float dippedCone(vec3 p,vec3 plane,float side,float split){
 float d=p.z;
 float x=p.x-side;
 float h=p.y;
 float spread=abs(x-.012*d*sign(side));
 float band=.029*d+.232;
 float pitch=clamp((x+.056)/(.567+d*.174),0.,1.);
 float cutoff=h+d*(.0148-.0213*pitch);
 float shoulder=1.-smoothstep(-.031-.0025*d,.063+.011*d,cutoff);
 float distanceFade=1.-smoothstep(54.,97.,d);
 float falloff=distanceFade/(1.+.0145*d+.00178*d*d);
 float primary=exp2(-1.136*pow(spread/(.341+.115*d),2.));
 float broad=exp2(-1.181*pow(spread/(.774+.371*d),2.));
 float dip=(h+.041*d+.073)/band;
 float saddle=exp2(-.424*dip*dip);
 float low=1.-smoothstep(.157+.193*d,.472+.528*d,-h);
 float crown=1.-smoothstep(.147+.069*d,.27+.286*d,h);
 float lo=shoulder*low*(.635*broad+.693*primary+primary*saddle*1.92+.537*broad*saddle);
 float spill=.361*broad*crown*low+.059*crown*primary;
 float clean=smoothstep(.014,.448,d);
 float throwLight=(lo+spill)*falloff*clean;
 if(throwLight<.00056)return .0;
 return throwLight*reflectorShadow(p,plane,side,split);
}
// Red diffuse returns and the narrow reflected image on wet streets.
// The two images move independently as the chase camera orbits the car.
const vec3 stopGlass=vec3(1.,.038,.012);
float runningLight(vec3 q){
 float w=.388+q.z*.273;
 float slope=(q.y-.148*q.z)*.776;
 float height=.171+.124*q.z;
 return (.364+.636*exp2(-.74*slope*slope/height))*exp2(-.728*q.x*q.x/(w*w)-.412*q.y*q.y);
}
vec3 brakeLight(vec3 p){
 float reach=lampTail.z-p.z;
 if(reach<-.12||reach>=6.33||abs(p.x)>4.33||abs(p.y)>3.91)return vec3(0.);
 float cut=smoothstep(-.12,.226,reach)*(1.-smoothstep(3.79,6.33,reach))/(.637+.798*reach+.384*reach*reach);
 vec3 q=vec3(p.x,lampTail.y-p.y,reach);
 float flux=lampShape.z*runningLight(q+vec3(lampTail.x,0.,0.))+lampShape.w*runningLight(q-vec3(lampTail.x,0.,0.));
 return stopGlass*(1.941*flux*cut);
}
float streak(vec3 p,vec3 camera,vec3 bulb,float grit,float jitter){
 vec2 t=camera.xz-bulb.xz;
 float len=max(.001,length(t));
 t/=len;
 vec2 rel=p.xz-bulb.xz;
 float z=dot(t,rel);
 float x=dot(vec2(t.y,-t.x),rel);
 float middle=len*(bulb.y-p.y)/max(.23,bulb.y+camera.y-2.*p.y);
 float lobe=(z-middle)/(.563+middle*.39);
 float narrow=(x+jitter*.127)/(.094+.083*abs(lobe)+.053*middle);
 float pin=exp2(-1.6*narrow*narrow-.838*lobe*lobe);
 float halo=exp2(-.279*narrow*narrow-.369*lobe*lobe);
 return (.194*halo+pin)*smoothstep(.017,.286,z)*(.381+1.316*grit);
}
vec3 wetRear(vec3 point){
 if(lampShape.z+lampShape.w<.0003||storm<.51)return vec3(0.);
 vec3 p=(lampFrame*vec4(point,1.)).xyz;
 vec3 camera=lampFrame[3].xyz;
 float h=lampTail.y-p.y;
 if(p.z>lampTail.z+.211||p.z<lampTail.z-8.2||abs(p.x)>7.66||h<.32||h>2.1||camera.y<=p.y)return vec3(0.);
 vec2 q=eye.xz+point.xz;
 float speck=noise(q*71.);
 float jitter=.795*noise(q*18.5)+.929*speck-.862;
 float grit=smoothstep(.334,.732,.167*noise(q*2.84)+.468*speck+.365*noise(q*40.32));
 float a=streak(p,camera,lampTail*vec3(-1.,1.,1.),grit,jitter)*lampShape.z;
 float b=streak(p,camera,lampTail,grit,jitter)*lampShape.w;
 return vec3(1.,.071,.029)*(.637*(a+b)*smoothstep(.51,.919,storm)*smoothstep(.32,.74,h)*(1.-smoothstep(1.36,2.1,h)));
}
vec3 photometric(vec3 point){
 if(lampPower.x+lampPower.y+lampShape.z+lampShape.w<=.0001)return vec3(.0);
 vec3 p=(lampFrame*vec4(point,1.)).xyz;
 vec3 plane=cross(dFdx(p),dFdy(p));
 plane*=inversesqrt(max(1.e-18,dot(plane,plane)));
 if(p.z<.001)return (lampShape.z+lampShape.w)>.0001?brakeLight(p):vec3(0.);
 if(p.z>98.)return vec3(.0);
 if(lampPower.w>.5){
   float r2=dot(p,p);
   float cone=p.z*inversesqrt(max(.0001,r2));
   float outer=smoothstep(.819,.959,cone);
   float hotspot=smoothstep(.948,.998,cone);
   if(outer<.001)return vec3(.0);
   float corona=1.-smoothstep(.0,.007,abs(cone-.918));
   float field=.444*outer+1.368*hotspot+.108*corona+1.041*smoothstep(.988,.999,cone);
   // Back the driver current down when aimed at the near field.
   float regulator=mix(.533,1.,smoothstep(5.76,87.,r2));
   float attenuation=regulator*(1.-smoothstep(1083.,3600.,r2))/(.756+.00611*r2);
   float coverage=reflectorShadow(p,plane,0.,0.);
   return mix(vec3(.843,.973,1.208),vec3(1.,.971,.912),hotspot)*field*lampPower.x*attenuation*coverage;
 }
 if(abs(p.x)>2.94+p.z*.944||abs(p.y)>.974+p.z*.547)return vec3(.0);
 float L=lampPower.x>.0?lampPower.x*dippedCone(p,plane,-lampPower.z,0.):0.;
 float Rr=lampPower.y>.0?lampPower.y*dippedCone(p,plane,lampPower.z,1.):0.;
 float height=.024+abs(p.y+.013*p.z);
 float fringe=1.-smoothstep(.028,.11+.017*p.z,height);
 return (L+Rr)*mix(vec3(1.031,1.007,.934),vec3(.887,.979,1.156),fringe)*.596;
}
`
