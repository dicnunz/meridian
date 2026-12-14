// 300 woven rug, 301 hill print, 302 farm catalogue, 303 newspaper,
// 304–315 pantry labels, 316–319 cloth swatches, 320–383 bindings.
export const printWork = `
uniform sampler2D joinery;
vec3 printed(vec3 pigment,vec2 st,float m){
  vec2 at=vec2(.0),size=vec2(1024.),uv=st;
  vec2 dx=dFdx(st),dy=dFdy(st);
  bool fabric=m>=316.&&m<320.;
  if(m>=320.){
    float n=m-320.;
    at=vec2(1024.+64.*mod(n,16.),256.*floor(n/16.));size=vec2(64.,256.);
  }else if(fabric){
    float k=m-316.;
    at=vec2(k*512.,1536.);size=vec2(512.);
    float pitch=m==319.?.439:m==318.?.36:.712;
    uv=.046+.908*(1.-abs(2.*fract(st/(2.*pitch)) - 1.));
    dx/=pitch;dy/=pitch;
  }else if(m>=304.){
    float n=m-304.;
    at=vec2(1408.+160.*mod(n,4.),1024.+170.*floor(n/4.));size=vec2(160.,170.);
  }else if(m>=301.){
    at=vec2(m==301.?.0:m==302.?640.:1024.,1024.);size=vec2(m==301.?640.:384.,512.);
  }
  uv=clamp(uv,vec2(.0),vec2(1.));
  size-=vec2(4.);
  vec2 tile=(at+vec2(2.)+vec2(uv.x,1.-uv.y)*size)/2048.;
  tile.y=1.-tile.y;
  vec2 scale=size/2048.;
  vec3 colour=textureGrad(joinery,tile,dx*scale,dy*scale).rgb;
  if(m==300.||fabric){
    vec2 rate=m==300.?vec2(4.2,3.4):vec2(1.);
    vec2 k=rate/.54;
    vec2 p=(vec2(2.,2.)+.025+.95*fract(st*k))*.25;
    vec3 weave=textureGrad(mill,p,k*.2375*dFdx(st),k*.2375*dFdy(st)).rgb;
    colour*=.609+.874*dot(weave,vec3(.31,.57,.12));
    if(fabric)colour*=pigment*(m==316.?1.24:m==318.?1.12:1.04);
  }
  return colour;
}
`
