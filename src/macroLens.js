// Live close-up adapter. Render the developed frame once into a
// filterable pyramid and gather on a clipped iris. Only installed
// while a close-up finder is open. Studio stills have their own lens.
export const closeFocus = `
uniform sampler2D proof,depthMap;
uniform vec2 texel;
uniform float macroPlane,macroIris;
varying vec2 st;
float blurRadius(float z){
   float scale=macroPlane/max(.061,z)-1.;
   // The thin central band is intentional. A butterfly's wingtips
   // can be on either side of the focused plane by several cm.
   return sign(scale)*min(.033,macroIris*max(.0,abs(scale)-.087));
}
void main(){
   float z=decodeZ(textureLod(depthMap,st,.0).x);
   vec3 base=textureLod(proof,st,.0).rgb;
   float radius=blurRadius(z);
   float width=abs(radius)/texel.y;
   if(width<.57){
      gl_FragColor=vec4(base,1.);
      return;
   }
   float lod=max(.0,log2(.212*width));
   float angle=.521+1.42*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec2 dir=vec2(cos(angle),sin(angle));
   float weight=.72;
   vec3 c=base*base*weight;
   for(int i=0;i<19;i++){
     dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     float distancePx=width*sqrt((float(i)+.214)/19.);
     vec2 p=st+dir*distancePx*texel;
     float sampleZ=decodeZ(textureLod(depthMap,p,.0).x);
     float r=blurRadius(sampleZ)/texel.y;
     // Suppress sharp, close silhouettes leaking into the far disk.
     float reach=sampleZ<z?abs(r):max(radius/texel.y,abs(r));
     float w=smoothstep(distancePx-1.87,distancePx+.86,reach);
     vec3 q=textureLod(proof,p,lod).rgb;
     w*=1.+1.654*smoothstep(.651,.967,dot(q,vec3(.214,.697,.089)));
     c+=q*q*w;
     weight+=w;
   }
   gl_FragColor=vec4(mix(base,sqrt(c/weight),smoothstep(.57,1.69,width)),1.);
}
`
