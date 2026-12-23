import { streetRibbon } from '../ribbon/paint.js'
import { promenadePaint } from '../downtown/promenade.js'
import { pavingLight } from './light.js'
// Use the district atlas the farm paths and tower foundations already
// sample. The expansion costs no additional material, mesh or sampler.
export const avenueSurface = `
 ${pavingLight}
vec3 crescentData(vec2 town,float slot){
   vec2 texel=(town+32.)*16.+vec2(mod(slot,16.),floor(slot/16.));
   return siteAt((texel+.5)/1024.).gba*255.;
}
${promenadePaint}
${streetRibbon}
// Returns ring offset, secondary road distance, station and the
// width of the secondary road. Negative width means country.
vec4 boulevards(vec2 cell,vec2 r,float d){
   vec2 a=abs(r);
   if((a.x<339.&&a.y<294.)||a.x>709.||a.y>728.||abs(cell.y)>31.)return vec4(500.,500.,0.,-1.);
   float k=step(0.,r.x)+2.*step(0.,r.y);
   vec3 lot=crescentData(cell,233.+k);
   if(lot.b<1.)return vec4(500.,500.,0.,-1.);
   float bend=80.+lot.b;
   vec2 extent=vec2(420.)+lot.rg;
   vec2 end=extent-bend;
   vec2 q=a-end;
   float ring=length(max(q,0.))+min(max(q.x,q.y),0.)-bend;
   float along=a.y;
   if(d<260.||day<.884){
      if(q.x<=0.)along=end.y+bend*1.570796+end.x-a.x;
      else if(q.y>0.)along=end.y+bend*atan(q.y,q.x);
   }
   if(ring<0.){
      vec2 delta=(a-vec2(96.,84.))/vec2(128.,112.);
      vec2 lead=abs(delta-clamp(floor(delta+.5),vec2(0.),vec2(2.)))*vec2(128.,112.);
      vec2 tail=min(vec2(0.),a-vec2(352.,308.));
      float side=sqrt(min(dot(vec2(lead.x,tail.y),vec2(lead.x,tail.y)),dot(vec2(lead.y,tail.x),vec2(lead.y,tail.x))));
      return vec4(ring,side,along,3.515);
   }
   float off=800.;
   if(min(q.x,q.y)<3.){
      vec3 outer=crescentData(cell,(q.x>q.y?237.:241.)+k);
      if(outer.g>1.){
          vec2 rim=q.x>q.y?vec2(a.x-extent.x,a.y):vec2(a.y-extent.y,a.x);
          rim.y-=outer.r+outer.b*256.;
          off=abs(length(rim)-outer.g);
      }
   }
   return vec4(ring,off,along,3.266);
}
float vergeLine(float v,float w,float aa){
   return 1.-smoothstep(w-.26*aa,w+aa,abs(v));
}
float verandah(vec4 avenue,vec2 r){
   return avenue.w>0.?smoothstep(-1.4,6.3,max(abs(r.x)-352.,abs(r.y)-308.)):0.;
}
// The through avenue continues past the downtown grid. The 7.6 m
// metered bays parallel the live lanes on the main axes only.
vec3 approachStreet(vec3 c,vec2 p,vec2 a,float major,float ring,float grain,float width,vec3 tar,float d){
   if(major<3.68||major>11.36||ring<6.63)return c;
   float station=max(a.x,a.y);
   float cap=smoothstep(369.,399.,station)*(1.-smoothstep(666.,680.,station));
   if(cap<.001)return c;
   float bleed=1.-smoothstep(10.62,10.963+width,major);
   float mark=cap*bleed*smoothstep(4.466,4.59+width,major)*smoothstep(6.68,8.05,ring);
   vec3 road=tar*(.912+.112*grain);
   vec3 concrete=vec3(.574,.547,.486)*(.944+.63*grain);
   float open=smoothstep(10.922,14.75,ring)*smoothstep(393.,410.,station)*(1.-smoothstep(653.,661.,station));
   float band=major-4.58-2.873*open;
   if(d<179.){
      float fade=1.-smoothstep(81.,178.,d);
      float tick=abs(mod(station-410.+3.8,7.6)-3.8);
      float rail=vergeLine(major-4.837,.043,width);
      float bar=vergeLine(tick,.052,width);
      float bound=step(4.817,major)*step(major,7.241);
      float finish=max(rail,bar*bound);
      vec2 tile=abs(fract(vec2(station,major)*.64)-.5);
      float score=1.-smoothstep(.005,.031+width*.38,min(tile.x,tile.y));
      float wet=exp(-11.73*abs(major-7.211));
      concrete*=1.-score*.22;
      road*=1.-.261*wet-.143*rainAir.y;
      road=mix(road,vec3(.86,.817,.69),finish*fade*open*(.767+grain));
   }
   float lip=vergeLine(band,.113,width);
   vec3 mixup=mix(road,concrete,smoothstep(-.01,.04+width,band));
   mixup*=1.-vergeLine(band+.239,.083,width)*.435;
   mixup=mix(mixup,concrete*1.173,lip);
   return mix(c,mixup,mark);
}
// Actual kilometres of carriageway on the same surface as the rural
// lanes. Outside the gateway every second street runs up to the ring.
vec3 boulevardGround(vec3 c,vec4 way,vec2 p,vec2 r,float mainDistance,float d,float aa,vec3 tar,float grain,inout float nearest,sampler2D meadow){
   if(way.w<0.)return c;
   vec2 a=abs(r);
   float toTown=max(a.x-352.,a.y-308.);
   float major=min(a.x,a.y);
   // At a curved town entrance the sheared grid can miss the carriageway
   // and put parked cars and a fake crossing in an adjoining garden.
   if(max(a.x,a.y)>371.&&major<170.)major=mainDistance;
   float ring=abs(way.x);
   if(toTown< -2.1)return c;
   float apron=verandah(way,r);
   float width=clamp(aa,.014,.21);
   float crossroad=min(way.y,major);
   float fillet=min(major-4.55,way.y-way.w);
   float radial=ring-4.35;
   float section=4.04-length(min(vec2(radial,fillet)-4.04,vec2(0.)));
   float activeRoad=min(radial,way.y-way.w);
   c=approachStreet(c,p,a,major,ring,grain,width,tar,d);
   // Where a house row ends before the ring road, keep a grassed
   // verge returning to the first garden instead of exposing the field
   // substrate right up to the pavement. Avoid the crossing approaches.
   float station=max(a.x,a.y);
   float sodEdge=major-10.812;
   float lawn=smoothstep(351.,378.,station)*(1.-smoothstep(609.,662.,station));
   lawn*=smoothstep(-.14,.411,sodEdge)*(1.-smoothstep(27.6,35.967,major));
   lawn*=smoothstep(2.04,7.72,activeRoad)*smoothstep(6.88,10.638,ring);
   if(activeRoad>43.&&lawn<=0.)return c;
   float influence=apron*(1.-smoothstep(6.,11.,activeRoad))*(1.-smoothstep(10.1,13.,min(ring,way.y)));
   float approaches=1.-smoothstep(384.,426.,max(a.x,a.y));
   float field=1.-smoothstep(18.,41.,activeRoad);
   float garden=apron*field*smoothstep(6.56+19.*approaches,12.2+33.*approaches,major);
   garden=max(garden,lawn);
   float stipple=noise(p*.313)*.78+.22*hash(floor(p*.17));
   vec3 verge=vec3(.285,.361,.182)*(.81+.21*stipple+grain*.681);
   #ifndef ECONOMY
   if(d<112.&&garden>.014&&section>2.)
   {
      float scatter=noise(p*.429);
      float stripes=smoothstep(.05,.95,abs(sin(activeRoad*1.921+scatter*.421)));
      vec3 grass=groundTex(meadow,p,2.372).rgb;
      vec3 mixGrass=grass*vec3(.866,1.061,.932)+vec3(.034,.043,.023);
      verge=mix(verge,mixGrass,.681*(1.-smoothstep(35.,109.,d)));
      verge*=.731+.349*scatter+.129*stripes;
   }
   #endif
   if(lawn>.003&&d<96.){
     float wear=exp(-3.771*abs(sodEdge-.108));
     float slide=smoothstep(.36,.703,stipple+.625*grain);
     float stripes=.548+.451*sin(major*2.412+stipple*.586);
     vec3 tint=mix(vec3(.929,.973,.868),vec3(1.034,.962,.821),slide);
     verge*=mix(vec3(1.),tint*(.904+.082*stripes-.41*wear),lawn);
     // Dry tops and warm moss break up the green of the clipped grass,
     // particularly in the shadow of a portal or the lee of the hedge.
     float late=autumn(p);
     float bronze=late*(.384+.373*stipple);
     float lean=(.66+.34*stripes)*slide;
     vec3 root=mix(vec3(.356,.336,.182),vec3(.31,.306,.161),lean);
     float fibre=.773+.267*stipple+.136*grain+.062*stripes;
     float density=lawnFibre;
     #ifndef ECONOMY
       if(d<37.){
         float crop=groundTex(meadow,p,1.914).g;
         float blade=groundTex(meadow,p,4.86).r;
         float speck=noise(p*18.2);
         float cut=(1.-smoothstep(13.,37.,d));
         density+=cut*(.652*(crop-.343)+.354*(blade-.281)+.068*(speck-.489));
         fibre+=cut*(.118*(speck-.49)+.173*(crop-.3));
       }
     #endif
     verge=mix(verge*vec3(1.073,.939,1.041),root*fibre,bronze)*density;
     verge*=1.-.31*wear;
     verge=curledLeaves(verge,p,d,stipple,sodEdge-.619);
   }
   c=mix(c,verge,.952*garden);
   if(influence<.003)return c;
   nearest=min(nearest,section+4.28);
   float turn=step(ring,way.y);
   float route=turn>0.?way.z:abs(way.x);
   float offset=turn>0.?ring:way.y;
   float size=turn>0.?4.35:way.w;
   float run=fract(route*.154);
   float rim=1.-smoothstep(.09,.17+width,abs(section));
   float head=abs(offset-size*.479);
   float tyre=exp(-9.34*abs(head-.826));
   vec3 road=tar*(.997-.15*tyre-.186*rainAir.y+.064*grain+.039*stipple);
   road*=1.-.133*exp(-5.27*abs(section+.224));
   vec3 pale=vec3(.936,.911,.803)*clamp(.954+.74*grain,.61,1.);
   if(d<178.){
      float blink=1.-smoothstep(82.,178.,d);
      float longLine=vergeLine(offset,.061,width)*step(.444,run);
      float inside=smoothstep(4.64,5.313,crossroad);
      float curve=vergeLine(radial+.518,.072,width)*inside;
      float stopping=vergeLine(ring-6.471,.123,width)*step(way.y,way.w-.39);
      float crossing=1.-smoothstep(.653,.814+width,abs(ring-8.682));
      float zebra=crossing*vergeLine(fract(crossroad+.5)-.5,.171,width)*step(way.y,way.w-.38);
      float clear=smoothstep(10.34,11.34,turn>0.?crossroad:ring);
      float lines=max(curve,max(zebra,stopping));
      lines=max(lines,longLine*clear*(1.-turn)*.629);
      float chip=1.;
      #ifndef ECONOMY
      if(d<48.&&max(lines,turn*longLine*clear)>.002){
         float wear=noise(p*4.713);
         float chipOut=smoothstep(.69,.877,wear+.217*grain+.116*stipple);
         chip-=.614*chipOut*(1.-smoothstep(18.,48.,d));
      }
      #endif
      road=mix(road,pale,blink*lines*chip);
      road=mix(road,vec3(.996,.709,.296),turn*longLine*clear*blink*chip);
      float onMain=(1.-smoothstep(4.21,4.39,major))*step(major,way.y);
      float seam=step(.371,fract((major+.043)*.87));
      float yellow=vergeLine(major-.15,.065,width)*smoothstep(4.04,4.88,ring);
      vec3 trunk=mix(tar,vec3(.99,.72,.246),yellow*blink);
      trunk=mix(trunk,pale,(seam*crossing+vergeLine(ring-10.547,.121,width))*blink);
      road=mix(road,trunk,onMain);
   }
   vec3 slab=vec3(.566,.556,.508)*(.979+.55*grain+.061*stipple);
   if(d<141.){
       vec2 tile=p*.64;
       vec2 score=.5-abs(fract(tile)-.5);
       float cut=min(score.x,score.y);
       float joint=1.-smoothstep(.002,.014+width*.29,cut);
       float soil=.828+.22*hash(floor(tile));
       slab*=soil-.257*joint;
       #ifndef ECONOMY
       if(d<59.&&section>-.744){
          float fade=1.-smoothstep(31.,59.,d);
          float breakage=noise(p*2.435);
          float limestone=groundTex(meadow,p,1.346).g;
          float sand=(limestone-.351)*.51+.136*(breakage-.5);
          float contact=1.-smoothstep(.0,.046+.023*breakage,cut);
          float polish=1.-smoothstep(.0,.054,abs(cut-.029));
          float spall=smoothstep(.541,.663,breakage+.11*limestone);
          slab*=1.+fade*(sand-.22*contact+.076*polish-.29*spall*contact);
          // A draining skirt gathers dark water and ochre leaves.
          float channel=exp(-5.24*abs(section+.121));
          float gully=smoothstep(.531,.781,breakage*.69+.129+limestone*.37);
          road*=1.-fade*channel*(.317+.35*gully);
          vec2 grid=vec2(p.x+p.y*.372,p.y-p.x*.372)*5.414;
          float pick=hash(floor(grid));
          if(pick>.584&&abs(section+.237)<.534){
             vec2 centre=fract(grid)-.5;
             centre.x+=(pick-.769)*1.286;
             centre.y+=.13*sin(24.*pick);
             vec2 longAxis=vec2(cos(21.*pick),sin(21.*pick));
             vec2 along=vec2(dot(centre,longAxis),dot(centre,vec2(-longAxis.y,longAxis.x)));
             float radius=length(along*vec2(.881,1.64));
             float shape=1.-smoothstep(.156,.22+.12*width,radius+.068*sin(31.*along.x));
             vec3 leaf=mix(vec3(.269,.138,.041),vec3(.762,.453,.173),fract(11.*pick));
             float vein=1.-smoothstep(.006,.028,abs(along.y));
             road=mix(road,leaf*(.819+.267*limestone+.214*vein),shape*(1.-smoothstep(6.,16.,d)));
          }
       }
       #endif
       float pad=1.-smoothstep(.86,1.06,abs(ring-8.684));
       float relief=step(.46,fract(p.x*13.619))*step(.37,fract(p.y*11.337));
       pad*=vergeLine(section-.568,.295,width);
       slab=mix(slab,vec3(.779,.581,.251)*(.83+.22*relief+.12*grain),pad);
   }
   road=mix(road,slab,smoothstep(-.06,width,section));
   float gap=1.-smoothstep(.004,.02+width*.16,abs(fract(route*.817)-.5));
   float scored=1.-.447*gap*(1.-smoothstep(11.,43.,d));
   road=mix(road,slab*1.216*scored,rim);
   road*=1.-.183*vergeLine(section+.084,.097,width);
   road*=1.-.272*vergeLine(section+.195,.071,width);
   road*=1.-.186*vergeLine(section-.226,.026,width);
   float edge=1.-smoothstep(2.94,3.28+width,section);
   return mix(c,road,influence*edge);
}
vec3 boulevardFar(vec3 c,vec4 way,vec2 p,vec2 r,float d,inout vec3 lights){
   if(way.w<0.)return c;
   float nearest=min(abs(way.x)-4.35,way.y-way.w);
   if(nearest>44.)return c;
   float grain=hash(floor(p*.114));
   float fade=verandah(way,r);
   float approaches=1.-smoothstep(384.,426.,max(abs(r.x),abs(r.y)));
   float town=smoothstep(6.56+19.*approaches,12.2+33.*approaches,min(abs(r.x),abs(r.y)));
   float houses=fade*(1.-smoothstep(21.,42.,nearest))*town;
   vec3 ground=vec3(.25,.316,.183)*(.84+.32*grain);
   c=mix(c,ground,.95*houses);
   float quad=smoothstep(3.2,5.81,nearest)*(1.-smoothstep(19.,29.,nearest));
   float spots=step(.37,grain);
   float far=quad*houses*smoothstep(5840.,10764.,d);
   c=mix(c,mix(vec3(.509,.428,.358),vec3(.221,.266,.284),grain),.83*far);
   float light=spots*far*step(.2,hash(floor(p/22.)));
   float asphalt=1.-smoothstep(-1.42,3.294,nearest);
   c=mix(c,vec3(.316,.319,.306)*(.92+.13*grain),asphalt*fade);
   float energy=(1.-smoothstep(.023,.879,day))*(1.-smoothstep(14100.,26600.,d));
   if(energy>.001){
      // At altitude the staggered lamps on both kerbs integrate into
      // a line. Widen the diffusion cone with range and conserve the
      // bright points. Keep the same chainage as the walkable path.
      bool rim=abs(way.x)-4.35<way.y-way.w;
      float route=rim?way.z:abs(way.x);
      float chainage=mod(route+5.613,25.471)-12.7355;
      float width=clamp(.000936*d,1.67,13.89);
      float junction=1.-smoothstep(4.,15.,max(abs(way.x),way.y));
      float shoulder=rim?.302:.206;
      float stripe=exp(-nearest*nearest/(width*width*.883+13.41));
      float filament=exp(-chainage*chainage/(width*width*.63+6.81));
      float direct=(.286+1.579*filament)*stripe*shoulder/(1.+.043*width);
      float adjacent=exp(-.00713*nearest*nearest);
      float halo=(adjacent+.451*filament*stripe)*(.067+.112*junction);
      vec3 gas=vec3(1.,.516,.173);
      vec3 modern=vec3(.699,.843,1.);
      float temp=noise(p*.00411);
      vec3 cityLight=mix(gas,modern,smoothstep(.359,.917,temp+grain*.083));
      float buildings=noise(p*.0093);
      float supply=smoothstep(.072,.77,.37*temp+.413*buildings+.217*grain);
      float edgePower=.193+.763*supply;
      lights+=cityLight*((direct+halo)*fade*edgePower+.23*light)*energy;
   }
   return c;
}
`
