// Secondary normals on paving, mown grass and the planted borders. The
// lighting pass receives the original geometry normal. Only material
// response and micro-occlusion change on this scale.
export const cityFinish = `
vec3 localCover(vec3 c,vec2 p,vec2 radius,float d,vec3 norm,vec2 blocks){
  if(d>92.)return c;
  float fade=1.-smoothstep(23.,92.,d);
  float road=min(abs(radius.x),abs(radius.y));
  float s=min(blocks.x,blocks.y);
  if(road<10.4)return c;
  float green=smoothstep(.017,.054,c.g-c.r);
  float warm=smoothstep(.034,.108,c.r-c.b);
  // Avoid service markings and the coloured tennis surfaces.
  if(s>4.99&&(c.b>c.g*.926||green>.35&&c.b>.772*c.g))return c;
  vec2 delta=vec2(noise(p*.814),noise(p*.71+.151));
  vec2 a=floor(eye.xz/32.)*32.,pos=uvw+eye.xz-a;
  float spread=smoothstep(.036,.148,fwidth(length(vPos)));
  vec2 drift=.086*delta;
  vec2 dx=dFdx(uvw),dz=dFdy(uvw);
  float strength=clamp(1.-.41*spread,.31,1.);
  float size=2.14;
  vec2 q=pos+mod(a,size)+drift;
  if(green>.18&&s>8.18){
    vec3 clipped=grains(0,q/size,dx/size,dz/size,norm,.71);
    float height=noise(p*.476);
    float path=smoothstep(.18,.91,delta.y);
    float greenBelt=step(.0,sin(p.x*1.4+p.y*.521));
    float blade=.391*clipped.g+.236*clipped.b+.373*clipped.r;
    vec3 reflectance=mix(vec3(.966,.991,.901),vec3(1.116,1.051,1.083),path);
    reflectance*=mix(.97,1.041,greenBelt)*(.34+blade*.54+.114*height);
    float rich=1.-smoothstep(.168,.241,c.g);
    if(rich>0.){
      vec3 compost=grains(12,q/size,dx/size,dz/size,norm,.94);
      reflectance=mix(reflectance,compost*vec3(1.831,1.271,1.46),rich);
    }
    vec3 lawn=c*reflectance;
    return mix(c,lawn,fade*green*strength);
  }
  if(warm>.61&&s>9.)return c;
  if(s<4.614){
    float unit=3.437;
    vec3 tar=grains(13,(pos+mod(a,unit))/unit,dx/unit,dz/unit,norm,.86);
    return mix(c,c*tar,fade*.463);
  }
  vec3 aggregate=grains(13,q/size,dx/size,dz/size,norm,.514);
  float l=dot(aggregate,vec3(.283,.563,.154));
  float grain=.875+.237*l+.083*delta.x;
  float rain=1.-.132*smoothstep(.63,.85,storm);
  return mix(c,c*grain*rain,fade*strength);
}
`
