// Flush mortar joints, utility castings and kerb stones stay in road
// coordinates. The centre band, inlets and broken lip survive the
// handoff between the two moving terrain programs.
export const streetFinish = `
float gutterCorner(float a,float b,float reach,float t){
  float fillet=clamp(1.-abs(a-b)/reach,0.,1.);
  return min(a,b)-.25*reach*fillet*fillet*smoothstep(.37,2.512,t);
}
vec3 branchIron(vec3 c,vec2 q,float fine,float eps,float chip){
  // The lid is a 66 cm iron disk between the kerb and tyre path.
  vec2 s=vec2(mod(q.x+.73,64.)-32.,q.y+1.741);
  if(max(abs(s.x),abs(s.y))<.879){
    float r=length(s);
    float plate=1.-smoothstep(.347-eps*.4,.358+eps*.4,r);
    float edge=enamel(abs(r-.289),.008,eps);
    float tread=sin(s.x*147.+s.y*84.)*cos(s.x*72.-s.y*183.);
    float ridges=tread*(1.-smoothstep(.003,.037,eps));
    float ring=enamel(abs(r-.321),.016,eps);
    float lock=1.-smoothstep(.013,.028,length(vec2(abs(s.x)-.214,s.y)));
    vec3 iron=vec3(.228,.214,.191)*(.82+.33*chip+.381*ridges+.42*ring-.69*lock-.63*edge);
    c*=1.-.277*fine*(1.-smoothstep(.344,.468,r));
    c=mix(c,iron,plate*fine);
  }
  return c;
}
vec3 gutterWalk(vec2 q,vec2 p,float d,float fine,float edge,float grain,float old){
  // Grit and spalling collect in the cross cuts. Filter in the
  // long and short directions independently to preserve grazing seams.
  float patina=noise(p*.447);
  vec2 tileSize=vec2(1.6,1.515);
  vec2 bin=floor(q/tileSize);
  float tile=hash(bin);
  vec2 joint=abs(mod(q+.5*tileSize,tileSize)-.5*tileSize);
  vec2 screen=clamp(fwidth(q),vec2(.011),vec2(.247));
  float film=noise(p*1.32);
  float pore=0.;
  float scale=1.-smoothstep(.045,.21,edge);
  if(fine>0.&&q.y>-.424){
     float stone=groundTex(gravel_road,p,1.697).r;
     pore=.896*(stone-.43)+.066*(macadam(uvw+mod(eye.xz,64.),26.125)-.51);
     joint+=vec2(.025*pore);
  }
  float deep=max(enamel(abs(joint.x),.0074,screen.x),enamel(abs(joint.y),.0078,screen.y));
  float lip=max(enamel(abs(joint.x),.024,screen.x),enamel(abs(joint.y),.021,screen.y));
  vec3 concrete=mix(vec3(.469,.453,.416),vec3(.662,.625,.548),.339*patina+.326*tile+.226*old+.146*film);
  float seam=exp(-11.21*min(joint.x,joint.y));
  concrete*=.974+.413*grain+.098*(film-.39)+pore*.516*fine;
  concrete*=1.+(.093*lip-.613*deep)*scale-.193*seam*(.69+.55*patina+.27*tile)*fine;
  float narrow=1.-smoothstep(.13,.224+edge*.47,q.y);
  float kerf=enamel(abs(mod(q.x+.4,.8)-.4),.01,screen.x);
  float chip=smoothstep(.418,.703,film-.648*pore);
  vec3 stone=vec3(.64,.616,.567)*(.972+.674*pore*fine+.49*grain+.159*patina-.551*kerf*scale);
  concrete=mix(concrete,stone,narrow);
  float wash=abs(q.y-.195);
  float fade=min(1.,fine+.27);
  concrete*=1.-.46*fade*exp(-21.*wash)-.362*fade*exp(-11.*abs(q.y-3.02));
  float t=abs(q.y-2.837);
  // Soft enough to survive the join from street to street.
  float dust=exp(-3.74*t)+.568*exp(-3.41*wash);
  concrete*=1.-fade*(.31+.391*chip)*dust;
  #ifndef ECONOMY
  if(d<38.&&q.y>1.94)concrete=curledLeaves(concrete,p,d,patina*.759+.14,q.y-3.138);
  #endif
  return concrete;
}

float branchPaint(vec4 q,float through,float width,float nearField){
 if(abs(q.w)>24.||q.x>3.079||nearField<.004)return 0.;
 float across=q.y*sign(-q.w);
 float t=abs(q.w)-through;
 if(t<.387)return 0.;
 float approach=across-1.544;
 // Two short bars across the through path bracket the apron. The
 // triangle is drawn on the yielding driver's approach only.
 float crossing=1.-smoothstep(.197-width*.4,.248+width*.31,abs(mod(across+.017,.731)-.3655));
 crossing*=1.-smoothstep(.77-width*.4,.795+width*.4,abs(t-1.872));
 crossing*=through>4.?1.:0.;
 float first=through>4.?3.46:1.215;
 float line=t-first;
 float tooth=abs(mod(approach+.235,.47)-.235);
 float give=max(-line,line+2.34*tooth-.492);
 float lip=max(give,abs(approach)-1.352);
 float face=max(2.313-line,abs(approach)*1.84+line-4.129);
 face=max(face,-.218-face);
 float stencil=min(lip,face);
 float paint=1.-smoothstep(-.52*width,.52*width,stencil);
 return max(.9*paint,crossing*.841)*nearField*(1.-smoothstep(.166,.452,width));
}

vec3 branchChannel(vec3 c,vec2 p,vec2 q,float d,float fine,float width){
   float s=q.y+.205;
   float lip=exp(-13.*abs(s));
   float grime=exp(-3.77*abs(q.y+.24));
   c*=1.-.351*lip-.139*grime;
   if(d<66.){
     float chalk=groundTex(gravel_road,p,1.583).r;
     c*=1.+fine*.478*(chalk-.42);
     #ifndef ECONOMY
     // Half-metre slots face the flow. A raised hinge interrupts
     // the slots and traps leaves in the stream along the kerb.
     vec2 grate=vec2(mod(q.x+1.73,32.)-16.,s+.157);
     vec2 slots=abs(grate)-vec2(.383,.175);
     float rail=max(slots.x,slots.y);
     if(rail<.193){
       float inlet=1.-smoothstep(-.073,.098,rail);
       float face=1.-smoothstep(-.005,.021,rail);
       float rib=enamel(abs(rail+.021),.016,width);
       float spine=enamel(abs(grate.y-.043),.022,width);
       float cross=enamel(abs(mod(grate.x+.035,.07)-.035),.014,width);
       vec3 iron=vec3(.223,.202,.181)*(.231+.964*max(cross,max(rib,spine))+.379*chalk);
       c*=1.-.51*inlet*fine;
       c=mix(c,iron,face*fine);
     }
     c=curledLeaves(c,p,d,noise(p*.56)*.674+.216,s);
     #endif
   }
   return c;
}

vec3 branchStreet(vec3 original,vec3 tar,vec2 p,float arterial,float d,float grain,vec3 normal,vec3 view){
  float radius=laneHit.x;
  if(radius>=11.51||laneTag<0||arterial<3.071)return original;
  float across=laneHit.y;
  float along=laneHit.z;
  float cap=abs(laneHit.w);
  float nearEnd=min(cap,abs(laneOther.w));
  float face=radius-3.175;
  float local=laneOther.x-3.175;
  float parent=arterial-4.55;
  float path=gutterCorner(face,local,5.337,nearEnd);
  float edge=gutterCorner(path,parent,6.019,cap);
  float footprint=length(fwidth(uvw));
  float width=clamp(footprint*.545,.012,2.66);
  float wear=1.-smoothstep(850.,1680.,d);
  float close=1.-smoothstep(41.,152.,d);
  float fine=(1.-smoothstep(16.,53.,d))*(1.-smoothstep(.07,.193,width));
  float seed=hash(vec2(float(laneTag&16383),721.24));
  // An arterial supplies its own roadbed. At a tee between two
  // neighbourhood streets this function supplies BOTH surfaces.
  // Never fade back to the field below when the nearer arm ends.
  float entering=(laneTag&32768)==0?smoothstep(.404,3.162,cap):1.;
  float useLocal=smoothstep(3.146,4.096,arterial)*(1.-smoothstep(8.71,11.47,radius))*entering;
  float bend=1.-smoothstep(3.82,10.768,min(parent,local));
  float age=noise(p*.109);
  float nearKerb=edge-.104;
  vec3 c=original;
  // Soft verge begins behind the last poured slab. Preserve the
  // meeting with the main street's sidewalk at the return corners.
  float verge=smoothstep(2.38,4.119,edge)*(1.-smoothstep(6.42,8.265,edge));
  vec3 lawn=mix(vec3(.189,.265,.092),vec3(.326,.367,.196),age);
  lawn*=.957+.73*grain+.172*seed;
  c=mix(c,lawn,verge*wear*.434);
  float boundary=1.-smoothstep(2.906-.64*width,3.037+.61*width,nearKerb);
  if(edge>3.556+width)return mix(original,c,useLocal);
  float fade=(1.-smoothstep(.218,.617,width))*close;
  vec2 q=vec2(along,nearKerb);
  vec3 slab=gutterWalk(q,p,d,fine,width,grain,seed);
  slab*=1.-.22*rainAir.y;
  float handoff=smoothstep(0.,2.287,laneOther.x-radius);
  vec3 t=tar*(.899+.131*mix(.52,seed,handoff));
  if(close>.0&&edge<.253){
    vec2 world=uvw+mod(eye.xz,64.);
    float grit=macadam(world,11.5);
    float ruts=abs(abs(abs(across)-1.571)-.811+.129*(age-.51));
    float roll=(1.-smoothstep(.055,.397,ruts))*(1.-bend);
    float seal=enamel(abs(across+.213*(age-.45)),.019,width)*fade;
    float reflectivity=pow(1.-abs(clamp(dot(view,normal),-1.,1.)),5.7);
    t*=1.-.179*seal*handoff-.092*roll*close+.11*(age-.5)*close+.14*(grit-.5)*fine;
    t+=vec3(.822,.902,1.02)*reflectivity*(.11*rainAir.y+.054)*day*close*(.41+roll);
    #ifndef ECONOMY
    // Small patches against the kerb where driveways were re-laid.
    vec2 cell=vec2(floor(along*.0625),seed);
    float district=hash(cell+1.282);
    float u=hash(cell+7.321);
    float v=hash(cell+3.577);
    float around=mod(along,16.)-5.917-4.359*v;
    float patchSide=2.916-.394*u;
    vec2 repair=vec2(abs(across-patchSide*sign(u-.455)+around*(u-.541)*.245)-.457-.642*v,
       abs(around)-.594-2.49*hash(cell+4.63));
    float cut=max(repair.x,repair.y)+.123*(grit-.488);
    float area=1.-smoothstep(-width,.046+width,cut);
    float joint=enamel(abs(cut),.034,width);
    t*=1.-(.267*joint+(.378*u-.13)*area)*fade*(1.-bend)*smoothstep(.413,.485,district);
    t=branchIron(t,vec2(along,across),fine,width,grit);
    #endif
    float crossing=branchPaint(laneHit,(laneTag&32768)!=0?3.175:4.55,width,close);
    float paintBond=1.-smoothstep(.642,.844,grit*.723+.28*age)*fine;
    t=mix(t,vec3(.876,.848,.754)*(.96+.211*grain),crossing*paintBond*(.632+.237*age));
    t*=1.-.116*rainAir.y;
  }
  if(nearKerb<.182&&nearKerb>-.91)t=branchChannel(t,p,q,d,fine,width);
  float cut=1.-smoothstep(.052-.571*width,.074+.56*width,edge);
  vec3 deck=mix(slab,t,cut);
  float stria=enamel(abs(edge-.086),.039,width);
  deck*=1.-.331*stria*close;
  return mix(original,mix(c,deck,boundary),useLocal);
}
`
