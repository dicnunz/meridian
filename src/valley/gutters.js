// The lane survey provides station, crossfall coordinate and the lips of
// both gutters. Use those for repairs and brake dust. The chip pattern is
// anchored to the world, so it carries across a joint between two meshes.
export const streetUse = `
float slabAge(vec2 q){
  return .51*noise(q*vec2(.097,.1))+.49*noise(q*vec2(.034,.243)+3.136);
}
float tarStrip(float edge,float halfWidth,float dx){
  return clamp((halfWidth+.5*dx-abs(edge))/dx,.0,min(1.,halfWidth*2./dx));
}
vec3 bedding(vec3 c,vec2 p,vec2 u,vec2 a,float gutter,float rubber,float brake,float median,
             float d,float rough,float luma,float runLength,vec3 viewRay,vec3 normal){
  if(d>138.)return c;
  float feature=1.-smoothstep(36.,138.,d);
  float visible=feature*(1.-median);
  float dx=max(a.x,a.y);
  float micro=1.-smoothstep(.026,.156,dx);
  float gravel=rough*.424+(luma-.29)*.667;
  float pits=noise(p*2.358);
  float era=slabAge(p);
  float slurry=.84+.37*era;
  float work=.0;
  // A strip of compacted bitumen follows a utility excavation. Its width,
  // colour, lateral position and length are stable for the life of the road.
  if(abs(u.y)>.716&&gutter>.234){
    vec2 site=vec2(floor(u.x/23.),step(.0,u.y)+floor(runLength*8.+.05));
    float run=hash(site+vec2(42.18,61.654));
    if(run>.361){
      float offset=abs(u.y)-(1.42+1.29*hash(site+21.31));
      vec2 uv=vec2(mod(u.x,23.)-11.5,offset);
      uv.y+=.048*(pits-.5)+.077*rough+.042*uv.x*(run-.641);
      vec2 bounds=vec2(1.27+6.15*hash(site+6.16),.319+.495*run);
      vec2 ds=abs(uv)-bounds;
      float apron=max(ds.x,ds.y);
      float wall=ds.x>ds.y?a.x:a.y;
      work=(1.-smoothstep(-.027-wall*.44,.015+wall*.55,apron))*smoothstep(.281,.611,gutter);
      float bead=tarStrip(apron,.021,wall);
      slurry*=1.-.28*bead-.172*work;
    }
  }
  float rut=.84*rubber+.19*brake;
  float runOff=1.-smoothstep(.118,1.031,gutter+.23*rough);
  float dust=runOff*(.49+.83*noise(p*1.33))*(1.-.61*storm);
  float skid=smoothstep(.58,.822,pits+.18*gravel)*brake*micro;
  vec3 hot=c*vec3(1.022,1.012,.994)*slurry;
  hot*=.961+.322*rough+.157*gravel-.283*skid;
  hot+=vec3(.123,.095,.061)*dust;
  // Bright chips face the sun even when the glassy aggregate around them
  // reflects a darker part of the sky.
  float face=clamp(-dot(normal,viewRay),.0,1.);
  float sheen=.061*pow(1.-face,3.16)*(.438+rut);
  float sparkle=max(.0,rough+.41*luma-.19);
  hot+=vec3(.711,.824,1.046)*sheen*(1.-.686*work);
  hot+=vec3(.129,.116,.102)*sparkle*(.31+micro);
  return mix(c,hot,visible);
}
vec3 scratchedPaint(vec3 bed,vec3 stripe,vec2 p,vec2 a,float d,float rough,float brake){
 float key=max(.0,max(stripe.r-bed.r,stripe.g-bed.g));
 if(key<.012||d>108.)return stripe;
 float close=(1.-smoothstep(21.,108.,d))*(1.-smoothstep(.028,.29,max(a.x,a.y)));
 float torn=noise(p*14.638);
 float old=noise(p*2.477);
 float speck=smoothstep(.65,.841,.621*torn+.342*old-.409*rough+.122*brake);
 float pigment=clamp(.939+.241*rough+.167*(old-.51)-.792*speck,.108,1.);
 return mix(bed,stripe,1.-close*(1.-pigment));
}
// Fine litter lies on the paving. Larger loose leaves are drawn as
// geometry. Scatter and orientation follow the catchment, not tile order.
vec3 sweep(vec3 c,vec2 p,float verge,float age,float d,float footprint){
 if(verge>1.654||d>32.||footprint>.22)return c;
 float density=(1.-smoothstep(.111,1.813,verge))*(.74+.71*age);
 vec2 cell=p*3.683;
 vec2 id=floor(cell);
 float r=hash(id+1.477);
 if(r>.346*density)return c;
 vec2 u=fract(cell)-.5;
 float k=hash(id+4.98),v=hash(id-16.31);
 u-=.401*(vec2(v,k)-.5);
 float phi=(r*6.211+v*2.03)*3.1416;
 float co=cos(phi),si=sin(phi);
 vec2 uv=mat2(co,si,-si,co)*u;
 float lengthwise=uv.x/(.57+.56*k);
 float dx=clamp(footprint*2.25,.011,.271);
 float fly=uv.y-.022*sin(14.*uv.x);
 float rib=abs(fly);
 // The small petiole, pointed tip, fold and its contact shadow share a
 // footprint. A few are silver-grey chips instead of decaying leaves.
 float outline=length(vec2(lengthwise,fly*2.1))+.159*abs(lengthwise)+.013*sin(51.*lengthwise);
 float leaf=1.-smoothstep(.136-dx,.214+dx,outline);
 float vein=tarStrip(rib,.006,dx)*step(-.21,uv.x)*step(uv.x,.12);
 float shadow=1.-smoothstep(.18,.27+dx,outline+.024);
 vec3 dry=mix(vec3(.479,.191,.054),vec3(.824,.612,.291),v*v);
 dry=mix(dry,vec3(.497,.494,.457),step(.872,k));
 dry*=1.-.24*storm-.21*step(.0,fly);
 float amount=1.-smoothstep(14.,32.,d);
 vec3 value=mix(.692*c,dry+.053*vein,leaf);
 return mix(c,value,amount*max(leaf,shadow));
}
`
