// A yard and all of its wear stay in the building's local frame.
// Resolve the same paving in the full shader and at driving speed.
export const privateSurface = `
vec3 brickDrive(vec2 q,float grain,float pore,float fine, float age, float width){
   // Cut red-brown pavers on a 45-degree bed with a soldier course.
   float edge=abs(q.x)-1.513;
   vec2 cut=edge>0.?vec2(q.y,edge):mat2(.707107,-.707107,.707107,.707107)*q;
   vec2 dim=edge>0.?vec2(.099,.239):vec2(.217,.103);
   float row=floor(cut.y/dim.y);
   cut.x+=.5*dim.x*mod(row,2.);
   vec2 index=floor(cut/dim);
   vec2 face=abs(mod(cut+dim*.5,dim)-dim*.5);
   float stone=hash(index+float(age*13.854));
   float crack=min(min(face.x,face.y)+.009*pore,abs(edge));
   float sharp=1.-smoothstep(.037,.092,width);
   float gasket=enamel(abs(crack),.004,width);
   float bevel=enamel(abs(crack),.011,width);
   float joints=(.119*bevel-.551*gasket)*sharp;
   vec3 paver=mix(vec3(.359,.283,.237),vec3(.608,.382,.251),.72*age+.34);
   paver=mix(paver,paver*vec3(.765,.768,.741),smoothstep(-width,width,edge));
   paver*=.956+.57*grain+.43*pore*fine+((stone-.49)*.296+joints)*sharp;
   return paver;
}
vec3 drivewayBed(LotHit b,vec2 p,float d,float age,float width,float grain,float pore,float close,float rain){
   int material=(b.flags>>3)&3;
   vec2 q=b.ramp;
   float fade=1.-smoothstep(.047,.163,width);
   float along=q.y;
   float crackle=noise(p*1.94+age*5.86);
   float tyre=abs(abs(q.x+.094*(crackle-.5))-.815);
   float roll=1.-smoothstep(.051,.254+.118*age,tyre);
   float deep=.411+.47*noise(p*.724);
   vec3 c=vec3(0.);
   if(material==0){
     // Saw joints and alternating poured slabs. Darken the shoulders
     // where the tyres never quite reach the lip.
     float pitch=1.772+age*1.421;
     float line=abs(mod(along+pitch*.5,pitch)-pitch*.5);
     if((b.key&1)==1)line=min(line,abs(q.x));
     float castAge=hash(vec2(floor(along/pitch),age));
     float dirt=exp(-9.2*line);
     float kerf=enamel(line,.009,width);
     float lip=enamel(line,.023,width);
     c=mix(vec3(.516,.492,.446),vec3(.669,.637,.559),.58*age+.34*castAge);
     c*=.959+.323*grain+close*(.577*pore+.127*(crackle-.447));
     c*=1.+fade*(.118*lip-.723*kerf)-close*(.164*dirt+.163*roll*deep);
   }else if(material==1){
     // Asphalt, partly re-sealed along one wheel track.
     float seam=abs(q.x+.917-1.82*step(.486,age)+.065*crackle-.304*deep);
     float strip=1.-smoothstep(.08,.74,seam);
     float seal=enamel(seam,.016,width);
     c=mix(vec3(.226,.227,.221),vec3(.339,.331,.308),age);
     c*=1.+.52*grain+(.128*(crackle-.542)+.713*pore-.142*strip-.147*roll-.344*seal)*close;
   }else if(material==2){
     c=brickDrive(q,grain,pore,close,age,width);
     c*=1.-.137*roll*deep*close;
   }else{
     // Compact the pale aggregate. Let blades come back along the
     // raised centre of an infrequently used gravel strip.
     float soft=1.-smoothstep(.079,.479,abs(q.x)+.354*(crackle-.56)+.46*pore);
     c=mix(vec3(.407,.35,.291),vec3(.631,.565,.466),age);
     c*=1.+.322*grain+close*(1.142*pore-.211*roll+.159*(deep-.523));
     c=mix(c,vec3(.244,.291,.12)*(.943+.914*grain),soft*close*smoothstep(.354,.664,deep-.337*age));
   }
   float cut=abs(b.hard);
   c*=1.-.22*exp(-6.99*cut)*close;
   if(close>0.){
     float side=abs(q.x);
     float nearWall=along-1.733-2.47*age;
     float oil=dot(vec2(side,nearWall*.69),vec2(side,nearWall*.69));
     float stain=(1.-smoothstep(.011,.366,oil+.398*(crackle-.591)+.27*pore))*smoothstep(.51,.82,age);
     c*=1.-(.136*exp(-.26*oil)+.328*stain)*close;
     #ifndef ECONOMY
     if(d<39.)c=curledLeaves(c,p,d,.511*deep+.164,cut);
     #endif
   }
   return c*(1.-rainAir.y*(.117+.184*deep))+vec3(.137,.153,.188)*rain*deep;
}

// Ground cut to a few centimetres. Use real plant litter at blade
// scale, where a 6 m repeat of the seed map would read as flat turf.
vec3 lawnMix(vec3 c,vec2 p,float season,float d,float close,float seed,float film,float damp,float wall,float drive){
   float dry=noise(p*.412+vec2(4.33,1.415));
   vec3 straw=vec3(.425,.383,.157);
   float neck=smoothstep(.494,.882,dry+.23*film-.074*damp);
   c=mix(c,straw,neck*(.289+.272*seed));
   vec3 pale=vec3(.414,.328,.132)+vec3(.037,.016,.015)*seed;
   c=mix(c,mix(c*vec3(1.158,.959,.874),pale,.634*dry+.267*damp),season*.783);
   if(close>0.&&d<51.){
     vec3 grain=groundTex(grass_ground,p,2.437).rgb;
     float grass=dot(grain-vec3(.377,.352,.231),vec3(1.495,2.119,.536));
     float blade=macadam(uvw+mod(eye.xz,64.),83.625);
     float spray=macadam(uvw+mod(eye.xz,64.),37.25);
     float broken=smoothstep(.456,.774,.64*spray+.44*blade+.237*grass);
     float head=1.-smoothstep(.009,.033,length(fwidth(uvw)));
     c*=1.+clamp(grass,-.487,.702)*close*.731;
     c+=vec3(.096,.102,.061)*(broken-.434)*head;
     c*=lawnFibre*(1.+.187*(spray-.5)*close+.081*(blade-.48)*head);
     c*=1.-.141*exp(-5.22*abs(drive))-.061*exp(-2.33*abs(wall-.54));
     #ifndef ECONOMY
     // Scattered leaves gather on the leeward side of a wall.
     float litter=min(1.19-.957*season,min(drive+.582,wall+.138));
     c=curledLeaves(c,p,d,.142+.41*damp+.247*season,litter);
     #endif
   }
   return c;
}

vec3 privateGround(vec3 original,vec2 p,float h,float d,float grain,float dist,vec3 normal,vec3 view){
   if(d>1597.||dist<4.531)return original;
   LotHit b=lotHit();
   if(b.key<0||min(b.base,b.hard)>2.172)return original;
   float width=clamp(length(fwidth(uvw))*.531,.009,1.2);
   float age=hash(vec2(float(b.key),859.61));
   float close=(1.-smoothstep(19.,73.,d))*(1.-smoothstep(.081,.215,width));
   float nearField=1.-smoothstep(66.,249.,d);
   float damp=noise(p*.152);
   float film=0.;
   float pore=0.;
   if(close>.0){
      float stone=groundTex(gravel_road,p,1.946).r;
      float grit=macadam(uvw+mod(eye.xz,64.),26.125);
      pore=stone-.426+.199*(grit-.5);
      film=noise(p*.72+12.863)-.474;
   }
   float farm=1.-smoothstep(.389,1.928,b.base+.347*(damp-.5)+.25*film);
   vec2 q=abs(b.p)-b.extent;
   float wall=max(q.x,q.y);
   float front=b.p.y-b.extent.y;
   // Each lawn has a different seed mix. Alternate the roller direction
   // across adjacent plots, with the driest strip against the foundation.
   vec3 green=mix(vec3(.247,.322,.142),vec3(.379,.413,.183),.668*age+.36*damp);
   float band=(b.key&1)==1?b.p.y:b.p.x;
   float mower=sin(3.361*band+.092*b.p.y);
   float mow=.046*nearField*smoothstep(-.56,.641,mower);
   green*=.929+.923*grain+.121*film+.149*(damp-.5)+mow;
   green=lawnMix(green,p,autumn(p),d,close,age,film,damp,wall,b.hard);
   green*=1.-storm*.085;
   if((b.flags&128)!=0&&q.x<1.62&&front>-.22){
     float glass=1.-smoothstep(-.231,1.47,q.x);
     float chip=.161*film+.632*pore;
     vec3 concrete=vec3(.426,.41,.386)*(.954+.614*grain+chip*close+.19*age-.189*rainAir.y);
     green=mix(green,concrete,glass);
   }
   float wash=wall-.212-.264*age-.169*film;
   float stone=1.-smoothstep(-.133,.176,wash);
   green=mix(green,vec3(.323,.281,.211)*(1.+pore*1.12+grain),stone*nearField);
   green=mix(green,vec3(.811,.865,.913)*(.94+.17*grain),frost(h)*.95);
   // Adapt the crossover to the curved pavement. Retain continuous
   // footway slabs and replace only the high kerb at the opening.
   float radius=laneHit.x+1.375;
   float edge=dist-(radius<=dist+.005?7.637:walkStation.y>-.019?7.814:4.568);
   float fade=1.-smoothstep(857.,1597.,d);
   float border=smoothstep(-.089-.37*width,.17+.47*width,edge);
   float rain=rainAir.y*pow(1.-abs(clamp(dot(view,normal),-1.,1.)),5.)*day;
   vec3 c=mix(original,green,farm*border);
   if((b.flags&7)!=0&&b.hard<.228+width*.73){
     vec3 paving=drivewayBed(b,p,d,age,width,grain,pore,close,rain);
     float cut=b.hard+(.049*pore+.027*film)*close;
     float ink=1.-smoothstep(-.011-.48*width,.012+.64*width,cut);
     float sides=abs(cut);
     float joint=enamel(sides,.018,width);
     float grit=enamel(abs(cut-.054),.056,width);
     float track=abs(abs(b.ramp.x)-.815);
     float dark=(1.-smoothstep(.058,.328,track))*nearField;
     float ramp=smoothstep(4.55,4.741,dist)*(1.-smoothstep(4.77,5.327,dist));
     float street=smoothstep(4.56,4.84,dist);
     c=mix(c,paving,max(street*border,.69*ramp)*ink);
     c*=1.-(.197*grit+.301*joint)*close*street*(border+.73*ramp)-.112*dark*ink*street*(1.-border);
     c*=1.-.159*nearField*exp(-11.5*abs(edge))*ink*step(5.92,dist);
   }
   float contact=exp(-3.77*max(wall,0.));
   c*=1.-(.324*contact+.263*exp(-.689*max(wall,0.)))*border*(.443+.557*nearField);
   return mix(original,c,fade);
}
`
