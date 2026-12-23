// Optical film and water share the sweep angle with the actual blades.
// The cleared band follows both the upstroke and the return stroke.
import { reflectedDeck } from './radiance.js'
import { paneOptics } from '../../valley/caustic.js'
import { layout, lengths, pivots } from './sweep.js'
import { swingIn } from './hinge.js'
export const glassVertex = `
 ${swingIn}
 uniform vec4 paneFit;
 varying vec3 screenNormal;
 varying vec2 pane,pixel;
 varying float side;
 attribute vec4 tint;
 void main(){
    side=tint.a*255.;
    screenNormal=normal;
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
 ${paneOptics}
 uniform vec4 bladeWater[10];
 uniform vec4 bladeMotor;
 uniform vec4 paneFit;
 uniform mat3 pilotFrame;
 ${reflectedDeck}
 varying vec2 pane,pixel;
 varying float side;
 float wiperAge(vec2 p,float radius){
    const float turn=6.283185;
    float theta=atan(p.y,-p.x);
    float r=length(p);
    if(theta<-.021||theta>1.237||r<radius*.366||r>radius*1.013)return 1.5;
    float phase=acos(1.-2.*pow(clamp((theta-.029)/1.196,0.,1.),1./1.17));
    return min(mod(paneFit.x-phase,turn),mod(paneFit.x+phase,turn))/max(2.1,bladeMotor.x);
 }
 // A lens on the bead sees the *current* road. The dislodged water
 // climbs the carrier and reflects the light over the parked bonnet.
 float carrier(vec2 q,float radius,int rail,float aa){
    vec2 dir=bladeMotor.zw;
    float along=dot(q,dir);
    float off=dot(q,vec2(-dir.y,dir.x));
    if(along<radius*.373||along>radius*1.015||abs(off)>.033)return 0.;
    float f=clamp((along/radius-.377)*(20./.623)-.5,0.,19.);
    int i=int(f)+rail,j=min(i+1,rail+19);
    float a=bladeWater[i/4][i%4];
    float b=bladeWater[j/4][j%4];
    float flow=mix(a,b,fract(f));
    float push=off*bladeMotor.y;
    float height=.00113+.00457*flow;
    float band=push-.00147-height*.68;
    return flow*(1.-smoothstep(max(.0,height-aa),height+aa,abs(band)));
 }
 vec4 windGlass(vec4 base,vec3 I,float seal){
    vec3 x=dFdx(vPos),y=dFdy(vPos);
    vec2 dx=dFdx(pane),dy=dFdy(pane);
    vec2 ax=dFdx(pixel),ay=dFdy(pixel);
    const float unit=${(layout.meter/1024).toFixed(9)};
    vec2 st=(pane-vec2(${layout.axisX},${layout.axisY}))*unit;
    if(side>1.5){
       st=vec2((pane.x+.517)*.538,.611+(pane.y+.248)*.65);
    }else if(side>.5){
       st=vec2((pane.x+1.23)*.803,.617+(pane.y+.461)*.526);
       // Rain travels aft along both side windows.
       st.x+=.156*st.y*paneFit.w;
    }
    float footprint=max(length(dFdx(st)),length(dFdy(st)));
    if(paneLevel.x<=.0||footprint>.048)return base;
    vec3 cap=readCap(st,footprint);
    float age=2.,rail=.0;
    float aa=max(.00031,footprint/unit*.577);
    if(side<.5){
       vec2 left=pane-vec2(${pivots[0]},0.);
       vec2 right=pane-vec2(${pivots[1]},0.);
       age=min(wiperAge(left,${lengths[0]}),wiperAge(right,${lengths[1]}));
       rail=max(carrier(vec2(-left.x,left.y),${lengths[0]},0,aa),
                carrier(vec2(-right.x,right.y),${lengths[1]},20,aa));
       float dir=bladeMotor.y;
       float radius=length(pane.x<.193?left:right);
       float stria=.314+.686*noise(vec2(radius*491.,.47));
       float delay=age+.057*stria;
       float slick=(1.-smoothstep(.021,.224,delay))*smoothstep(0.,.041,age);
       float skim=paneLevel.x*(.02*slick+.029*stria*slick);
       base.a+=skim;
       base.rgb+=vec3(.37,.423,.513)*day*skim*4.7;
       // Water caught by the pressure edge leaves a thin fan of tiny
       // streaks. Capillary threads on already cleared glass thin out.
       cap*=mix(.102,1.,smoothstep(.0,.148,age));
       cap.z+=rail*.253;
       cap.y+=rail*.467*dir;
    }
    float fill=smoothstep(.006,.115,cap.z)*(1.-seal)*paneLevel.x;
    if(fill<.001)return base;
    vec3 T=normalize(x*dy.y-y*dx.y);
    vec3 B=normalize(y*dx.x-x*dy.x);
    float orientation=sign(dx.x*dy.y-dx.y*dy.x);
    T*=orientation;B*=orientation;
    vec3 normal=normalize(cross(T,B));
    normal=faceforward(normal,I,normal);
    vec3 grad=T*cap.x+B*cap.y;
    vec3 image;
    vec3 bend=throughBead(I,normal,grad,true,image);
    float total=1.-step(.02,dot(bend,bend));
    float rim=clamp(length(grad),.0,1.);
    vec3 road=base.rgb;
    if(total<.5&&paneLevel.z>.0){
       road=underPane(projectDeflection(I,bend)*.367,pixel,ax,ay);
    }
    // Above the crease the drop returns sky, below it the dark pad
    // over the instruments. Inverted contrast is strongest at the rim.
    vec3 world=normalize(I+grad*2.374);
    vec3 dashboard=pilotFrame*image;
    float sky=smoothstep(-.094,.136,world.y);
    float peak=pow(clamp(dot(world,sun),.0,1.),254.);
    float spec=pow(clamp(dot(sun,image),.0,1.),481.);
    vec3 hue=mix(vec3(.081,.112,.136),vec3(.862,.946,1.),sky)*(.118+.863*day);
    vec3 glint=mix(vec3(.04,.051,.061),vec3(.422,.495,.586),smoothstep(-.42,.51,dashboard.y))
               *(.09+.891*day);
    vec3 r=road*(.976-.45*rim);
    r=mix(r,hue,.183+.232*rim);
    r=mix(r,glint,.136+.327*total);
    r+=vec3(1.,.9,.711)*(spec*2.1+peak*.453)*day*(1.-.824*storm);
    r+=hue*(rail*.187+.117*max(.0,cap.y));
    return beadLayer(base,r,fill*(1.-smoothstep(.006,.031,footprint)));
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
    if(side<.5&&!mirroring&&!casting){
       vec4 image=returnOfDeck(local);
       float w=(1.-alpha)*image.a;
       c=(c*alpha+image.rgb*w)/(alpha+w);
       alpha+=w;
    }
    if(!fast){
       // Window mouldings and dust visible looking into the sun.
       float ledge=pixel.y+.063*local.x+.044*sin(5.76*local.x+1.4);
       float crown=1.-smoothstep(.212,.341,ledge);
       float dash=side>.5?.157*crown:0.;
       float dust=noise(pane*364.)*.44+noise(pane*61.)*.36+noise(pane*21.)*.2;
       float grit=smoothstep(.64,.844,dust);
       float sunspot=halo*(.31+.29*dust+1.56*grit);
       c+=day*dash*vec3(.326,.291,.222)+vec3(.34,.329,.319)*sunspot;
       alpha+=.049*dash+.139*sunspot;
    }
    finish(mix(c,vec3(.043,.051,.053)*(.21+.79*day),seal),clamp(alpha+seal,.0,1.));
    if(!casting&&!mirroring&&paneLevel.x>.0)gl_FragColor=windGlass(gl_FragColor,ray,seal);
 }`
