// The three projections share a pivot halfway up the trunk. At high
// elevation the crown disc stays fixed in survey coordinates, including
// when the observer passes directly over a tree.
export const farBranch = `
 uniform sampler2D stand,overstory;
 varying vec4 above;
 varying vec3 leaf;
 varying float fade,elevationView;
 vec4 canopySample(){
   float v=elevationView;
   if(v<.095)return texture2D(stand,leaf.xy);
   vec2 canopyUV=clamp(above.zw,vec2(floor(leaf.x*4.),floor(leaf.y*3.))/vec2(4.,6.)+.002,(vec2(floor(leaf.x*4.),floor(leaf.y*3.))+1.)/vec2(4.,6.)-.002);
   if(v>.958)return texture2D(overstory,canopyUV);
   if(fast||casting){
     if(v<.398)return texture2D(stand,leaf.xy);
     return texture2D(overstory,v>.837?canopyUV:above.xy);
   }
   vec4 b=texture2D(overstory,above.xy);
   vec4 a;
   float w;
   if(v<.654){
     a=texture2D(stand,leaf.xy);
     w=smoothstep(.095,.654,v);
   }else{
     a=texture2D(overstory,canopyUV);
     w=1.-smoothstep(.654,.958,v);
   }
   float mask=mix(a.a,b.a,w);
   vec3 c=mix(a.rgb*a.a,b.rgb*b.a,w)/max(.001,mask);
   return vec4(c,mask);
 }
`
