// Reproject a reduced grid of volume rays onto the moving image. Keep
// nearby subjects clear. A sample in a distant patch of fog must never
// spill over a fence, windscreen or the silhouette of a nearby tree.
export const mobileClouds = `
varying vec2 st;
uniform sampler2D colour,depthMap,volumeColor;
uniform vec2 volumeTexel;
uniform float day,storm;
void main(){
 vec3 c=texture2D(colour,st).rgb;
 float z=decodeZ(texture2D(depthMap,st).r);
 if(z>3.){
   vec2 u=.498*volumeTexel;
   vec4 fog=.25*(texture2D(volumeColor,st+u)+texture2D(volumeColor,st-u)+
            texture2D(volumeColor,st+vec2(u.x,-u.y))+texture2D(volumeColor,st+vec2(-u.x,u.y)));
   float mask=smoothstep(3.,92.,z);
   c+=mask*(fog.rgb-c*fog.a);
 }
 c=max(c,vec3(0.));
 c+=c*(1.-c)*(c-.405)*.17*(1.-.54*storm);
 vec2 q=st*(1.-st);
 c*=1.-.048*(1.-smoothstep(.01,.0625,q.x*q.y));
 gl_FragColor=vec4(c,1.);
}
`
