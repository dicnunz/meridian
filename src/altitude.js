// These layers work in survey metres. They are re-evaluated at the
// fragment, so the coast, its highlights and shading on mountain slopes
// stay attached to the surface as coarser terrain rings pass underneath.
export const flightLevel = `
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
vec3 highWater(vec2 p,float h,vec3 up,vec3 ray,float d,float n,float vein,float light){
 // Nutrients and sand lighten banks at different depths. Broad bands of
 // capillary waves catch the main light along their downwind streaks.
 float shelter=1.-smoothstep(8540.,28760.,d);
 float crest=.5;
 float channels=.5;
 #ifndef ECONOMY
 if(shelter>.01){
   vec2 shift=clock*vec2(1.724,.45);
   vec2 a=p-shift;
   crest=noise(vec2(.0083*a.x+.0027*a.y,.029*a.y-.0087*a.x));
   channels=noise(.034*a+vec2(vein,n)*3.4);
 }
 #endif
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
 #ifndef ECONOMY
 grain=shelter*(textureLod(canopy,p*vec2(279./C,-1./488.),clamp(log2(d*.0036),0.,8.)).r-.423);
 #endif
 float wind=.073*(crest-.5)+.087*(vein-.5)+.035*(channels-.5)+.084*grain;
 blue*=vec3(.85,.874,.931)+vec3(.273,.233,.143)*n+wind;
 float turbulent=smoothstep(-.82,.019,h)*(.35+.49*vein+.16*channels);
 blue+=vec3(.199,.187,.148)*turbulent;
 vec3 skyColor=mix(vec3(.264,.504,.671),vec3(.713,.803,.855),sky);
 float phase=clamp(dot(reflect(ray,up),sun),.0,1.);
 float wide=pow(phase,35.);
 float core=pow(phase,161.);
 float glare=(.227*wide+.867*core)*clamp(1.+5.231*wind+.881*grain,.34,1.86);
 blue=mix(blue,skyColor,pow(sky,2.941)*.811+.032*light);
 vec3 sunTint=mix(vec3(1.,.909,.734),vec3(1.,.609,.364),gold);
 return blue+sunTint*glare*(1.-.78*storm)*(.112+.888*day);
}
`
