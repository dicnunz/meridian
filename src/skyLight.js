// One incident sky model for distant surfaces, cloud transport, fog,
// polished paving, wet glass and open water. In the habitat the shortest
// path through the aerosol is radial. A ray looking down the length of
// a valley picks up a denser, warmer veil close to the ground.
export const skyLight = `
vec3 air(vec3 ray){
 float mu=clamp(dot(ray,sun),-1.,1.);
 float h=clamp(ray.y,0.,1.);
 float column=exp(-h*3.27);
 float haze=column*(.8+.2*column);
 float forwardLobe=1./(1.+15.8*(1.-mu));
 float broad=1./(1.+3.7*(1.-mu));
 float rim=1./(1.+319.*(1.-mu));
 float low=gold*gold;
 vec3 zenith=mix(vec3(.205,.422,.676),vec3(.136,.241,.439),low);
 vec3 horizon=mix(vec3(.754,.824,.878),vec3(1.038,.644,.46),low);
 vec3 zen=zenith+vec3(.052,.065,.069)*(mu*mu+.46*h);
 vec3 c=mix(zen,horizon,haze);
 vec3 sunGlow=mix(vec3(.963,.89,.74),vec3(1.181,.643,.31),low);
 float bend=1.-.66*smoothstep(.61,.98,h);
 c+=sunGlow*(.187*broad+.283*forwardLobe+.56*rim)*bend;
 c+=vec3(.107,.109,.092)*column+.045*low*(1.-h);
 vec3 stormAir=mix(vec3(.342,.41,.508),vec3(.574,.625,.688),.86*column+.14*broad);
 stormAir*=1.-.273*smoothstep(.394,.792,storm);
 stormAir=mix(stormAir,vec3(.636,.672,.684),smoothstep(.88,1.,storm));
 c=mix(c,stormAir,smoothstep(.07,1.,storm));
 vec3 night=mix(vec3(.022,.038,.087),vec3(.077,.101,.158),column);
 vec3 light=mix(night,c,day);
 if(stormPulse.w>.0001){
   float center=max(0.,dot(normalize(stormPulse.xyz),ray));
   float flare=.056+.156*pow(center,3.)+.273*pow(center,17.);
   light+=vec3(.689,.757,.994)*stormPulse.w*flare;
 }
 return light;
}
`
