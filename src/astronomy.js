// All distances within the polar sky are measured in equatorial radii.
// Intersect the ray with an oblate spheroid and the equatorial ring plane
// separately. Compare both depths, then trace a second ray for sunlight.
export const astronomy = `
float orbitalBand(float r,float lo,float hi,float edge){
  return smoothstep(lo-edge,lo+edge,r)*(1.-smoothstep(hi-edge,hi+edge,r));
}
float ringMass(float r,float aa){
  float mass=.043*orbitalBand(r,1.15,1.242,aa);
  mass+=.34*orbitalBand(r,1.243,1.524,aa);
  mass+=.97*orbitalBand(r,1.524,1.949,aa);
  mass+=.13*orbitalBand(r,1.949,2.027,aa);
  mass+=.76*orbitalBand(r,2.027,2.269,aa);
  mass+=.38*orbitalBand(r,2.319,2.324,aa);
  mass*=1.-.97*orbitalBand(r,2.212,2.22,aa);
  mass*=1.-.86*orbitalBand(r,2.256,2.259,aa);
  mass*=1.-.49*orbitalBand(r,1.403,1.411,aa);
  return mass;
}
vec3 constellation(vec2 uv,float scale,float cut,float width){
  vec2 grid=uv*scale;
  vec2 id=floor(grid);
  vec2 local=fract(grid)-.5;
  float s=hash(id+4.3);
  vec2 at=vec2(hash(id+43.),hash(id-121.))*.64-.32;
  float d=length(local-at);
  float r=.009+.037*s*s*s*s;
  float kernel=max(r,min(.4,width*scale*.49));
  float light=exp(-2.*d*d/(kernel*kernel))*r/kernel;
  light+=.049*exp(-1.7*d*d/(.022+kernel*kernel));
  vec3 tint=mix(vec3(.52,.687,1.),vec3(1.,.91,.731),hash(id+170.));
  return smoothstep(cut,1.,s)*light*1.68*tint;
}
vec3 universe(vec3 direction){
  vec2 uv=direction.xy/max(.053,abs(direction.z));
  float width=max(.00004,length(fwidth(uv)));
  vec3 sky=vec3(.006,.013,.029);
  float background=noise(uv*3.7)*.53+.24*noise(uv*11.)+.16*noise(uv*38.)+.07*noise(uv*87.);
  float cloud=exp(-pow(4.*abs(uv.x*.71-uv.y-.24+.207*background),2.));
  sky+=cloud*background*background*vec3(.061,.069,.105)+background*.013;
  sky+=constellation(uv+314.26,36.,.958,width);
  sky+=constellation(uv-13.28,136.,.977-.023*cloud,width)*.71;
  sky+=constellation(uv+76.19,389.,.992-.016*cloud,width)*.46;
  vec3 centerDir=normalize(vec3(-.383,.276,-1.));
  vec3 l=normalize(cross(centerDir,vec3(0.,1.,0.)));
  vec3 n=cross(l,centerDir);
  // A small opaque moon beyond the outer edge of the rings.
  vec3 moon=normalize(centerDir-.322*l+.172*n);
  float limb=length(direction-moon);
  if(limb<.016){
    vec2 uvMoon=vec2(dot(direction-moon,l),dot(direction-moon,n))/.0134;
    float front=sqrt(max(.0,1.-dot(uvMoon,uvMoon)));
    float light=max(.0,dot(vec3(uvMoon,front),normalize(vec3(-.96,.28,.52))));
    vec3 ice=mix(vec3(.62,.39,.211),vec3(.986,.762,.546),.5+.39*noise(uvMoon*12.));
    ice*=.034+.97*light+.28*pow(1.-front,4.);
    sky=mix(sky,ice,1.-smoothstep(.0134-width*.5,.0134+width*.5,limb));
  }
  if(dot(direction,centerDir)<.933)return sky;
  vec3 axis=normalize(.449*l+.88*n-.315*centerDir);
  vec3 side=normalize(cross(axis,-centerDir));
  vec3 polar=cross(side,axis);
  mat3 space=mat3(side,axis,polar);
  vec3 ray=direction*space;
  vec3 origin=(-7.28*centerDir)*space;
  vec3 light=normalize(vec3(-.92,.393,.485));
  const vec3 metric=vec3(1.,1.1095,1.);
  vec3 a=origin*metric;
  vec3 b=ray*metric;
  float A=dot(b,b),B=dot(a,b);
  float surface=B*B-A*(dot(a,a)-1.);
  float edge=clamp(width*9.,.0008,.043);
  float planetDistance=30.;
  if(surface>-edge){
    float depth=(-B-sqrt(max(0.,surface)))/A;
    vec3 at=origin+depth*ray;
    vec3 normal=normalize(at*metric*metric);
    float sunDot=dot(normal,light);
    float mu=clamp(-dot(ray,normal),.0,1.);
    float noon=pow(max(.0,sunDot),.61);
    float latitude=clamp(at.y*metric.y,-1.,1.);
    float longitude=atan(at.x,at.z);
    float y=latitude+.007*(noise(vec2(longitude*5.3,latitude*22.))-.5);
    float bands=noise(vec2(y*47.,2.))*.06+.047*noise(vec2(y*167.,24.))+.034*noise(vec2(y*412.,-9.));
    bands+=.018*noise(vec2(y*297.,longitude*39.+clock*.005));
    bands+=.037*sin(y*18.)+.019*cos(y*51.)-.061;
    float heat=cos(latitude*7.-.39);
    vec3 gas=mix(vec3(.658,.515,.392),vec3(.993,.898,.715),.5+.44*heat);
    gas=mix(gas,vec3(.633,.732,.787),.83*smoothstep(.61,.963,abs(latitude)));
    gas+=bands*vec3(.86,1.,1.06);
    gas+=vec3(.044,.059,.083)*orbitalBand(abs(y),.111,.16,.012);
    gas*=1.-.16*orbitalBand(abs(y),.376,.454,.009);
    float ringRadius=length(at-light*(at.y/light.y));
    float shadow=ringMass(ringRadius,.006)*step(at.y,0.);
    float twilight=exp(-8.*abs(sunDot));
    float haze=pow(1.-mu,3.)*(.21+.79*smoothstep(-.15,.4,sunDot));
    vec3 body=gas*(noon*(1.02-.57*shadow)+.037);
    body+=vec3(.14,.222,.334)*haze+vec3(.016,.027,.056)*twilight;
    sky=mix(sky,body,smoothstep(-edge,edge,surface));
    if(surface>.0)planetDistance=depth;
  }else sky+=vec3(.038,.077,.138)*exp(max(-62.,surface*28.));
  if(abs(ray.y)>.0001){
    float depth=-origin.y/ray.y;
    vec3 point=origin+ray*depth;
    float radius=length(point.xz);
    if(depth<planetDistance&&depth>0.&&radius<2.4){
      float aa=clamp(.38*width*depth,.0008,.021);
      float matter=ringMass(radius,aa);
      float dust=noise(vec2(radius*62.,1.824))*.14+.09*noise(vec2(radius*247.,4.7));
      dust+=.12*noise(vec2(radius*819.,31.))*(1.-smoothstep(.001,.004,aa));
      float grain=.83+.048*cos(radius*147.)+.029*cos(radius*381.)+dust;
      vec3 rings=mix(vec3(.652,.598,.528),vec3(.856,.798,.692),orbitalBand(radius,1.532,1.948,.007))*grain;
      vec3 toLight=light*metric;
      vec3 r=point*metric;
      float parameter=max(0.,-dot(r,toLight)/dot(toLight,toLight));
      float distanceToPlanet=length(r+parameter*toLight);
      rings*=.071+.929*smoothstep(.995,1.005,distanceToPlanet);
      sky=mix(sky,rings,clamp(matter*(.87+.21*grain),0.,1.));
    }
  }
  return sky;
}
`
