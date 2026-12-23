import { mirrorFleet } from './coachMirror.js'
// Reflect a neighbouring terrace by intersecting a ray with measured,
// oriented building volumes. Use the same list of roof setbacks as the
// skyline. No duplicate scene render, readback or last-frame dependency.
export const opposite = `
uniform highp sampler2D streetIndex;
uniform vec4 streetOrigin;
uniform float oppositeGlass, coachGlass;
vec4 addressTile(int p) {
  return texelFetch(streetIndex,ivec2(p&127,p>>7),0);
}
vec3 tradeTint(float paint) {
  return mod(floor(paint/vec3(65536.,256.,1.)),256.)/255.;
}
vec3 avoidZero(vec3 u) {
  return mix(vec3(-1.),vec3(1.),step(vec3(.0),u))*max(vec3(.000021),abs(u));
}
// Distances are measured in horizontal metres. Intersecting all three
// slabs lets a taller building appear above an intermediate flat roof.
${mirrorFleet}
float facingBlock(int id,vec3 p,vec3 ray){
  vec4 centre=addressTile(id);
  vec4 frame=addressTile(id+1);
  vec2 axis=vec2(frame.x,-frame.y);
  vec2 r=centre.xz-p.xz;
  vec3 to=vec3(dot(r,axis),.5*(centre.y+centre.w)-p.y,dot(r,frame.yx));
  vec3 size=vec3(frame.z,.5*(centre.y-centre.w),frame.w);
  vec3 velocity=vec3(dot(ray.xz,axis),ray.y,dot(ray.xz,frame.yx));
  vec3 a=1./avoidZero(velocity);
  vec3 run=a*to;
  vec3 bound=abs(a)*size;
  vec3 start=run-bound,endTime=run+bound;
  float lo=max(max(start.x,start.z),start.y);
  float hi=min(min(endTime.x,endTime.z),endTime.y);
  if(lo<.477||lo>=hi)return 1.e5;
  return lo;
}
vec3 oppositeFace(int id,vec3 p,vec3 ray,float t,float d,vec3 sky){
  vec4 centre=addressTile(id);
  vec4 frame=addressTile(id+1);
  vec4 paint=addressTile(id+2);
  vec3 hit=p+t*ray;
  vec2 at=hit.xz-centre.xz;
  vec2 stepX=vec2(frame.x,-frame.y);
  vec2 local=vec2(dot(at,stepX),dot(at,frame.yx));
  float road=centre.w;
  float h=centre.y-centre.w;
  vec3 wall=tradeTint(paint.x);
  vec2 rim=abs(local)-frame.zw;
  bool end=rim.x>rim.y;
  vec2 n=end?stepX*sign(local.x):frame.yx*sign(local.y);
  float u=end?local.y+frame.w:local.x+frame.z;
  float width=end?2.*frame.w:2.*frame.z;
  float height=hit.y-road;
  float sunward=dot(n,sun.xz);
  float struck=smoothstep(.021,.239,sunward);
  float light=.631+.398*max(.0,sunward)+.101*height/max(h,.1);
  float curb=1.-smoothstep(.0,6.07,height);
  vec3 colours=wall*(light-.193*curb);
  float foot=clamp(.000693*(d+t),.008,.468);
  if(height>h-.011){
    vec3 tile=tradeTint(paint.y);
    float lip=smoothstep(-.371-foot,-.261+foot,max(rim.x,rim.y));
    return lit(tile*mix(.85,1.06,lip));
  }
  if(paint.z>2.5)return lit(colours);
  float bay=paint.z==1.?2.827:mix(2.246,3.218,fract(.05537*paint.w));
  vec2 course=vec2(u,height)*max(vec2(1.),round(vec2(width/bay,h/3.55)))/max(vec2(width,h),vec2(.1));
  vec2 q=abs(fract(course)-.5);
  float pitch=fract(paint.w*.014783);
  vec2 edge=q-mix(vec2(.438,.419),vec2(.243,.281),pitch);
  float glass=1.-smoothstep(-.024-foot,.012+foot,max(edge.x,edge.y));
  float ledge=1.-smoothstep(.026-foot,.026+foot,abs(q.y-.449));
  vec2 parcel=floor(course)+vec2(mod(paint.w,239.),floor(paint.w/239.));
  float tilt=hash(parcel+77.3);
  float drawn=step(.64,tilt)*smoothstep(.12,.391,fract(course.y));
  vec3 windows=vec3(.082,.131,.147)+sky*(.103+.118*struck)+drawn*vec3(.127,.124,.103);
  vec3 glow=step(.599,hash(parcel))*mix(vec3(.489,.286,.136),vec3(.184,.274,.349),step(.696,tilt))*(1.-day);
  vec3 tint=mix(lit(colours)*(1.-.34*ledge),lit(windows)+glow,glass);
  return tint;
}
vec3 streetImage(vec3 ray,float d,vec3 sky,vec2 source){
#ifdef COACHWORK
  #ifdef ECONOMY
  const float cover=10.37,reach=46.;
  const int span=7;
  #else
  const float cover=17.34,reach=73.;
  const int span=10;
  #endif
#elif defined(ECONOMY)
  const float cover=47.;
  const float reach=61.;
  const int span=9;
#else
  const float cover=182.;
  const float reach=143.;
  const int span=18;
#endif
  if(oppositeGlass<.001||d>cover||abs(ray.y)>.968)return sky;
  #ifdef COACHWORK
  if(streetOrigin.w<.5&&autoCount==0)return sky;
  #else
  if(streetOrigin.w<.5)return sky;
  #endif
  vec2 radial=vec2(vPos.x,R-eye.y-vPos.y);
  float radius=length(radial);
  float angle=atan(radial.x,radial.y);
  vec3 rel=vec3(R*angle,R-eye.y-radius,vPos.z);
  vec3 p=vec3(eye.x-streetOrigin.x,eye.y,eye.z-streetOrigin.y)+rel;
  vec2 ca=radial.yx/max(.01,radius);
  vec3 projected=vec3(dot(ray.xy,ca),dot(ray.xy,vec2(-ca.y,ca.x)),ray.z);
  vec3 direction=avoidZero(projected/max(.001,length(projected.xz)));
  float size=max(.1,streetOrigin.z);
  vec2 address=p.xz/size+64.;
  ivec2 cell=ivec2(floor(address));
  ivec2 march=ivec2(sign(direction.xz));
  vec2 inc=abs(size/direction.xz);
  vec2 next=inc*abs(step(vec2(.0),direction.xz)-fract(address));
  int selected=0;
  float best=reach;
  int skip=0;
  if(streetOrigin.w>.5)for(int k=0;k<span;k++){
    if(min(cell.x,cell.y)<0||max(cell.x,cell.y)>=128)break;
    vec4 tile=texelFetch(streetIndex,cell,0);
    if(tile.x>.5){
      for(int index=0;index<18;index++){
        if(index>0&&index%3==0){
          if(tile.w<.5)break;
          tile=addressTile(int(tile.w));
        }
        int id=int(tile[index%3]);
        if(id==0)break;
        if(id==skip||id==selected)continue;
        float travel=facingBlock(id,p,direction);
        if(travel<best){best=travel;selected=id;}
        skip=id;
      }
    }
    if(min(next.x,next.y)>best)break;
    if(next.x<next.y){cell.x+=march.x;next.x+=inc.x;}
    else{cell.y+=march.y;next.y+=inc.y;}
  }
  vec3 neighbour=sky;
  if(selected!=0)neighbour=oppositeFace(selected,p,direction,best,d,sky);
#if !defined(ECONOMY) || defined(COACHWORK)
  if(autoCount>0 && d<39. && coachGlass>.5){
    #ifdef COACHWORK
      const float limit=22.67,fade=13.6;
    #else
      const float limit=57.,fade=37.;
    #endif
    float pass=min(best,limit);
    vec3 vehicles=coachMirror(rel,direction,pass,neighbour,sky,source);
    if(pass<min(best,limit)){
      float activeView=(1.-smoothstep(fade,limit,pass))*(1.-smoothstep(23.,39.,d));
      neighbour=mix(neighbour,vehicles,activeView);
      best=pass;
    }
  }
#endif
  float adjacent=1.-smoothstep(reach*.753,reach,best);
  float weight=adjacent*(1.-smoothstep(cover*.593,cover,d));
  return mix(sky,neighbour,.904*weight*oppositeGlass);
}
#ifndef COACHWORK
vec3 oppositeSide(vec3 ray,float d,vec3 sky){return streetImage(ray,d,sky,vec2(0.));}
#endif
`
