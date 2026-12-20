// The same incident sky radiance in the surface pass, weather and
// restoration of small reflections in the moving view.
export const skyLight = `
vec3 air(vec3 ray){
 float glow=pow(max(0.,dot(ray,sun)),5.);
 vec3 c=mix(vec3(.83,.89,.91),vec3(.28,.57,.8),smoothstep(-.04,.83,ray.y));
 c+=glow*vec3(.47,.34,.19)+gold*vec3(.18,.015,-.125)*(1.-ray.y);
 c=mix(c,vec3(1.28,.61,.34)+glow*.53,smoothstep(.64,.99,gold)*exp(-max(.0,ray.y)*4.)*.61);
 c=mix(c,vec3(.41,.485,.555)+.059*glow,storm*.88);
 c=mix(c,vec3(.58,.624,.638),smoothstep(.57,1.,storm)*.95);
 vec3 light=mix(vec3(.034,.061,.127)+.072*glow,c,day);
 if(stormPulse.w>.0001){
   float center=max(0.,dot(normalize(stormPulse.xyz),ray));
   float flare=.056+.156*pow(center,3.)+.273*pow(center,17.);
   light+=vec3(.689,.757,.994)*stormPulse.w*flare;
 }
 return light;
}
`
