// A thin stripe has to get dimmer as its projected width drops below one
// pixel. Smoothstep alone makes a distant ten-centimetre stripe a metre
// thick. Integrate a box over the actual pixel footprint instead.
export const maintenance = `
float enamel(float distanceToLine,float halfWidth,float footprint){
  float halfPixel=.5*footprint;
  float a=clamp(halfWidth+halfPixel-distanceToLine,.0,footprint);
  float b=max(.0,halfPixel-halfWidth-distanceToLine);
  return max(.0,(a-b)/footprint);
}
// Retroreflective glass beads have worn away in two broad strips
// where the tyres run. Clip each triangle in its own metric frame.
float yieldMark(vec4 q,float width,float d){
  if(q.w<=0.||q.y<-.46||q.y>8.4||q.x<.15||q.x>3.86||d>139.)return 0.;
  float x=q.x-2.035;
  float y=q.y;
  float cell=abs(mod(x+.257,.514)-.257);
  float tooth=max(-y,cell*2.96+y-.611);
  float cut=max(tooth,abs(x)-1.804);
  float rim=max(3.59-y,abs(x)*2.45+y-6.22);
  float symbol=max(rim,-.236-rim);
  float a=clamp(max(.694*width,.751*fwidth(q.y)),.017,.566);
  float stripe=1.-smoothstep(-a*.41,a*.61,min(cut,symbol));
  return stripe*(1.-smoothstep(.232,.556,a))*(1.-.206*(1.-smoothstep(.0,.32,abs(abs(x)-.838))));
}
// Shared surface treatment for the two terrain renderers. Chainage is
// measured along a road, traffic wear across it. All of the break-up is
// in metres. Fine detail uses a 64 m local lattice so that aggregate
// smaller than the 3.9 mm far-end float spacing stays fixed underfoot.
float macadam(vec2 local,float freq){
  // Split the integral cell index from its subcell position. A new
  // camera-centred tile uses exactly the same phase in every octave.
  vec2 part=local*freq;
  vec2 i=floor(part)+(eye.xz-mod(eye.xz,64.))*freq;
  vec2 f=fract(part);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float pave(inout vec3 t,inout vec3 bank,vec2 p,vec2 road,float across,float width,float d,vec3 n,vec3 viewRay){
  if(across>7.52+width+turnout.z)return .0;
  float path=medianLine(across);
  float onArm=smoothstep(9.92,10.13,max(abs(road.x),abs(road.y)));
  bool meridian=abs(road.x)<abs(road.y);
  float chain=meridian?p.y:p.x;
  float side=meridian?road.x:road.y;
  float nearField=1.-smoothstep(49.,164.,d);
  float fines=1.-smoothstep(.029,.139,width);
  float fresh=.0;
  bool fork=abs(giveWay.w)>.5;
  if(fork)onArm=smoothstep(-.08,.09,giveWay.y);
  float cut=across-giveWay.z-turnout.z;
  float displace=.0;
  float chip=.0;
  float grain=.0;
  float lip=.0;
  float breakup=.0;
  float age=.5;
  float luminance=dot(t,vec3(.237,.682,.081));
  if(nearField>.0&&across<7.52+turnout.z){
    vec2 local=uvw+mod(eye.xz,64.);
    // Repairs change colour and roughness across a compact, saw-cut
    // outline. Leave the longitudinal cold joint through the old bed.
    vec2 lot=vec2(floor((chain+8.)*(1./31.)),floor((meridian?p.x:p.y)*.001+.5));
    float seed=hash(lot);
    float interval=mod(chain+8.,31.)-15.5;
    vec2 joint=vec2(side-sign(seed-.5)*(1.17+1.77*seed),interval+12.*(hash(lot+23.31)-.5));
    if(abs(joint.y)<6.&&seed>.372&&onArm>.999){
      joint.x+=joint.y*(seed-.712)*.149;
      vec2 rect=abs(joint)-vec2(.54+1.01*hash(lot+8.5),.787+3.454*hash(lot+7.));
      float edge=max(rect.x,rect.y)+.096*(macadam(local,8.)-.5);
      float filler=1.-smoothstep(-.04,.033+width,edge);
      float rubber=enamel(abs(edge),.029,width);
      fresh=filler*nearField;
      t*=1.-fresh*(.143+.201*hash(lot+.15))-.28*rubber*nearField;
    }
    age=noise((meridian?p.yx:p)*vec2(.059,.178));
    float seam=enamel(abs(side+(age-.5)*.151),.017,width);
    float stones=macadam(local,16.);
    grain=(stones-.49)*fines;
    float bigger=macadam(local,3.53125);
    float crush=nearField*(.26*(bigger-.5)+.064*grain+.121*(age-.5));
    cut+=crush;
    float rut=abs(abs(path-2.036)-.836+.123*(age-.5));
    float approach=fork?smoothstep(-8.,1.56,giveWay.y):1.;
    float tread=(1.-smoothstep(.065,.44,rut))*(.495+age*.59)*(.216+.784*approach);
    seam*=approach;
    // Polishing in the wheel tracks picks up the low sky at glancing
    // angles. The dry return is small. Rain fills the same depressions.
    float grazing=1.-clamp(abs(dot(viewRay,n)),.0,1.);
    float sky=pow(grazing,4.95)*(.038+.053*rainAir.y)*day;
    t*=1.-nearField*(.128*seam+.093*tread+.046*(age-.5));
    t+=vec3(.811,.907,1.044)*sky*(.364+1.47*tread)*(1.-.67*fresh)*nearField;
    float coarse=smoothstep(4.21,4.82,cut+.27*grain);
    float rust=smoothstep(4.84,5.56,cut+.426*grain);
    float loose=(coarse-rust)*nearField;
    vec3 gravel=t*vec3(1.33,1.257,1.168)+vec3(.058,.04,.024);
    gravel*=.96+.54*grain+.192*(bigger-.41);
    bank=mix(bank,gravel,loose*(.649+.183*age));
    t=mix(t,gravel,.67*coarse*nearField);
    displace=nearField*(.013*grain+.009*(bigger-.5)+.014*(age-.5));
    // Recesses remain unpainted. High-frequency flecks ride the same
    // aggregate as the underlying tar. Avoid a uniform noise overlay.
    chip=smoothstep(.612,.825,.82*stones+.42*(bigger-.35)+.21*(age-.44))*nearField*fines;
    breakup=(1.-smoothstep(.122,.256,luminance))*nearField;
    // Two-sided amber raised markers in the gap between the centre lines.
    float longitudinal=abs(mod(chain+1.178,12.)-6.);
    lip=enamel(abs(side),.052,width)*enamel(longitudinal,.051,width*max(1.,d*.382))*fines*nearField;
  }
  taper(t,path,width,luminance);
  float fa=path+displace;
  float white=enamel(abs(fa-giveWay.z-3.94),.073,width);
  float yellow=enamel(abs(fa-.136),.061,width);
  float base=1.-.65*chip-.522*breakup-.37*fresh;
  float bond=max(.025,base)*(.934-.128*age);
  float chalk=clamp(.81+.56*luminance+.179*grain,.69,1.13);
  white*=fork?1.:onArm;
  white=max(white,yieldMark(giveWay,width,d));
  yellow*=onArm;
  vec3 pigment=(vec3(.948,.913,.824)*white+vec3(1.046,.756,.222)*yellow)*chalk;
  float ink=bond;
  t=t*(1.-ink*(white+yellow))+ink*pigment;
  t=mix(t,vec3(1.136,.798,.261),lip*onArm*(1.-smoothstep(.0,.063,turnout.z)));
  return (1.-smoothstep(4.52-.5*width,4.56+.5*width,cut))*(1.-smoothstep(1.,6.,width));
}
`
