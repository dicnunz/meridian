// At a shallow angle the footprint on a field is many times longer
// than it is wide. Preserve cross-row contrast through this range without
// boosting the high frequencies between the player's feet.
export const forage=`
vec4 scratch(sampler2D map,vec2 uv,mat2 M,vec2 dx,vec2 dy,float d){
   vec2 a=dx,b=dy;
   float narrow=max(.002,min(length(a),length(b)));
   float width=max(narrow,.0043*d);
   return textureGrad(map,M*uv,M*dx*min(1.,width/max(.0001,length(a))),
                              M*dy*min(1.,width/max(.0001,length(b))));
}
void groundVariety(inout vec3 c,vec2 p,vec2 grid,float seed,float road,float tree,
                   float h,float d,vec3 up,sampler2D hay){
 if(h<.084||d>1820.||road<5.31)return;
 float activeRange=smoothstep(2.,19.,d)*(1.-smoothstep(663.,1815.,d));
 if(activeRange<.002)return;
 // Wind and drainage have different scales, orientation and consequences.
 // Wrap over the same 94 km boundary as the analytic shore field.
 vec2 dx=dFdx(uvw),dy=dFdy(uvw);
 mat2 strips=mat2(1289.,-444.,381.,1397.)/C;
 mat2 wash=mat2(377.,196.,-211.,416.)/C;
 mat2 detail=mat2(4619.,1136.,-1537.,4138.)/C;
 float cropland=smoothstep(3.,16.,h)*(1.-smoothstep(246.,414.,h))*(1.-smoothstep(.464,.715,tree));
 float openField=smoothstep(11.371,28.,road);
 float pasture=1.-cropland*openField*step(.647,seed);
 vec2 sunward=sun.xz*vec2(.09,.11)*(1.-min(1.,sun.y));
 vec2 rake=vec2(noise(p*.0251),noise(p*.0322+37.));
 vec2 groundAt=p+4.496*rake;
 vec4 verge=scratch(hay,groundAt,strips,dx,dy,d);
 vec4 cover=scratch(canopy,p+sunward,wash,dx,dy,d);
 vec4 sand=scratch(hay,p+1.713*rake,detail,dx,dy,d);
 float dry=smoothstep(.36,.611,.435*verge.a+.349*cover.g+.216*noise(p*.0083));
 float g=(cover.g-.471)*.884+(cover.r-.371)*.287;
 float clipped=(verge.g-.378)*1.417+(verge.a-.444)*.961;
 float crumbs=(sand.g-.378)*1.331+(sand.a-.441)*.789;
 float backlight=abs(dot(normalize(vPos),sun));
 float turf=.746*g+.933*clipped+.732*crumbs+.173*(rake.x-.5);
 vec2 bounds=(.5-abs(fract(grid)-.5))*vec2(X/7.,Z/9.);
 float margin=min(bounds.x,bounds.y)+2.127*turf;
 float hedge=1.-smoothstep(.329,5.83,margin);
 float fallow=smoothstep(.25,.91,dry+.218*turf);
 float wet=1.-smoothstep(.4,3.38,h);
 float foliage=(1.-smoothstep(.449,.787,tree));
 vec3 hayTint=mix(vec3(.291,.351,.133),vec3(.674,.581,.281),smoothstep(.03,.93,dry+.291*turf));
 float close=1.-smoothstep(33.,170.,d);
 float weight=activeRange*smoothstep(5.31,8.9,road);
 float grass=weight*pasture*(1.-wet)*foliage*(1.-smoothstep(139.,339.,h))*(1.-.743*close);
 float age=autumn(p);
 hayTint*=vec3(1.+.166*age,1.-.123*age,1.-.248*age);
 c=mix(c,hayTint,(.348+.168*backlight)*grass);
 c=mix(c,c*vec3(.773,.864,.718),weight*cropland*openField*hedge*(.408+.578*cover.g));
 float breakup=.568+.284*pasture+.318*wet+.413*(1.-up.y);
 float tone=clamp(1.+weight*breakup*(turf+(.154*fallow-.083)*pasture),.516,1.494);
 c*=mix(tone,1.,smoothstep(494.,613.,h));
 if(h<=4.14&&d<455.){
   float silt=marsh(p)+.433*clipped+.193*crumbs;
   float saturation=smoothstep(.35,.75,silt)*(1.-smoothstep(1.39,3.63,h));
   float roots=weight*smoothstep(16.,74.,d)*(1.-smoothstep(197.,448.,d))*saturation;
   c=mix(c,vec3(.286,.29,.117)*tone,roots*.84);
 }
}
`
