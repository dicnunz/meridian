// Select the same level of detail in all views, even when a chase
// camera swings behind the player or looks back through a mirror.
// The CPU streams root positions in the same flat survey coordinates.
export const treeRange = `
 uniform vec3 forestObserver;
 float changeover(vec3 root,float size){
   float d=length(root-forestObserver);
   // A large canopy changes silhouette under parallax at twice
   // the distance of a hedge. Let the player walk under the same
   // branches, including during the transition to a moving view.
   float scale=smoothstep(4.,21.,size);
   return fast?smoothstep(22.7+3.6*scale,29.+3.*scale,d):smoothstep(33.+2.*scale,41.+3.*scale,d);
 }
`

// The surface of the crown is open to the sky on its upper edges and
// toward the sun. The position and the normal must both be in the
// rotated coordinates of this instance before estimating transmission.
export const twigLight = `
float exposure(vec3 fromHeart, vec3 normalDir, float openness, float light){
 vec3 n=normalize(fromHeart);
 float across=abs(dot(normalDir,sun));
 float angle=dot(n,sun);
 float wrap=clamp(angle*.74+.38,.0,1.);
 float glow=(.82+.245*across)*(.804+.461*wrap);
 return light*(.538+.462*openness)*glow;
}
`
export const againstLight = `
// One stable pigment curve per tree. A conifer keeps its needles when
// the neighbouring tops turn. The two crown representations read the
// same family and the same nursery variation through the distance fade.
vec3 crownColour(vec3 c,vec3 root,float family,float strength){
  float autumnal=autumn(root.xz);
  float cold=frost(root.y);
  float tree=fract(strength*11.61+.327);
  float hue=fract(strength*7.16+.83311);
  float late=smoothstep(.037,.368,tree);
  float phase=autumnal*(.163+.837*late);
  vec3 tint;
  if(family==2.){
    tint=vec3(.873,.931,.934)*c;
    tint+=c.g*vec3(.042,.023,.086)+vec3(.012,.013,.019);
    tint=mix(tint,c*vec3(1.071,.924,.783),autumnal*.153);
  }else{
    float fruit=smoothstep(.101,.926,hue);
    vec3 feather=vec3(.018,.019,.034)*(.32+.68*hue);
    vec3 early=c*mix(vec3(.941,.929,1.059),vec3(1.061,.996,.906),tree)+feather;
    vec3 gold=c*vec3(1.682,1.018,.527)+vec3(.034,.012,.0);
    vec3 copper=c*vec3(1.544,.623,.456)+vec3(.078,.026,.004);
    vec3 russet=c*vec3(1.397,.438,.274)+vec3(.104,.024,.022);
    vec3 dry=mix(gold,copper,fruit);
    float blush=smoothstep(.773,.987,hue);
    dry=mix(dry,russet,blush*(family==1.?.826:.369));
    if(family==3.)phase*=.326+.543*smoothstep(.291,.784,hue);
    tint=mix(early,dry,phase);
  }
  return mix(tint,vec3(.35,.45,.53)+.92*tint.g,cold*smoothstep(.17,.47,tint.g));
}
vec3 transmission(vec3 c,vec3 ray){
  float h=max(.0,dot(ray,sun));
  float forward=h*h;
  float shine=smoothstep(.129,.541,c.g)*day*(1.-.67*storm);
  // The thin edges of a leaf show the sun through the blade. The
  // smaller white lobes are broken up by its ribs and leaf veins.
  return c+shine*forward*(vec3(.163,.142,.056)+vec3(.139,.152,.175)*forward*c.g);
}
`
export const farCrown = `
flat varying vec4 climate;
void formCrown(vec2 location, vec2 side, float flip, float distanceToTree){
  vec2 q=fract(location*vec2(.427182,.36877));
  float seed=fract(57.23*q.x+31.73*q.y);
  float sideLight=dot(side,sun.xz)*flip;
  climate=vec4(seed,fract(seed*63.07),sideLight,1.-smoothstep(127.,317.,distanceToTree));
}
`
// The three projections share a pivot halfway up the trunk. At high
// elevation the crown disc stays fixed in survey coordinates, including
// when the observer passes directly over a tree. Deform only the leafy
// part of a tree. The stem must stay fixed in its street grate.
export const farBranch = `
 uniform sampler2D stand,overstory;
 uniform bool motionFoliage;
 flat varying vec4 climate;
 varying vec4 above;
 varying vec3 leaf;
 varying float fade,elevationView;
 vec4 canopySample(){
   float v=elevationView;
   vec2 grid=leaf.xy*vec2(4.,3.);
   vec2 tile=floor(grid);
   vec2 plant=fract(grid);
   vec2 oblique=above.xy;
   vec2 profile=leaf.xy;
   // Compensate for the wider input footprint during travel. An
   // upright roadside crown must not turn into fuzzy felt on a step.
   bool travelling=fast&&!mirroring&&!casting&&motionFoliage;
   float lod=travelling?-.456-.411*climate.w:.0;
   if((!fast&&!casting)||(travelling&&climate.w>.001)){
     if(!travelling)lod=-.492-.166*climate.w;
     if(v<.861){
       vec2 root=plant-vec2(.5,.22);
       vec2 sap=climate.xy-.5;
       float cover=smoothstep(.0,.279,root.y)*(1.-smoothstep(.542,.861,v));
       vec2 waves=vec2(root.x*7.12+root.y*8.613,root.y*5.2-root.x*9.22);
       vec2 d=vec2(.056*sap.x*root.y,.098*sap.y*(root.y-.348));
       d+=.029*sap.yx*sin(waves+6.283*climate.xy);
       if(climate.w>.001){
         vec2 phase=clock*vec2(1.818,2.137)+climate.yx*6.283;
         d+=sin(waves*1.726+phase)*climate.w*(.0026+storm*.0039);
       }
       vec2 s=clamp(plant+cover*d,.002,.998);
       profile=(tile+s)/vec2(4.,3.);
       oblique=(tile+s+vec2(0.,3.))/vec2(4.,6.);
     }
   }
   if(v<.095)return texture2D(stand,profile,lod);
   vec2 canopyUV=clamp(above.zw,tile/vec2(4.,6.)+.002,(tile+1.)/vec2(4.,6.)-.002);
   if(v>.958)return texture2D(overstory,canopyUV,lod);
   if(fast||casting){
     if(v<.398)return texture2D(stand,profile,lod);
     return texture2D(overstory,v>.837?canopyUV:oblique,lod);
   }
   // These colours are pre-multiplied before generating the mip chain.
   vec4 b=texture2D(overstory,oblique,lod);
   if(v<.654){
     vec4 a=texture2D(stand,profile,lod);
     return mix(a,b,smoothstep(.095,.654,v));
   }
   vec4 a=texture2D(overstory,canopyUV,lod);
   return mix(b,a,smoothstep(.654,.958,v));
 }
`
export const farLight =
  againstLight +
  `
vec3 pigment(vec4 tex){
  vec3 base=tex.rgb/max(tex.a,.429);
  vec3 ray=normalize(vPos);
  vec2 uv=fract(leaf.xy*vec2(4.,3.));
  float rim=(uv.x-.5)*climate.z;
  float away=-dot(ray,sun);
  float turn=(.327*rim+.095*away)*(1.-smoothstep(.537,.91,elevationView));
  float age=climate.x-.5;
  vec3 colour=base*vec3(.891*leaf.z+.161*age,.916*(.42*leaf.z+.58),.929-.173*age);
  float open=.79+.211*uv.y;
  colour*=open+turn*day;
  colour+=vec3(.013,.025,.022);
  return transmission(crownColour(colour,vPos+eye,floor(leaf.x*4.),leaf.z),ray);
}
`
