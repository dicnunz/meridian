export const fibreShader = `
varying vec2 fibreAngles;
// A small overlapping grid of directional fibres. A cosine basis
// makes the result invariant to the sign of the comb direction.
float segment(vec2 f,vec2 at,vec2 direction){
 vec2 r=vec2(hash(at),hash(at+vec2(19.7,18.1)))-.5;
 float lane=dot(f-r*.27,direction)+.034*dot(f,vec2(-direction.y,direction.x))*r.x;
 return cos(lane*(57.+12.*r.y))+.481*cos(lane*29.32);
}
float threads(vec2 st,vec2 tangent){
 vec2 cell=st*.137;
 vec2 f=fract(cell),i=floor(cell);
 vec2 w=f*f*(3.-2.*f);
 float a=segment(f,i,tangent);
 float b=segment(f-vec2(1.,0.),i+vec2(1.,0.),tangent);
 float c=segment(f-vec2(0.,1.),i+vec2(0.,1.),tangent);
 float d=segment(f-1.,i+1.,tangent);
 return mix(mix(a,b,w.x),mix(c,d,w.x),w.y);
}
// The smaller scale follows image-space orientation, with a smooth
// cut-off before striations in motion could turn into flicker.
vec3 locksLight(vec3 col,vec3 flow,vec3 n,vec3 view,vec2 tex,vec3 key,float fill,float id,float dist,vec4 identity){
 float confidence=min(1.,length(flow.xy));
 float angle=.5*atan(flow.y,flow.x+1.e-7);
 vec2 along=vec2(cos(angle),sin(angle)),crossing=vec2(-along.y,along.x);
 vec2 st=tex*2048.;
 vec2 dx=dFdx(st),dy=dFdy(st);
 float u=dot(crossing,dx),v=dot(crossing,dy);
 float aa=length(vec2(u,v));
 float dry=.0;
 #ifndef ECONOMY
 float detail=1.-smoothstep(.097,.547,aa);
 if(detail>.017){
    dry=(.201*threads(st,crossing)+.121*threads(st*.41,crossing))*detail*confidence;
 }
 #endif
 float shadow=clamp(dot(col,vec3(.29,.54,.17)),.0,1.);
 float sheen=.0;
 vec3 base=col;
 if(id==12.){
    // Pale tips pick up the sky. Keep the body of the brow warmer.
    float fibre=texture2D(locks,tex).a;
    base*=1.067+dry;
    base+=vec3(.086,.061,.048)*fill*(.68+1.47*dry+.72*(1.-fibre));
    return mix(col,base,.88);
 }
 float edge=1.-smoothstep(.0,.23,flow.z);
 float colour=noise(st*.049+identity.xx);
 float clumps=noise(st*.151+identity.zz);
 float lock=texture2D(locks,tex).r;
 float warmth=identity.y*.061+identity.z*.029;
 base*=vec3(1.+warmth,1.-.33*warmth,1.-warmth);
 base*=.821+.24*colour+.139*clumps+dry*.911;
 float sky=max(.0,n.y*.48+.629);
 vec3 sunHalf=normalize(sun+view);
 vec3 skyHalf=normalize(key+view);
 float a=fibreAngles.x,b=fibreAngles.y;
 float width=.297+.057*storm+.067*(colour-.5);
 float high=exp(-a*a*19.)*max(.0,dot(sunHalf,n));
 float soft=exp(-b*b/(width*width))*(.36+.64*max(.0,dot(skyHalf,n)));
 float wrap=1.-max(.0,dot(view,n));
 float tip=pow(wrap,3.);
 float lift=day*(1.-.88*storm);
 float primary=.086*high*lift+.074*soft;
 sheen=(.387+.656*sky)*primary*confidence*(.31+.64*lock+.47*clumps+dry);
 sheen*=.56+.53*smoothstep(.013,.113,shadow);
 base+=fill*(vec3(1.,.891,.789)*sheen+vec3(.047,.051,.061)*tip*sky);
 return base;
}
`
