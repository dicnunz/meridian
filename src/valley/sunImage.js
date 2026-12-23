// The apparent source spans a finite solid angle. Measure how much
// light gets through the actual scene in the same pre-exposure pass
// used for dark adaptation. Window bars and foreground silhouettes
// cover the source one sample at a time, with no CPU depth readback.
export const sourceMask=`
  uniform sampler2D depthMap,volumeColor;
  uniform vec4 daylightImage;
  uniform vec2 texel,motionPhase;
  uniform float storm,volume;
  float apertureMeasure(){
    if(daylightImage.w<.001)return .0;
    vec2 halfSize=vec2(texel.x/texel.y,1.)*(.00639*daylightImage.z);
    float lit=.0;
    vec2 disc=vec2(1.,.0);
    for(int i=0;i<55;i++){
      float j=(.5+float(i))/55.;
      vec2 tap=daylightImage.xy+motionPhase+halfSize*(sqrt(j)*disc);
      float depth=decodeZ(texture2D(depthMap,tap).r);
      float distant=smoothstep(69.,414.,depth);
      vec3 incoming=texture2D(colour,tap).rgb;
      // Resolve the source behind the same weather that the player
      // sees. A brightly backlit bank contributes to the sky, but its
      // diffuse light cannot generate a diffraction star.
      if(volume>.0){
        float beam=1.-textureLod(volumeColor,tap-motionPhase,.0).a;
        distant*=beam*smoothstep(.013,.438,beam);
      }
      float high=dot(incoming,vec3(.31,.623,.067));
      lit+=smoothstep(.685,1.071,high)*distant*(1.2-.4*j);
      disc=mat2(-.73736888,.67549029,-.67549029,-.73736888)*disc;
    }
    return clamp(lit/55.,.0,1.)*daylightImage.w*(1.-smoothstep(.227,.931,storm));
  }
`
// Weak five-blade diffraction. Contributions are expressed as energy
// in linear RGB and fed through the same shoulder as the scene.
export const opticalSun=`
uniform vec4 daylightImage;
vec3 diffract(vec2 uv,vec2 pixel,float amber){
 if(daylightImage.w<.001||eyeAdapt<.001)return vec3(.0);
 float opening=texture2D(meter,vec2(.25,.5)).b;
 if(opening<.003)return vec3(.0);
 vec2 q=(uv-daylightImage.xy)*vec2(pixel.y/pixel.x,1.)/max(daylightImage.z,.039);
 float r=length(q);
 float visibility=pow(opening,.718)*(1.-smoothstep(.43,.925,r));
 float dx=.83*pixel.y/daylightImage.z;
 float lobe=1.-smoothstep(.0047-dx,.0058+dx,r);
 float veil=.055/(.199+3.41*r+37.*r*r);
 vec3 color=mix(vec3(1.,.836,.503),vec3(1.,.632,.241),amber);
 vec3 light=color*(veil+.373*exp(-r*18.6)+2.22*exp(-r*112.))+vec3(4.4,3.7,2.62)*lobe;
 if(r<.37){
   // A central bright lobe fades to soft traces of diffraction well
   // before the edge. Express widths in angle for changing field of view.
   vec2 h=mat2(.973196,.22998,-.22998,.973196)*q;
   float curve=.0;
   float inv=1./(.00137+.016*r+.298*dx);
   for(int i=0;i<5;i++){
     float d=h.y*inv;
     curve+=1./(1.+d*d);
     h=mat2(.80901699,.58778525,-.58778525,.80901699)*h;
   }
   float arm=curve*(1.19*exp(-20.2*r)+.218*exp(-8.8*r))*(1.-smoothstep(.137,.291,r));
   light+=color*arm;
 }
 return light*visibility;
}
`
