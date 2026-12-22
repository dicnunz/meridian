// Follow the object being inspected with no CPU reads, picks or UI.
// Use the distribution across a small patch. The player can look through
// a single railing, but filling the patch with a gear brings it into focus.
// Inverse metres make the transition the motion of a physical lens.
export const pupilEncoding=`
vec2 encodePupil(float m){
 float hi=floor(clamp(m,.0,4.)*16383.75+.5);
 return vec2(floor(hi/256.),mod(hi,256.))/255.;
}
float readPupil(vec2 q){
 return dot(floor(q*255.+.5),vec2(256.,1.))*(4./65535.);
}
`
export const measurePupil=pupilEncoding+`
vec4 rackFocus(){
 const int count=31;
 vec2 samples[count];
 vec2 turn=vec2(.374653,.927165);
 vec2 aspect=vec2(texel.x/max(.00001,texel.y),1.);
 vec4 saved=texture2D(previousMeter,vec2(.75,.5));
 float old=readPupil(saved.xy);
 float aim=readPupil(saved.zw);
 float total=.0;
 for(int i=0;i<count;i++){
   float y=float(i)/float(count-1);
   vec2 tapCentre=.5+motionPhase+.148*aspect*turn*pow(y,.738);
   float d=decodeZ(textureLod(depthMap,tapCentre,.0).r);
   float lens=1./clamp(d,.267,98.);
   float confidence=1.+.872*(1.-y);
   // Gentle hysteresis at the edge of a familiar surface. A sharp
   // cut in position or clock rejects the old object entirely.
   float delta=abs(lens-aim);
   float keep=1.-smoothstep(.063+.099*aim,.157+.233*aim,delta);
   confidence*=1.+.628*keep*(1.-response);
   total+=confidence;
   samples[i]=vec2(lens,confidence);
   turn=mat2(-.737369,.67549,-.67549,-.737369)*turn;
 }
 // A weighted median is resistant to thin bars, wires and empty sky.
 // Each step bisects a bounded interval, with no sorting network.
 float lo=.0,hi=4.;
 for(int k=0;k<9;k++){
    float halfWay=.5*(lo+hi);
    float sum=.0;
    for(int i=0;i<count;i++){
      sum+=samples[i].y*step(samples[i].x,halfWay);
    }
    if(sum>=total*.5)hi=halfWay;else lo=halfWay;
 }
 float mode=.5*(lo+hi);
 float reach=.055+.266*mode;
 vec2 narrow=vec2(.0);
 for(int i=0;i<count;i++){
   float fall=1.-smoothstep(.334,1.,abs(samples[i].x-mode)/reach);
   narrow+=vec2(samples[i].x,1.)*samples[i].y*fall;
 }
 float lock=narrow.x/max(.001,narrow.y);
 // Exact integration of a critically damped pair over this frame,
 // independent of how often the camera was sampled.
 float t=-log(max(.000001,1.-response))*8.49;
 float w=exp(-t);
 float target=lock+(aim-lock)*w;
 float distance=lock+((old-lock)+(aim-lock)*t)*w;
 return vec4(encodePupil(distance),encodePupil(target));
}
`

// Gather photons at their original exposure, then feed the result
// to the rest of the lens. Keep adjacent in-focus edges sharp even
// when the far image is several stops brighter. The central band
// protects text, instruments and the texture of the subject.
export const breathing=pupilEncoding+`
uniform float accommodation,pupilRadius;
float circleOfConfusion(float d,float power,float iris){
 float m=1./clamp(d,.267,98.);
 float diff=m-power;
 float dead=.048+.091*power;
 return sign(diff)*min(max(.0,abs(diff)-dead)*iris,.0081/texel.y);
}
vec3 nearImage(vec3 source,vec2 uv,float d){
 if(eyeAdapt<.004||accommodation<.004||pupilRadius<.01)return source;
 float power=readPupil(texture2D(meter,vec2(.75,.5)).xy);
 // Full-frame diagonal matched to a 16:9 crop. Stop the lens down
 // on narrow views and in daylight. Keep an angular upper bound.
 float focal=clamp(.010125/tanHalf.y,.0148,.038);
 float pupil=2.067+.54*day;
 float iris=accommodation*pupilRadius*focal*focal/(.0405*pupil*(1.-power*focal)*texel.y);
 float radius=circleOfConfusion(d,power,iris);
 float width=abs(radius);
 if(width<.768)return source;
 float seed=fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)));
 float angle=fract(seed*52.982)*2.393;
 vec2 tap=vec2(cos(angle),sin(angle));
 // More taps when coverage is large. An edge-on strand retains
 // its own soft colour instead of picking up a sharp bright fringe.
 int count=reduced?(width<2.9?6:10):(width<3.1?10:18);
 float centre=.736;
 vec3 result=centre*source*source;
 float sum=centre;
 for(int i=0;i<18;i++){
   if(i>=count)break;
   float ring=(float(i)+.431)/float(count);
   float extent=width*sqrt(ring);
   vec2 at=uv+texel*extent*tap;
   float z=decodeZ(textureLod(depthMap,at,.0).r);
   float cover=circleOfConfusion(z,power,iris);
   bool inFront=z<d;
   float span=inFront?abs(cover):max(radius,abs(cover));
   float w=smoothstep(extent-1.497,extent+.622,span);
   vec3 lamp=textureLod(colour,at,.0).rgb;
   result+=lamp*lamp*w;
   sum+=w;
   tap=mat2(-.737369,.67549,-.67549,-.737369)*tap;
 }
 vec3 blurred=sqrt(max(vec3(.0),result/sum));
 return mix(source,blurred,smoothstep(.768,1.46,width));
}
`
