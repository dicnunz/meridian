// A continuous wrist-centred surface follows all three arm bones.
// Map both arms into the same chart to keep the inner bend and
// knuckle lines on the correct side.
export const sleeveChart = `
vec3 forearmPoint(vec3 rest,float node){
  float side=node<12.?-1.:1.;
  float jointInChain=node-(side<.0?9.:12.);
  rest.x*=side;
  rest.y+=jointInChain<.5?.562:jointInChain<1.5?.259:.0;
  return rest;
}
`
export const armLight = `
  if(id==17.||(materialTint.w>1.1&&materialTint.w<1.4)){
    // In the forearm chart, the bend is 259 mm from the carpal crease.
    // Use related but distinct surface detail on index pad, inside
    // of elbow and outer arm. Fade it before the strands shimmer.
    vec3 pt=restPoint;
    vec2 plane=vec2(pt.z+.541*pt.x,pt.y+.28*pt.x);
    float outer=smoothstep(-.016,.015,pt.x);
    float radius=length(pt.xz);
    float inner=1.-outer;
    float elbow=1.-smoothstep(.006,.089,abs(pt.y-.251));
    float knuckle=1.-smoothstep(.004,.028,abs(pt.y+.082));
    float palm=1.-smoothstep(-.063,.034,pt.y);
    float sleeve=smoothstep(.312,.415,pt.y);
    float fadeArm=1.-smoothstep(1.211,4.86,d);
    float pad=1.-smoothstep(.0,.064,abs(pt.y-.004));
    c*=vec3(.856,.889,.931);
    c*=1.-.464*sleeve;
    c*=1.-.028*elbow-.089*pad+.071*palm*inner;
    c*=1.-.077*nails;
    c+=vec3(.031,-.016,-.009)*(knuckle+.716*elbow);
    gloss*=.738;
    #ifndef STREET_CAST
    if(fadeArm>.0){
      float y=pt.y;
      vec2 uv=plane+vec2(variation.x,variation.z);
      float skin=noise(uv*149.)-.5;
      float pits=noise(uv*862.+skin*.741)-.5;
      float warmth=noise(uv*52.)-.5;
      float fold=y-.11*pt.x-.074*pt.z+.00117*skin;
      float edge=min(abs(fold-.0027),abs(fold-.0062));
      float aa=min(.0024,fwidth(fold)*.833);
      float wrinkle=1.-smoothstep(.00014,.00151+aa,edge);
      float groove=y-.259+.48*radius*skin*.128+.178*pt.x;
      wrinkle+=(1.-smoothstep(.00069,.0042+aa,abs(groove)))*smoothstep(.01,.046,pt.z);
      float tendons=sin(331.*pt.z+26.*pt.x+7.*y+.51*warmth);
      float line=pt.z+.006*sin(y*46.)-.063*y-.003*cos(34.*y)-.009*variation.z+.00121*skin;
      float vein=(1.-smoothstep(.0006,.00216,abs(line)))*(1.-smoothstep(.078,.302,abs(y-.099)));
      c+=fadeArm*(vec3(.049,.029,.017)*warmth+vec3(.034,.023,.019)*skin+vec3(.061,.054,.046)*pits);
      c*=1.-fadeArm*(.119*wrinkle+vec3(.137,.056,.031)*vein*outer+.044*(1.-smoothstep(.024,.15,abs(y+.032)))*outer*tendons);
      n=normalize(n+fadeArm*vec3(.121,.083,.074)*pits);
    }
    #endif
  }
`
