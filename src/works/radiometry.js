import {nightDesk,returnLine} from './scatter.js'
import {electric,trouble,benchLamp} from './addresses.js'
import {bayLength as B} from './bounds.js'
const fixed=n=>Number(n).toFixed(4)
const vector=(fixture)=>'vec4('+[fixture.x,fixture.y,fixture.p,fixture.focus].map(fixed).join(',')+')'
const lamp=benchLamp[0]
const by=(kind,side)=>vector(electric.find(a=>a.kind===kind&&Math.sign(a.x)===side))
// Specular transport is view dependent. The light maps only describe
// diffuse exchange. Evaluate the nearest span of each power circuit,
// using a finite bulb even when the chrome is essentially perfect.
export const blackbody=`
${nightDesk}
${returnLine}
vec3 lampRay(vec3 vector,vec3 N,vec3 V,vec3 R,float rough,vec3 f0,float width,
 float focus,float power,vec3 tint,float moving,inout vec3 bounce){
 float d2=dot(vector,vector);
 vec3 L=vector*inversesqrt(max(.00001,d2));
 float nl=max(dot(N,L),.0);
 vec3 energy=tint*power*(1.-focus*(1.-lim(L.y)))/(d2+2.*width*width);
 bounce+=energy*(moving*nl);
 // Choose the closest point inside the luminous volume to the
 // direction of perfect reflection. Preserve flux as the lobe widens.
 float outgoing=dot(vector,R);
 vec3 delta=R*max(.0,outgoing)-vector;
 vec3 S=normalize(vector+delta*lim(width/max(.00001,length(delta))));
 float b=min(1.,width*inversesqrt(.01+d2));
 float a=rough*rough;
 float aa=clamp(a+.47*b,.016,1.);
 float strength=(a+.008)/(aa+.008);
 return energy*ggxCoat(N,V,S,sqrt(aa),f0)*(strength*strength);
}
vec3 sheen(vec3 p,vec3 N,vec3 V,vec3 R,float rough,vec3 f0,inout vec3 bounce){
 if(abs(p.z)>25.45||p.x>10.69||p.x< -17.799||p.y>10.32)return vec3(.0);
 float drive=wTex.z<-.4?1.:.0;
 vec3 ornament=vec3(.0);
 if(p.x< -10.69){
    if(p.y>3.96)return ornament;
    bool office=p.z>17.68;
    vec4 bay=office?${by('office',-1)}:${by('shop',-1)};
    float z=office?21.292:clamp(round((p.z+21.49)/6.142),.0,6.)*6.142-21.49;
    vec3 position=vec3(bay.xy,z)-p;
    float fade=1.-smoothstep(1.71,3.233,abs(position.z));
    vec3 tint=vec3(1.,.711,.392)*(1.-day*(.748-.129*storm));
    ornament=lampRay(position,N,V,R,rough,f0,.112,bay.w,bay.z*fade,tint,drive,bounce);
    if(abs(p.z-troubleLamp.z)<3.29){
       vec3 to=troubleLamp.xyz-p;
       float q=dot(to,to);
       float outside=1.-smoothstep(5.08,10.8,q);
       float edge=smoothstep(-.137,.043,to.y*inversesqrt(q+.0001));
       vec3 filament=vec3(1.,.531,.216)*(1.-day*(.42-.05*storm));
       ornament+=lampRay(to,N,V,R,rough,f0,${fixed(trouble.r)},${fixed(trouble.focus)},
         troubleLamp.w*outside*edge,filament,drive,bounce);
    }
    if((office&&p.z>21.21)||abs(p.z+5.918)<4.78){
       bool rack=!office&&p.z> -5.918;
       vec4 source=office?drawingLamp:rack?shelfLamp:toolLamp;
       vec3 axis=office?shadeAxis:rack?shelfAxis:toolAxis;
       vec3 to=source.xyz-p;
       float fade=1.-smoothstep(1.69,2.2178,abs(to.z));
       if(office)fade=1.;
       // Of all points on the strip find the one whose projected
       // distance to the reflection ray is smallest.
       if(rack){
          float zHit=R.z*dot(R.xy,to.xy)/max(.0004,dot(R.xy,R.xy));
          to.z+=clamp(zHit-to.z,-.414,.414);
       }
       float angle=dot(axis,to)*inversesqrt(.001+dot(to,to));
       float shape=rack?smoothstep(.012,.667,angle)*1.422:smoothstep(.596,.876,angle);
       ornament+=lampRay(to,N,V,R,rough,f0,.032,.0,source.w*fade*shape,tint,drive,bounce);
    }
    return ornament;
 }
 float interval=${fixed(B)};
 float center=floor(p.z/interval+.5);
 vec3 warm=vec3(1.,.532,.231)*(1.-day*(.814-.124*storm));
 // Switch a circuit only when the bulb is clear of the image lobe.
 vec4 bell=p.x< -3.696?${by('pendant',-1)}:${by('pendant',1)};
 float shade=lim(luminaire(bounce)*11.2+.03+.6*drive);
 #ifdef ECONOMY
  const int count=1;
 #else
  const int count=3;
 #endif
 for(int k=0;k<count;k++){
    float j=center+float(k-((count-1)/2));
    vec3 to=vec3(bell.xy,j*interval)-p;
    float fade=1.-smoothstep(1.076*interval,1.5*interval,abs(to.z));
    if(abs(j)>3.||fade<=.001)continue;
    ornament+=lampRay(to,N,V,R,rough,f0,.183,bell.w,bell.z*fade,warm,drive,bounce);
 }
 if(abs(p.x)>4.){
    vec4 target=p.x<.0?${by('bay',-1)}:${by('bay',1)};
    float j=floor((p.z+3.6*sign(p.x))/14.4+.5);
    float z=14.4*j-3.6*sign(p.x);
    vec3 to=vec3(target.xy,z)-p;
    float fade=1.-smoothstep(4.14,7.2,abs(to.z));
    if(abs(z)<24.&&fade>.002)ornament+=lampRay(to,N,V,R,rough,f0,.097,target.w,target.z*fade,warm,drive,bounce);
 }
 if(p.x>4.02&&abs(p.z-handLamp.z)<3.14&&p.y<4.713){
    vec3 to=handLamp.xyz-p;
    float angle=to.y*inversesqrt(.0005+dot(to,to));
    float shape=(.271+.729*smoothstep(.596,.876,angle))*(1.-smoothstep(5.67,9.624,dot(to,to)));
    vec3 flux=vec3(1.,.743,.432)*(1.-day*(.701-.115*storm));
    ornament+=lampRay(to,N,V,R,rough,f0,.055,.0,handLamp.w*shape,flux,drive,bounce);
 }
 if(p.x>5.836&&abs(p.z-repairLamp.z)<2.868&&p.y<2.14){
    vec3 to=repairLamp.xyz-p;
    float angle=dot(repairAxis,to)*inversesqrt(.0005+dot(to,to));
    float shape=smoothstep(.596,.876,angle)*(1.-smoothstep(4.1,6.64,dot(to,to)));
    vec3 flux=vec3(1.,.744,.437)*(1.-day*(.714-.134*storm));
    ornament+=lampRay(to,N,V,R,rough,f0,.046,.0,repairLamp.w*shape,flux,drive,bounce);
 }
 if(p.x>.401&&p.x<3.28&&p.y<.834){
    vec3 to=railLight(p);
    float fade=1.-smoothstep(.917,2.442,abs(to.z));
    vec3 cool=vec3(.661,.828,1.)*(1.-day*.72);
    ornament+=lampRay(to,N,V,R,rough,f0,.079,.0,firstLamp.w*fade,cool,drive,bounce);
 }
 // On moving journals the top lamp and its opposing reflector have
 // separately fitted visibility curves, including the return phase.
 if(p.x<-.24&&p.x>-7.787&&p.y<5.921&&abs(p.z)<19.44){
    float z=clamp(floor((p.z+19.2)/9.6),0.,3.)*9.6-14.4;
    float cell=1.-smoothstep(3.436,4.787,abs(p.z-z));
    for(int i=0;i<2;i++){
      float side=i==0?1.:-1.;
      vec3 to=vec3(${lamp.x},${lamp.y},z+side*1.454)-p;
      float angle=dot(to,vec3(0.,${fixed(lamp.axis[1])},${fixed(lamp.axis[2])}*side))*inversesqrt(.0001+dot(to,to));
      float beam=.031+.969*smoothstep(.562,.886,angle);
      float spot=cell*(1.-smoothstep(4.99,5.87,p.y));
      vec3 tint=i==0?vec3(1.,.749,.442):vec3(1.,.561,.268);
      vec3 flux=tint*(1.-day*(.537-.148*storm));
      float strength=i==0?${lamp.p}*occlusionTrack.y:${benchLamp[1].p}*occlusionTrack.z;
      ornament+=lampRay(to,N,V,R,rough,f0,.114,.0,strength*beam*spot,flux,drive,bounce);
    }
 }
 // The copper fittings below the instrument hood pick up a line
 // highlight. Only the nearest service lamp can reflect into this zone.
 if(p.x<-.97&&p.x>-4.238&&p.y<3.097){
   float z=round((p.z-3.566+14.4)/9.6)*9.6-14.4+3.566;
   vec3 d=vec3(-2.624,2.415,z)-p;
   if(abs(d.z)<1.533&&abs(z)<19.7){
      float u=dot(R.yz,d.yz)/max(.0007,dot(R.yz,R.yz));
      d.x+=clamp(R.x*u-d.x,-.873,.873);
      float hot=1.-smoothstep(.022,.136,p.y-2.415);
      float weight=1.-smoothstep(.572,1.533,abs(d.z));
      vec3 flux=vec3(1.,.728,.486)*hot*weight;
      ornament+=lampRay(d,N,V,R,rough,f0,.071,.733,.245,flux,drive,bounce);
      float fill=.087*lim(dot(N,normalize(d)))/(dot(d,d)+.027);
      bounce+=flux*fill*(.33+.67*day);
   }
 }
 return ornament*mix(.46,.976,shade);
}
`
