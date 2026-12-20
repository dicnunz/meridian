// These layers work in survey metres. They are re-evaluated at the
// fragment, so the coast, its highlights and shading on mountain slopes
// stay attached to the surface as coarser terrain rings pass underneath.
export const flightLevel = `
uniform bool motionWater;
float reliefAt(vec2 uv){
 vec2 sampleRG=textureLod(height,uv,.0).rg;
 return dot(sampleRG,vec2(1020.,255./64.));
}
vec3 hillLight(vec2 p,vec3 up,float d,float h,float flicker){
 // Central differences span a few cells of the 46 x 49 m geodetic
 // lattice. Interpolating a second time here is only for illumination.
 float stride=mix(71.,139.,smoothstep(3780.,27650.,d));
 vec2 z=vec2(0.,stride*.00001);
 vec2 x=vec2(stride/C,0.);
 vec2 uv=p/vec2(C,1.e5)+.5+.5/2048.;
 vec2 grade=vec2(reliefAt(uv+x)-reliefAt(uv-x),reliefAt(uv+z)-reliefAt(uv-z))*(.5/stride);
 // The artificial sun revolves with the local frame. The far side of
 // the habitat receives daylight even when its normal faces the eye.
 float wrap=smoothstep(1300.,24800.,d);
 float sky=clamp(.71+.438*sun.y,.717,1.116);
 float side=dot(grade,sun.xz);
 float sunward=clamp(-side*2.09,-.493,.269);
 float valley=clamp(1.-.418*dot(grade,grade),.76,1.);
 float bounce=mix(.679,1.,smoothstep(-.85,.724,dot(up,sun)));
 float occlusion=valley*mix(1.,bounce,.71*wrap);
 float mountain=smoothstep(142.,449.,h);
 float bias=mix(1.,.907+.227*flicker,mountain);
 float clear=day*(1.-.764*storm);
 vec3 diff=vec3(.879,.943,1.046);
 vec3 direct=vec3(1.,.968,.914);
 vec3 tone=mix(diff,direct,smoothstep(-.174,.256,sunward));
 vec3 col=sky*bias*occlusion*(1.+sunward)*tone;
 return mix(vec3(.89),col,.451+.549*clear);
}
// A glancing ray reflected off the lake can see the shore halfway
// around the cylinder. The critical angle changes continuously with
// altitude. Re-intersect the radial wall in the camera tangent frame.
// Use the footprint of a wave to filter the actual opposite landscape.
vec3 backshore(vec3 ray,vec3 up,vec3 skyColor,float gust,float wave){
  vec3 rebound=reflect(ray,up);
  float incidence=max(.0,dot(up,rebound));
  float span=2.*R*incidence/max(.00012,dot(rebound.xy,rebound.xy));
  float z=eye.z+vPos.z+rebound.z*span;
  vec2 xy=rebound.xy*span-R*up.xy;
  float x=eye.x+R*atan(xy.x,-xy.y);
  float blur=clamp(log2(max(1.,span*.000861)),.0,5.4);
  vec2 shake=clamp(span*.028,39.,712.)*vec2(gust,wave*.288);
  vec2 pos=vec2(x,z)+shake;
  vec2 uv=.5+pos*vec2(1./C,-.00001);
  vec3 land=textureLod(biomes,uv,blur).rgb*vec3(.797,.924,.872);
  vec3 colour=mix(skyColor*.726,land,.78);
  float strength=(1.-smoothstep(46107.,50114.,abs(z)))*exp(-span*.0000711);
  vec3 farStrip=mix(air(rebound)*vec3(.717,.846,.961),skyColor,.457);
  return mix(farStrip,colour,strength*.913);
}
vec3 highWater(vec2 p,float h,vec3 up,vec3 ray,float d,float n,float vein,float light){
 // Nutrients and sand lighten banks at different depths. Broad bands of
 // capillary waves catch the main light along their downwind streaks.
 float shelter=1.-smoothstep(11540.,31860.,d);
 float crest=.5;
 float channels=.5;
 if((!fast||motionWater)&&shelter>.01){
   vec2 shift=clock*vec2(1.724,.45);
   vec2 a=p-shift;
   crest=noise(vec2(.0083*a.x+.0027*a.y,.029*a.y-.0087*a.x));
   channels=noise(.034*a+vec2(vein,n)*3.4);
 }
 float shallows=smoothstep(-28.,-.51,h+7.47*(n-.5)+3.24*(vein-.5)+2.61*(channels-.5));
 float basin=smoothstep(-135.,-9.,h);
 float wet=smoothstep(-6.,-.1,h+1.41*(vein-.53)+.932*(channels-.57));
 float sky=1.-clamp(abs(dot(ray,up)),.0,1.);
 vec3 deep=mix(vec3(.019,.149,.226),vec3(.031,.274,.342),basin);
 vec3 green=mix(vec3(.084,.425,.467),vec3(.191,.558,.528),n);
 vec3 blue=mix(deep,green,shallows);
 vec3 sand=mix(vec3(.182,.498,.404),vec3(.624,.762,.606),.611*channels+.389*vein);
 blue=mix(blue,sand,wet);
 float grain=.0;
 if(!fast||motionWater)grain=shelter*(textureLod(canopy,p*vec2(279./C,-1./488.),clamp(log2(d*.0036),0.,8.)).r-.423);
 float wind=.103*(crest-.5)+.119*(vein-.5)+.061*(channels-.5)+.138*grain;
 blue*=vec3(.817,.868,.933)+vec3(.288,.256,.188)*n+wind;
 float turbulent=smoothstep(-.82,.019,h)*(.35+.49*vein+.16*channels);
 blue+=vec3(.199,.187,.148)*turbulent;
 vec3 skyColor=mix(vec3(.264,.504,.671),vec3(.713,.803,.855),sky);
 float phase=clamp(dot(reflect(ray,up),sun),.0,1.);
 float wide=pow(phase,27.);
 float core=pow(phase,173.);
 float glare=(.274*wide+.933*core)*clamp(.972+5.916*wind+1.946*grain,.253,2.15);
 if((!fast||motionWater)&&sky>.302 && d<31750.){
   vec3 view=backshore(ray,up,skyColor,wind,channels-.5);
   skyColor=mix(skyColor,view,.839*smoothstep(.3,.977,sky)*shelter);
   // Short ripples break up reflected banks and the specular lobe.
   skyColor*=clamp(1.+wind*.813+grain*.253,.813,1.227);
   float foam=smoothstep(.83,1.,channels+.769*wind+grain*.36);
   blue+=vec3(.164,.198,.21)*foam*shelter*(.274+.726*storm);
   float surf=1.-smoothstep(.0,4.65,abs(h+.31+wind*8.882));
   blue+=vec3(.28,.281,.232)*shelter*surf*(.327+.743*crest);
 }
 blue=mix(blue,skyColor,pow(sky,3.04)*.794+.048*light);
 vec3 sunTint=mix(vec3(1.,.909,.734),vec3(1.,.609,.364),gold);
 return blue+sunTint*glare*(1.-.78*storm)*(.112+.888*day);
}
`
