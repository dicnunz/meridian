// Resolve the quick camera onto a larger display without another world pass.
// Work in the existing display-referred space. Four local gradients estimate
// the *orientation* of detail. Accumulate the squares and cross terms, not
// the signed gradients, so the two sides of a thin wire do not cancel.
export const reconstruction = `
vec3 enclosingLow,enclosingHigh;
float luminanceOf(vec3 x){ return dot(x,vec3(.261,.641,.098)); }
vec3 moment(vec2 d){ return vec3(d.x*d.x-d.y*d.y,2.*d.x*d.y,dot(d,d)); }
// Signed, bounded reconstruction lobe. Elongation is along the tangent.
// q is a quadratic form in screen space: no angle functions at fine edges.
vec4 tapOf(vec3 c,vec2 xy,vec2 axis,float lobe, float spread){
   float r=dot(xy,xy);
   float q=spread*r+dot(vec2(xy.x*xy.x-xy.y*xy.y,2.*xy.x*xy.y),axis);
   float cutoff=max(0.,1.-.403*q);
   float weight=cutoff*cutoff*(1.-q*lobe);
   return vec4(c,1.)*weight;
}
vec3 enlarge(vec2 uv,vec4 tuning) {
   vec2 cell=uv/texel-.5;
   vec2 f=fract(cell);
   vec2 anchor=(floor(cell)+.5)*texel;
   vec3 a=texture2D(colour,anchor+texel*vec2(0.,-1.)).rgb;
   vec3 b=texture2D(colour,anchor+texel*vec2(1.,-1.)).rgb;
   vec3 c=texture2D(colour,anchor+texel*vec2(-1.,0.)).rgb;
   vec3 d=texture2D(colour,anchor).rgb;
   vec3 e=texture2D(colour,anchor+texel*vec2(1.,0.)).rgb;
   vec3 g=texture2D(colour,anchor+texel*vec2(2.,0.)).rgb;
   vec3 h=texture2D(colour,anchor+texel*vec2(-1.,1.)).rgb;
   vec3 i=texture2D(colour,anchor+texel*vec2(0.,1.)).rgb;
   vec3 j=texture2D(colour,anchor+texel).rgb;
   vec3 k=texture2D(colour,anchor+texel*vec2(2.,1.)).rgb;
   vec3 l=texture2D(colour,anchor+texel*vec2(0.,2.)).rgb;
   vec3 m=texture2D(colour,anchor+texel*vec2(1.,2.)).rgb;
   vec3 p=moment(vec2(luminanceOf(e-c),luminanceOf(i-a)));
   vec3 q=moment(vec2(luminanceOf(g-d),luminanceOf(j-b)));
   vec3 r=moment(vec2(luminanceOf(j-h),luminanceOf(l-d)));
   vec3 s=moment(vec2(luminanceOf(k-i),luminanceOf(m-e)));
   vec3 gradient=mix(mix(p,q,f.x),mix(r,s,f.x),f.y);
   vec2 axis=gradient.xy/(.00192+gradient.z);
   // Preserve low-contrast texture. Broaden the footprint at incoherent
   // edges such as a cluster of sub-pixel leaves or a line of roof bolts.
   vec2 flicker=vec2(luminanceOf(d-e),luminanceOf(j-i));
   float energy=dot(flicker,flicker)+gradient.z;
   float noise=smoothstep(.003,.119,energy)*(1.-dot(axis,axis));
   float lobe=tuning.x-tuning.y*noise;
   float spread=tuning.z;
   axis*=tuning.w;
   vec4 sum=tapOf(a,vec2( 0.,-1.)-f,axis,lobe,spread)
           +tapOf(b,vec2( 1.,-1.)-f,axis,lobe,spread)
           +tapOf(c,vec2(-1., 0.)-f,axis,lobe,spread)
           +tapOf(d,          -f,axis,lobe,spread)
           +tapOf(e,vec2( 1., 0.)-f,axis,lobe,spread)
           +tapOf(g,vec2( 2., 0.)-f,axis,lobe,spread)
           +tapOf(h,vec2(-1., 1.)-f,axis,lobe,spread)
           +tapOf(i,vec2( 0., 1.)-f,axis,lobe,spread)
           +tapOf(j,vec2( 1., 1.)-f,axis,lobe,spread)
           +tapOf(k,vec2( 2., 1.)-f,axis,lobe,spread)
           +tapOf(l,vec2( 0., 2.)-f,axis,lobe,spread)
           +tapOf(m,vec2( 1., 2.)-f,axis,lobe,spread);
   vec3 low=min(min(d,e),min(i,j)),high=max(max(d,e),max(i,j));
   enclosingLow=low;
   enclosingHigh=high;
   return clamp(sum.rgb/max(sum.a,.0001),low-.006,high+.006);
}
`
