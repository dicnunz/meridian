// Continue the surveyed field edges to the far side of the habitat.
// Work in metres between headlands. The old handoff to the 31 m
// drainage image at a fixed distance erased narrow planting strips
// while they were still tens of pixels wide at a long focal length.
export const arable = `
uniform bool fieldAtlas;
// Pixel area in square metres. Use the continuous camera-relative
// chart so the longitude seam and staggered row number do not enter
// the derivatives. Limit anisotropy of the agricultural line patterns.
float onGround(vec2 ux,vec2 uy){
   float area=abs(ux.x*uy.y-ux.y*uy.x);
   float maximum=max(dot(ux,ux),dot(uy,uy));
   return sqrt(max(.041,max(area,.0625*maximum)));
}
// Width-preserving box filter. At grazing incidence the plantings
// occupy a fraction of a pixel even at the centre of a hedge.
float windrow(float r,float halfWidth,float pixel){
  float lo=max(-halfWidth,r-.5*pixel);
  float hi=min(halfWidth,r+.5*pixel);
  return max(.0,hi-lo)/pixel;
}
vec3 smallholding(vec3 base,vec2 ground,vec2 plot,float k,float gap,float detail,float water,vec3 clump,float width,float d){
   float woodland=ground.y;
   float h=ground.x;
   float clarity=(1.-smoothstep(28.,121.,width))*(1.-smoothstep(21920.,53940.,d));
   float sown=smoothstep(3.,21.,h)*(1.-smoothstep(176.,358.,h));
   sown*=1.-smoothstep(.441,.631,woodland+.017*(water-.5));
   float yield=clarity*sown*smoothstep(11.,39.,gap);
   if(yield<.002)return base;
   vec2 local=fract(plot)-.5;
   vec2 span=vec2(X/7.,Z/9.);
   vec2 lengthways=(.5-abs(local))*span;
   float edge=min(lengthways.x,lengthways.y);
   float pixel=clamp(width,.661,144.);
   float r=fract(k*141.97);
   float boundary=fract(k*829.21);
   float district=hash(vec2(mod(floor(plot.x*.25),112.),floor(plot.y/5.)));
   float shift=smoothstep(2350.,5740.,d);
   // Partial windbreaks are more common on the sheltered side. Use
   // both farms and the wider district for different lengths of run.
   float closure=smoothstep(.14,.71,.43*boundary+.262*district+.37*water);
   float mature=smoothstep(.34,.739,detail+.08*district);
   // Carry the same rye and stubble colours as the actual planting.
   // Neighbouring tenants share seed and soil, not the stage of growth.
   vec3 straw=landCrop(k);
   vec3 corn=mix(vec3(.321,.421,.159),vec3(.736,.619,.306),mature);
   vec3 planted=mix(straw,corn,.153+.21*district);
   planted*=.849+.167*water+.142*clump.g;
   planted*=mix(vec3(.91,1.,.922),vec3(1.106,1.026,.96),district);
   float intensity=(.342+.362*mature)*shift*(.51+.54*closure);
   vec3 c=mix(base,planted,yield*intensity);
   float stubble=step(.646,k);
   float parcel=fract(413.02*k);
   float f=fract(69.413*k);
   // Older orchards and paddocks are planted in separate strips, with
   // an access break between them. Wheat keeps the longer wheel tracks.
   bool north=r>.52;
   float across=north?local.x:local.y;
   float along=north?local.y:local.x;
   float turn=across+(r-.5)*along*.138;
   float bed=turn*(north?span.x:span.y);
   float row=(turn+.5)*10.51;
   float spacing=mix(5.47,11.952,fract(k*49.11));
   float size=mix(1.,1.82,step(.656,parcel));
   float stripe=bed/(spacing*size)+.073*sin(row+f);
   float close=1.-smoothstep(2.611,spacing*size*.87,pixel);
   float shoulder=1.-smoothstep(.0,7.92+pixel,edge);
   float split=bed+(f-.5)*39.;
   float edgeToSplit=windrow(split,1.731,pixel);
   float band=(1.-stubble)*smoothstep(.307,.614,parcel);
   vec3 secondary=mix(vec3(.161,.273,.117),vec3(.617,.462,.275),r);
   float cut=smoothstep(-pixel*.5,pixel*.5,split)*band;
   c=mix(c,secondary,cut*yield*.437);
   vec3 verge=vec3(.342,.431,.222);
   c=mix(c,verge,yield*(band*.753*edgeToSplit+.37*shoulder));
   float strips=sin(stripe*3.14159265)*(.031+.039*step(.457,f));
   float drains=windrow((fract(stripe)-.5)*spacing*size,.793,pixel);
   float alley=1.-smoothstep(.03,.133,abs(fract(stripe*.5+.31)-.36));
   float furrow=(.063*alley-.041)*.742;
   float crop=1.+yield*close*(strips+furrow-.196*drains)*(1.-shoulder);
   c*=crop;
   // A field hedge has a sun side, a gap at the gate and a displaced
   // shadow. Use the edge of the neighbouring field as the far side.
   float treeLine=smoothstep(.252,.621,.67*detail+.33*water);
   float high=1.-smoothstep(7.,32.,width);
   float interrupted=mix(.961,.714+.638*clump.g,high);
   float lipWidth=(.789+1.426*treeLine)*interrupted;
   float leaf=lipWidth*(.71+.51*closure);
   float lip=windrow(edge,leaf,pixel);
   vec2 toSun=sun.xz*4.57/max(.261,sun.y);
   vec2 inlay=(.5-abs(local+toSun/span))*span;
   float shade=max(windrow(inlay.x,3.4,pixel+1.43),windrow(inlay.y,3.4,pixel+1.43));
   float side=lengthways.x<lengthways.y?local.y:local.x;
   float gate=fract(k*96.7)*.722-.361;
   float opening=.27+.73*smoothstep(.014,.09,abs(side-gate));
   vec3 leaves=vec3(.113,.211,.083)*(.397+.981*clump.g+.213*water);
   float height=treeLine*opening*closure;
   c*=1.-yield*height*.287*shade*(.31+.69*day);
   c=mix(c,leaves,lip*yield*(.152+.694*height));
   return c;
}
vec3 lakeCrossing(vec3 lake,vec2 p,vec2 r,float width,float d){
   vec2 a=abs(r);
   float gap=min(a.x,a.y);
   if(!fieldAtlas)return mix(lake,vec3(.456,.452,.42),.68*(1.-smoothstep(2.8,11.,gap)));
   float aa=clamp(width,1.613,88.);
   if(gap>=36.)return lake;
   vec3 original=lake;
   bool spine=a.x<a.y;
   float side=spine?r.x:r.y;
   float run=spine?p.y:p.x;
   vec2 fall=3.47*sun.xz/max(.341,sun.y);
   float slope=spine?fall.x:fall.y;
   float shadow=windrow(side+slope,5.63,aa+3.32);
   lake*=1.-shadow*.411*day*(1.-.761*storm);
   float widthwise=windrow(side,5.13,aa+1.31);
   float railing=windrow(gap-4.75,.297,aa);
   float beam=windrow(mod(run+32.,64.)-32.,1.881,aa)*windrow(gap-6.1,1.621,aa);
   vec3 deck=vec3(.319,.322,.311);
   float surface=.85+.15*smoothstep(1400.,8200.,d);
   lake=mix(lake,deck,clamp(surface*widthwise+.71*beam,.0,1.));
   lake+=vec3(.507,.482,.41)*railing;
   return mix(lake,original,smoothstep(26.,36.,gap));
}
`
