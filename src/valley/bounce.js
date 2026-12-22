import {shoreline} from '../works/bounds.js'
// A short-range visibility integral for a moving camera. Reconstruct the
// camera-space hemisphere from the same depth samples that shaded the view.
// Each azimuth stores a horizon. A farther obstacle can only cover the
// solid angle left open by the nearer one. This keeps chair legs grounded
// without repeatedly darkening the whole floor under a table.
export const hemisphere = `
vec4 localTransfer(vec3 p,float jitter){
  float z=-p.z;
  if(z>336. || occlusion<=0.)return vec4(0.,0.,0.,1.);
  // The intake already has a multi-bounce solution on every surface
  // and a separate light integral in the air. Applying metre-scale
  // occlusion a second time would darken the shafts between the eye
  // and the receivers. Keep a little contact for feet and moving parts.
  float contact=1.;
  if(abs(eye.z-(${shoreline.z}.0))<410.&&habitat>.5){
    vec3 q=eye-vec3(${shoreline.x}.0,${shoreline.y},${shoreline.z}.0)+viewToWorld*p;
    vec3 d=abs(q-vec3(-2.377,5.36,4.27))-vec3(17.611,11.,35.916);
    float nearField=1.-smoothstep(-.44,1.63,max(max(d.x,d.y),d.z));
    contact=1.-nearField*(.704+.296*smoothstep(2.3,9.71,z));
    if(contact<.013)return vec4(.0,.0,.0,1.);
  }
  vec3 dx=derivative(p,vec2(texel.x,0.)),dy=derivative(p,vec2(0.,texel.y));
  vec3 crossN=cross(dx,dy);
  vec3 n=crossN*inversesqrt(max(1.e-20,dot(crossN,crossN)));
  vec3 outgoing=-p*inversesqrt(max(1.e-9,dot(p,p)));
  if(dot(n,outgoing)<0.) n=-n;
  float pixel=texel.y*2.*tanHalf.y*z;
  float radius=mix(.086,clamp(.42+.112*z,.36,5.4),contact);
  float maxStep=clamp(radius/max(.0001,pixel),4.,67.);
  int rays=compactDepth||contact<.41?4:reduced?5:7;
  int levels=compactDepth||contact<.41?2:reduced?3:4;
  vec2 first=vec2(cos(6.2831853*jitter),sin(6.2831853*jitter));
  vec2 rotate=rays==4?vec2(0.,1.):rays==5?vec2(.30901699,.95105652):vec2(.623489802,.78183148);
  mat2 turn=mat2(rotate.x,rotate.y,-rotate.y,rotate.x);
  float flux=0.;
  vec3 bounce=vec3(.0);
  vec3 worldN=viewToWorld*n;
  float viewBias=.021+.075*(1.-clamp(dot(n,outgoing),.0,1.));
  // Stratify samples within a ray. Texel centres used here and in the
  // depth fetch must agree, including when reconstructing temporal jitter.
  vec2 centre=(floor(st/texel+.25)+.5)*texel;
  for(int j=0;j<7;j++){
    if(j>=rays)break;
    float top=0.;
    float k=fract(jitter*7.123+float(j)*.618034);
    vec3 reflected=vec3(0.);
    for(int i=0;i<4;i++){
      if(i>=levels)break;
      float fi=(float(i)+.16+.69*k)/float(levels);
      float stepSize=1.39+fi*fi*maxStep;
      vec2 samplePos=centre+round(first*stepSize)*texel;
      if(any(lessThan(samplePos,vec2(.0)))||any(greaterThan(samplePos,vec2(1.))))break;
      vec3 delta=point(samplePos)-p;
      float kk=dot(delta,delta);
      float r=kk/(radius*radius);
      if(r>=1.48)continue;
      float invLen=inversesqrt(kk+pixel*pixel*.128);
      float horizon=dot(n,delta)*invLen-viewBias;
      if(horizon<=top)continue;
      float weight=1.-smoothstep(.014,1.48,r);
      float covered=horizon*weight;
      float area=covered-top;
      if(area>.006){
        // Bright, nearby receivers lend their colour to the facing surface.
        // Do not let thin emissive signs radiate through intervening walls.
        vec3 lightSample=min(vec3(1.33),max(vec3(.0),textureLod(colour,samplePos,.0).rgb));
        float close=1.-.61*smoothstep(.025,.61,r);
        reflected+=area*lightSample*lightSample*close;
        top=covered;
      }
    }
    bounce+=reflected;
    flux+=top;
    first=turn*first;
  }
  float range=1.-smoothstep(86.,336.,z);
  float normalized=contact*range/float(rays);
  float cover=flux*normalized;
  // The sky hemisphere contributes more light to exposed horizontal planes.
  // A shadowed recess should retain a little diffuse return from the ground.
  float k=mix(1.24,1.47,clamp(worldN.y,0.,1.));
  float value=1.-min(.758,1.-exp(-cover*k))*occlusion;
  return vec4(sqrt(max(vec3(.0),bounce*normalized))*indirect, value);
}
`

// A depth-aware resolve. A railing must not bleed the wall's contact
// shading into the sky. A soft tolerance admits near-coplanar, tilted
// flooring. Preserve the continuous downsampled highlight image separately.
export const resolveTransfer = `
  vec2 d=texel*1.59;
  float centerDepth=decodeZ(texture2D(depthMap,st).r);
  float tolerance=max(.0065,centerDepth*(.006+texel.y*7.));
  vec4 transfer=vec4(.0);
  float contact=0.;
  float weights=.0;
  for(int k=0;k<5;k++){
    vec2 q=st+vec2((k&1)==0?-d.x:d.x,(k&2)==0?-d.y:d.y);
    if(k==4)q=st;
    float z=decodeZ(texture2D(depthMap,q).r);
    float rel=(z-centerDepth)/tolerance;
    float weight=(k==4?2.43:1.)/(1.+rel*rel);
    transfer+=texture2D(exchange,q)*weight;
    contact+=textureLod(light,q,.0).a*weight;
    weights+=weight;
  }
  transfer/=weights;
  contact/=weights;
  vec3 b=halo(st);
`
