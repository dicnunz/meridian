// Optical film and water share the sweep angle with the actual blades.
// The cleared band follows both the upstroke and the return stroke.
import { swingIn } from './hinge.js'
export const glassVertex = `
 ${swingIn}
 uniform vec4 paneFit;
 varying vec2 pane,pixel;
 varying float side;
 attribute vec4 tint;
 void main(){
    side=tint.a*255.;
    vec3 p=position,n=normal;
    if(side>63.5){side-=64.;leaf(p,n);}
    pixel=uv;
    pane=side>1.5?position.xy:side>.5?vec2(position.z,position.y):vec2(position.x,uv.y*paneFit.y);
    vPos=(modelMatrix*vec4(p,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    depth=gl_Position.w+1.;
    cabinDepth();
 }`
export const windshield = `
 uniform vec4 paneFit;
 uniform mat3 pilotFrame;
 varying vec2 pane,pixel;
 varying float side;
 float wiperAge(vec2 p,float radius){
    const float turn=6.283185;
    float theta=atan(p.y,-p.x);
    float r=length(p);
    if(theta<-.021||theta>1.237||r<radius*.366||r>radius*1.013)return 1.5;
    float phase=acos(1.-2.*pow(clamp((theta-.029)/1.196,0.,1.),1./1.17));
    return min(mod(paneFit.x-phase,turn),mod(paneFit.x+phase,turn))/6.23;
 }
 vec2 bead(vec2 p,float age,float seed,float smear){
    vec2 grid=floor(p);
    float h=hash(grid+seed);
    float k=fract(clock*(.296+.616*h)+h*136.);
    vec2 centre=vec2(.21+.58*hash(grid+14.),.39+.42*hash(grid+2.)-.283*k*k);
    vec2 q=(fract(p)-centre)*vec2(1.,.88+.19*h);
    float r=.032+.077*h+.043*k;
    q.y-=smear*q.x;
    float tip=r*(1.+1.34*k*k*k*smoothstep(.33,.57,h));
    vec2 at=vec2(q.x/r,q.y/tip);
    float d=length(at);
    float activeDrop=smoothstep(.01,.15,k)*(1.-smoothstep(.74,1.,k))*step(k,min(.89,age*1.77));
    float opacity=(1.-smoothstep(.71,1.04,d))*activeDrop;
    float v=.047+.761*smoothstep(-.061,.74,-at.y+.193*at.x)+.48*smoothstep(.63,.85,d);
    return vec2(v,opacity);
 }
 void main(){
    vec3 ray=normalize(vPos);
    vec3 local=pilotFrame*ray;
    float key=clamp(dot(ray,sun),0.,1.);
    float polar=.5+.5*(side>.5?abs(local.x):dot(normalize(vec3(.0,.681,-.739)),local));
    float halo=day*pow(key,15.)*(1.-.806*storm);
    vec2 r=min(pixel,1.-pixel);
    float frame=min(r.x*1.69,r.y);
    float film=1.-smoothstep(.006,.024,frame);
    float band=smoothstep(.018,.055,frame);
    float spr=1.-smoothstep(.071,.127,length(fract(pane*184.)-.5));
    float seal=side>.5?0.:max(film,spr*(1.-band));
    float glass=.031+.11*(1.-polar)+halo*.033;
    vec3 c=vec3(.136,.186,.203)*day+.031;
    float alpha=glass+.039*side;
    // Analytically filtered heating filaments keep sub-pixel wires
    // visible as very faint lines without dashes on a moving camera.
    float spacing=pixel.y*10.;
    float width=max(.02,fwidth(spacing)*.63);
    float demist=1.-smoothstep(.014-width,.014+width,abs(fract(spacing+.5)-.5));
    if(side>1.5)seal=max(seal,.48*demist*min(1.,.03/width));
    if(!fast){
       // Faint out-of-focus dash reflection in the lower third, and
       // the thin fan of ordinary dust visible looking into the sun.
       float ledge=pixel.y+.063*local.x+.044*sin(5.76*local.x+1.4);
       float crown=1.-smoothstep(.212,.341,ledge);
       float dash=side>.5?.157*crown:.51*crown+.47*exp(-abs(ledge-.287)*61.);
       float dust=noise(pane*364.)*.44+noise(pane*61.)*.36+noise(pane*21.)*.2;
       float grit=smoothstep(.64,.844,dust);
       float sunspot=halo*(.31+.29*dust+1.56*grit);
       c+=day*dash*vec3(.326,.291,.222)+vec3(.34,.329,.319)*sunspot;
       alpha+=.049*dash+.139*sunspot;
    }
    if(paneFit.z>.04){
       float age=side>.5?1.5:min(wiperAge(pane-vec2(.173,0.),.657),wiperAge(pane-vec2(.963,0.),.718));
       float streak=(side>.5?-.813:local.x)*paneFit.w;
       vec2 k=pane+vec2(.021*streak*pane.y,0.);
       vec2 a=bead(k*35.,age,4.,streak),b=bead(k*77.,age,19.,streak*.69);
       vec2 t=b.y>a.y?b:a;
       float sheen=.94*(1.-smoothstep(.0,.287,age))*smoothstep(.0,.036,age);
       float wet=clamp(paneFit.z,0.,1.);
       vec3 water=vec3(.81,.89,.98)*(.036+day*.894);
       c=mix(c,water*(.091+1.179*t.x),smoothstep(.02,.427,t.y));
       alpha+=wet*(.676*t.y+.04*sheen+.036*noise(k*91.));
    }
    finish(mix(c,vec3(.043,.051,.053)*(.21+.79*day),seal),clamp(alpha+seal,.0,1.));
 }`
