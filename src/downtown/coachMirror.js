// A low order shell per vehicle. The horizon and window fronts are
// normally behind the eye. Work from the common vehicle and light
// sample instead of re-projecting the front buffer.
export const mirrorFleet = `
uniform vec4 roadReflect[12];  // paint, model * 2 + half width, signed half length and height
#if !defined(ECONOMY) || defined(COACHWORK)
#ifndef WHEEL_TRANSFER
uniform sampler2D registry;
#endif
vec2 motorBound(vec3 q,vec3 inv,vec3 r){
 vec3 mid=-q*inv;
 vec3 radius=abs(inv)*r;
 vec3 a=mid-radius,b=mid+radius;
 return vec2(max(max(a.x,a.y),a.z),min(min(b.x,b.y),b.z));
}
// Keep the part of the ray inside a plane (start+dt*t<=0).
void cutCoach(inout vec2 time,float start,float dt){
 float gap=-start/((dt<0.?-1.:1.)*max(.000006,abs(dt)));
 if(dt<0.)time.x=max(gap,time.x);
 else time.y=min(gap,time.y);
}
float firstVisible(vec2 limits){
 return limits.x<limits.y && limits.x>.087 ? limits.x : 1.e5;
}
vec3 coachMirror(vec3 p,vec3 ray,inout float reach,vec3 other,vec3 sky,vec2 source){
  vec3 hit=vec3(0.);
  float material=0.;
  int n=-1;
  for(int i=0;i<12;i++){
    if(i>=autoCount)break;
    vec4 body=roadReflect[i];
    body.y=mod(body.y,2.);
    vec4 pose=autoPose[i];
    #ifdef COACHWORK
    // A wing must not reflect its own simplified motor a second time.
    vec2 own=pose.xy-source;
    if(dot(own,own)<1.72)continue;
    #endif
    vec2 q=p.xz-pose.xy;
    float at=-dot(ray.xz,q);
    float limit=abs(body.z)+.44;
    if(body.y<.25||at< -limit||at>reach+limit)continue;
    vec2 touch=q+ray.xz*at;
    if(dot(touch,touch)>limit*limit)continue;
    vec4 tyres=roadScale[i];
    float relative=p.y-tyres.z;
    float alt=relative+ray.y*at;
    if(abs(alt-.5*abs(body.w))>limit*abs(ray.y)+abs(body.w)+.89)continue;
    vec2 normal=vec2(pose.w,-pose.z);
    float u=dot(q,pose.zw);
    float du=dot(ray.xz,pose.zw);
    vec3 r=abs(body.yzw).xzy;
    vec3 pos=vec3(dot(q,normal),relative-u*tyres.w,u)/r;
    vec3 velocity=vec3(dot(ray.xz,normal),ray.y-du*tyres.w,du)/r;
    vec3 inv=1./avoidZero(velocity);
    vec2 lower=motorBound(pos-vec3(0.,.328,0.),inv,vec3(.981,.294,.995));
    vec2 upper=motorBound(pos-vec3(0.,.79,0.),inv,vec3(.898,.211,r.y>2.1?.971:.919));
    if(lower.x>lower.y&&upper.x>upper.y)continue;
    // Clipped bumpers and a swept roof. The standing-height crew
    // cabs stop at the truck bed. Vans have a tall rear door.
    bool bus=r.y>2.1;
    bool bed=abs(r.y-1.825)<.002;
    float fore=bus?.041:1.147;
    float rear=bus?.058:r.y>1.619?.259:.988;
    cutCoach(upper,pos.z-.574+fore*(pos.y-.595)-(bus?.459:.0),velocity.z+fore*velocity.y);
    cutCoach(upper,-pos.z-(bed?.201:.888)+rear*(pos.y-.595),-velocity.z+rear*velocity.y);
    if(!bus){
      cutCoach(lower,pos.y+.238*pos.z-.76,velocity.y+.238*velocity.z);
      cutCoach(lower,pos.y-.201*pos.z-.756,velocity.y-.201*velocity.z);
      cutCoach(upper,pos.x+.312*(pos.y-.6)-.91,velocity.x+.312*velocity.y);
      cutCoach(upper,-pos.x+.312*(pos.y-.6)-.91,-velocity.x+.312*velocity.y);
      cutCoach(lower,pos.x+2.17*pos.z-2.911,velocity.x+2.17*velocity.z);
      cutCoach(lower,pos.x-2.17*pos.z-2.971,velocity.x-2.17*velocity.z);
      cutCoach(lower,-pos.x+2.17*pos.z-2.911,-velocity.x+2.17*velocity.z);
      cutCoach(lower,-pos.x-2.17*pos.z-2.971,-velocity.x-2.17*velocity.z);
    }
    float deck=firstVisible(lower);
    float bonnet=firstVisible(upper);
    float distance=min(deck,bonnet);
    if(distance>=reach)continue;
    vec3 place=pos+velocity*distance;
    if(place.y<.129){
      float hub=bus?.476:.353;
      float track=length(vec2(abs(place.z)*r.z-1.44*tyres.y,place.y*r.y-hub));
      if(track>hub||abs(place.x)<.664)continue;
    }
    n=i;
    reach=distance;
    material=deck<bonnet?1.:2.;
    hit=place;
  }
  if(n<0)return other;
  vec4 body=roadReflect[n];
  vec3 paint=tradeTint(body.x);
  float side=abs(hit.x);
  float end=abs(hit.z);
  float y=hit.y;
  float variant=floor(body.y*.5),width=mod(body.y,2.);
  bool commercial=variant>7.5;
  float lengthwise=abs(body.z);
  float height=abs(body.w);
  vec3 shade=lit(paint*(.383+.749*y));
  if(material>1.5){
    bool post=side>.623&&(abs(hit.z+.139)<.028||abs(hit.z+.511)<.011);
    if(commercial && side>.65){
      if(variant<8.5)post=abs(fract(hit.z*4.37)-.5)<.059;
      else post=hit.z<.694||y>.873;
    }
    if(commercial && variant>8.5 && (hit.z<.604||y>.829)){
       vec3 cargo=mix(vec3(.747,.779,.791),paint,.238);
       float seam=1.-.296*step(.464,abs(fract(19.789*hit.z)-.5));
       return lit(cargo*seam*(.537+.31*y));
    }
    if(!post&&y<.938){
      float glass=smoothstep(.592,.97,y);
      shade=mix(vec3(.027,.043,.056),sky,.046+.316*glass);
      shade+=.044*sky*cos(5.7*hit.z+3.48*hit.x);
      if(y<.642)shade+=sky*.316;
    }
    if(y>.938)shade+=sky*.197;
    if(side>.763)shade*=.764;
  }else{
    float shoulder=smoothstep(.465,.632,y);
    shade+=sky*(.034+.138*shoulder+.073*exp(-28.*abs(y-.568)));
    if(y<.193)shade*=.268;
    float x=end*lengthwise-1.44*roadScale[n].y;
    float hub=commercial?.484:.353;
    vec2 axle=vec2(x,y*height-hub);
    float tyre=length(axle);
    if(side>.833&&end<.841){
      shade*=.866+.064*sin(y*27.171)-.341*exp(-104.*abs(hit.z+.091));
      if(y>.474&&y<.511&&min(abs(hit.z+.514),abs(hit.z-.035))<.054)shade+=.18;
    }
    if(tyre<hub+.061&&side>.711){
       float r=tyre/hub;
       float spoke=sin(atan(axle.x,axle.y)*8.+.3*r);
       float wheel=.061+.423*smoothstep(.209,.543,spoke)+.427*smoothstep(.579,.663,r);
       shade=lit(vec3(.037+wheel*(1.-smoothstep(.608,.692,r))+.415*(1.-smoothstep(.083,.211,r))));
    }
    bool rear=hit.z<.0;
    float power=float(body.z>.0)*(1.-day);
    if(!commercial&&end>.855&&y<.554){
       vec2 panel=vec2(192.*variant+96.+81.*hit.x*width,(rear?128.:0.)+4.+97.*y*height);
       vec3 ink=textureLod(registry,panel/vec2(2048.,1024.),clamp(log2(max(1.,.104*reach)),.0,3.)).rgb;
       vec3 enamel=paint*ink.x+vec3(ink.y)+ink.z*(rear?vec3(.391,.009,.004):vec3(.137,.163,.247));
       vec3 diode=rear?vec3(1.643,.044,.018):vec3(1.364,1.462,1.528);
       float run=rear?.519*power+(body.w<.0?.898:.0):power;
       float alpha=smoothstep(.863,.921,end)*(1.-smoothstep(.481,.562,y));
       shade=mix(shade,lit(enamel)*.837+sky*ink.r*.134+diode*ink.z*run,alpha);
    }else if(commercial && side>.586 && y>.192 && y<.268 && end>.932){
       shade=(rear?vec3(.956,.046,.016):vec3(1.3,1.279,1.16))*(.297+power);
    }
  }
  return shade;
}
#endif
`
