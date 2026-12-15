// The street material draws both the fibres in a sail and the brass
// fittings on the shore. All passes use the same four poses.
export const racingUniforms = `
uniform vec4 clubFleet[8];
uniform vec4 courseBuoys[9];
`
export const drawSloop = `
   mat2 sheetYaw=mat2(1.),heel=mat2(1.),pitchRig=mat2(1.);
   if(stretch.w==-13.){
      int i=int(detail.w)*2;
      vec4 boatHull=clubFleet[i],sailGear=clubFleet[i+1];
      float head=boatHull.z,roll=boatHull.w,rock=sailGear.w;
      mat2 az=mat2(cos(head),sin(head),-sin(head),cos(head));
      if(tint.w==145.||tint.w==146.||tint.w==147.){
        bool jib=tint.w==146.;
        float b=sailGear.x*(jib?.61:1.);
        // The triangular jib rotates around the angled forestay.
        float origin=jib?-.839+uv.y*.649:-.163;
        vec2 q=at.xz-vec2(.0,origin);
        if(tint.w!=147.){
           float chord=jib?.506*(1.-uv.y):(1.052-.987*uv.y+.048*sin(3.14159*uv.y));
           float f=clamp(uv.x/max(.00001,chord),.0,1.);
           float camber=.132*chord*4.*f*(1.-f);
           float flutter=sin(uv.y*26.341+uv.x*8.217+clock*9.124+float(i));
           q.x+=camber*clamp(b*4.7,-1.,1.)+(.017+.018*storm)*f*f*flutter;
        }
        sheetYaw=mat2(cos(b),-sin(b),sin(b),cos(b));
        at.xz=sheetYaw*q+vec2(.0,origin);
      }
      heel=mat2(cos(roll),-sin(roll),sin(roll),cos(roll));
      pitchRig=mat2(cos(rock),-sin(rock),sin(rock),cos(rock));
      at.yz=pitchRig*at.yz;
      at.xy=heel*at.xy;
      at.y+=sailGear.z;
      turn=az;
      at.xz+=transpose(az)*boatHull.xy;
   }else if(stretch.w==-14.){
      vec4 buoy=courseBuoys[int(detail.w)];
      if(buoy.w<-.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      float a=clock*4.351+detail.w*3.253;
      float fall=.043*cos(a*.617)+.038*sin(a);
      heel=mat2(cos(fall),-sin(fall),sin(fall),cos(fall));
      at.xy=heel*at.xy;
      at.y+=.024*sin(a)+.013*cos(.791*a);
      at.xz+=buoy.xy;
   }
`
export const rigNormals = `
     if(stretch.w==-13.){
        castNormal.xz=sheetYaw*castNormal.xz;
        castNormal.yz=pitchRig*castNormal.yz;
     }
     if(stretch.w==-13.||stretch.w==-14.)castNormal.xy=heel*castNormal.xy;
`
export const rigChoice = `
    if(stretch.w==-14.)choice.xyz=vec3(courseBuoys[int(detail.w)].zw,0.);
`
export const fleetColour = `
vec3 hullPaint(float i){
  return i<.5?vec3(.937,.091,.024):i<1.5?vec3(.024,.276,.687):
    i<2.5?vec3(.969,.531,.035):vec3(.014,.354,.237);
}
float sailNumber(int d,vec2 q){
  const int digits[10]=int[10](63,6,91,79,102,109,125,7,127,111);
  int code=digits[d];
  q*=vec2(1.,1.12);
  int horizontal=q.y>.5?1:q.y<-.5?8:64;
  int vertical=q.x>0.?(q.y>0.?2:4):(q.y>0.?32:16);
  vec2 g=abs(q);
  float e=min(abs(g.y-1.),g.y);
  float dist=5.;
  if((code&horizontal)!=0)dist=length(vec2(max(0.,g.x-.39),e));
  if((code&vertical)!=0)dist=min(dist,length(vec2(g.x-.469,max(0.,abs(g.y-.5)-.39))));
  return 1.-smoothstep(.103,.164,dist);
}
`
export const rigPaint = `
   if(m==145.||m==146.){
     float u=tex.x,v=tex.y;
     float back=max(.0,-dot(N,sun));
     bool mainSheet=m==145.;
     float w=mainSheet?1.052-.987*v+.048*sin(3.14159*v):.506*(1.-v);
     float hem=min(min(u,w-u),min(v,1.-v));
     float seam=abs(fract(v*(mainSheet?11.:8.)+.5)-.5);
     float stitching=1.-smoothstep(.004,.022,hem);
     float trim=1.-smoothstep(.037,.061,seam);
     float weave=noise(tex*vec2(76.,13.));
     float panel=step(v,.099)+step(.713,v)+step(.854,v)-step(.771,v);
     vec3 blue=vec3(.017,.081,.157),colour=hullPaint(choice.w);
     base=mix(vec3(.981,.939,.793),colour,.954*clamp(panel,.0,1.));
     if(v>.134&&v<.157)base=blue;
     if(mainSheet&&v>.328&&v<.531&&u>.088&&u<.541&&d<42.){
       int id=int(choice.w);
       vec2 t=(tex-vec2(.311,.432))*vec2(8.66,18.017);
       if(dot(castNormal,I)<0.)t.x=-t.x;
       float paint=sailNumber(id+1,t+vec2(.746,0.));
       paint+=sailNumber(id==3?1:7+id,t-vec2(.746,0.));
       base=mix(base,blue,clamp(paint,.0,1.));
     }
     float fibre=1.-smoothstep(13.,53.,d);
     base*=.912+.113*weave+fibre*(.121*fleck-.166*trim-.306*stitching);
     emission=base*(.158+.124*day+.393*back*day+.061*dark);
     spec=.101;
   }
   if(m==144.){base=hullPaint(choice.w);emission=base*.187;spec=.342;}
   if(m==147.){spec=.162;emission=base*.038;}
   if(m==148.||m==149.){
     float gate=step(.5,choice.y),target=step(.5,choice.x);
     vec3 signal=mix(vec3(.891,.132,.044),vec3(.013,.179,.296),gate);
     base=mix(signal,vec3(1.,.591,.027),target);
     float strobe=.84+.16*sin(5.861*clock);
     vec3 lamp=mix(vec3(.957,.103,.025),vec3(.923,.941,.811),gate);
     emission=m==149.?mix(lamp,vec3(1.,.871,.122)*2.62*strobe,target):base*(.146+.543*target);
     spec=.179;
   }
`
