import * as T from 'three'

// Durable white lettering used on the landing-side faces of the walls.
// North and south face opposite ways. The sector increases to the east
// in both, so the south end reads right to left along the circumference.
export function stencil() {
  const plate = document.createElement('canvas')
  const w = 192
  plate.width = plate.height = w * 4
  const pen = plate.getContext('2d')
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, w * 4, w * 4)
  pen.fillStyle = '#fff'
  pen.textAlign = 'center'
  const signs = [
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    'N',
    'S',
    'MERIDIAN',
    'NORTH',
    'SOUTH',
    'SECTOR',
  ]
  signs.forEach((sign, i) => {
    pen.save()
    pen.translate(w * ((i % 4) + 0.5), w * (3.5 - Math.floor(i / 4)))
    pen.font =
      i === 12
        ? 'bold 78px Arial, sans-serif'
        : i > 12
          ? 'bold 105px Arial, sans-serif'
          : 'bold 183px Arial, sans-serif'
    const ref = pen.measureText(sign)
    const up = ref.actualBoundingBoxAscent || 121
    const down = ref.actualBoundingBoxDescent || 2
    const width = ref.width
    const f = i > 11 ? 1.09 : 0.978
    pen.scale((144 * f) / width, 149 / (up + down))
    pen.fillText(sign, 0, (up - down) * 0.5)
    pen.restore()
  })
  const map = new T.CanvasTexture(plate)
  map.anisotropy = 2
  return map
}

export const panelFinish = `
uniform sampler2D cladding,stencil,biomes,uplight;
uniform highp sampler3D cloudNoise;
const float pitch=C/1024.;
float lineAt(float cycles,float width){
  return panes(cycles+.5,width*.5);
}
float slot(float offset,float extent,float aa){
  return 1.-smoothstep(extent-aa,extent+aa,abs(offset));
}
float numeral(float symbol,vec2 q,float level){
  vec2 uv=vec2(mod(symbol,4.),floor(.25*symbol));
  return textureLod(stencil,.25*(uv+clamp(q+.5,.036,.964)),level).r;
}
float marking(vec2 p,float id,float direction,float px){
  float place=floor(p.x+.5);
  float digit=place< -1.5?(direction<0.?11.:10.):
      mod(floor(id*pow(10.,min(.0,place-1.))),10.);
  float level=clamp(log2(192.*px),.0,4.7);
  vec2 v=vec2(p.x-place,p.y*.762);
  float mask=numeral(digit,v,level);
  return mask*step(-2.,place)*step(place,1.)*(1.-smoothstep(.04,.179,px));
}
vec3 clad(vec2 q,vec3 ray,float angle,float distance,float facing){
  // A real size repeating normal and cavity field. Change pigment and
  // weathering over much larger areas than one repeated material sample.
  vec2 st=q/vec2(C/4096.,20.48);
  float fade=1.-smoothstep(258.,1372.,distance);
  vec3 n=texture2D(cladding,st).rgb;
  vec2 v=n.rg*2.-1.;
  float axial=sqrt(max(.004,1.-dot(v,v)));
  vec2 tangent=vec2(cos(angle),sin(angle));
  vec3 normal=vec3(tangent*v.x+vec2(-tangent.y,tangent.x)*v.y,axial*facing);
  float sunlight=dot(sun,normal);
  float incident=.416+.584*max(.0,sunlight)+.213*max(.0,-sunlight);
  float base=.416+.584*max(.0,facing*sun.z)+.213*max(.0,-facing*sun.z);
  float r=max(.0,dot(reflect(ray,normal),sun));
  float coat=pow(r,39.)*.34+pow(r,6.)*.21;
  vec2 cells=vec2((q.x+C*.5)/(C/12288.),q.y/5.12);
  float chip=hash(vec2(mod(floor(cells.x),12288.),floor(cells.y)));
  float wear=.028*noise(q*vec2(.875,.042))+.032*noise(q*.837);
  float value=n.b*(1.249+.151*chip)+wear;
  vec3 reflectance=vec3(.813,.915,1.)*coat*(.24+.76*day);
  return mix(vec3(1.),value*(mix(1.,incident/base,.891)+reflectance),fade);
}
// Thin white strips, shadowed joints and small windows. The apparent
// distance between the bays is measured on the arc of each deck.
vec3 concourse(vec3 c,float station,float altitude,float px,float tint){
  float band=.5+altitude/5.12;
  float blind=lineAt(altitude/5.12,.126);
  float gap=lineAt(station*16.,.12);
  float longRow=lineAt(band,.667);
  float sill=lineAt(band-.365,.078);
  float support=lineAt(station*4.,.065);
  float a=fract(station*16.);
  vec2 floorId=floor(vec2(station*16.,altitude/5.12));
  float occupation=hash(vec2(mod(floorId.x,16384.),floorId.y+1.2));
  float b=fract(band+.5);
  float litPane=step(.323,occupation)*mix(.391,1.,occupation);
  float desk=step(.2,hash(floorId+.159))*smoothstep(.22,.33,b+step(.31,a)*.1);
  litPane*=.72+.28*desk;
  float strength=mix(.434,litPane,1.-smoothstep(.273,2.8,px));
  vec3 window=vec3(.018,.046,.063)+vec3(.109,.148,.184)*day;
  vec3 warm=mix(vec3(1.,.713,.37),vec3(.597,.865,1.),tint);
  window+=warm*strength*(.854-.406*day);
  window+=vec3(.125,.116,.088)*sill;
  float aperture=longRow*(1.-gap)*(1.-support);
  c*=.538+.421*support-.164*blind;
  c=mix(c,window,aperture);
  c+=sill*vec3(.236,.242,.216)*(.14+.86*day);
  return c;
}
`

// The girders are measured in metres. Spoke seams run up the station
// while the two collars and the sea wall follow circumferential decks.
export const architecture = `
vec3 frameFinish(vec3 glass,vec3 ray,float dist,float r,float angle,float spokes,float bars){
  vec2 q=vec2((angle+1.57079632679)*R,(1.-r)*R);
  float x=q.x,h=q.y;
  float px=max(.003,.74*max(fwidth(x)*max(.12,r),fwidth(h)));
  float seam=abs(spokes)*R;
  float drum=R-h;
  float feed=band(seam,81.);
  float hub=band(drum,2070.);
  float crown=band(h-855.,435.);
  float mid=band(h-4650.,147.);
  float upper=band(h-4305.,30.)+band(drum-2325.,45.);
  float side=band(seam-141.,16.5);
  vec2 metal=q;
  float orientation=-sign(ray.z);
  float station=x/pitch;
  float panel=fract(station+.5)-.5;
  float strength=clamp(feed+crown+mid+hub+upper+side,.0,1.);
  // Ground side. The buried apron stops 154 metres above mean sea
  // level on open water. In high country the retaining structure is taller.
  float top=154.;
  if(h<500.){
    float raw=elevation(vec2(x,sign(eye.z+ray.z*dist)*49990.)).x;
    top=max(154.,max(.0,raw)+43.);
  }
  float base=1.-smoothstep(top-px,top+px,h);
  float outer=band(h-top+4.,4.7);
  float border=band(h-top-3.,1.13);
  float shell=clamp(strength+base+border,0.,1.);
  float radial=band(seam-64.,9.)+band(seam-36.,3.4)+band(seam,16.);
  float harmonic=band(h-438.,6.)+band(h-1268.,8.)+band(h-4523.,4.)+band(h-4774.,2.85);
  float lightBelt=band(h-913.,27.)+band(h-4619.,18.)+band(drum-1924.,29.4);
  float stripe=band(h-929.,4.46)+band(h-4684.,5.34)+band(h-537.,13.)+band(seam-52.,1.85);
  float margin=band(h-469.,22.)+band(h-1211.,52.)+band(h-4723.,9.3)+band(drum-2050.,17.);
  float scallop=lineAt(h/164.,.018);
  float braces=lineAt(station,.132);
  float skirt=band(h-top+17.8,6.85);
  float flange=lineAt(h/40.96,.016);
  float cable=lineAt(station*4.,.039);
  float core=lineAt(station,.015);
  float vent=lineAt((h-11.)/163.84,.201)*lineAt(station-.5,.687);
  float dark=lineAt(station*2.,.318)*lineAt(h/81.92,.612);
  float seamX=lineAt(station*4.,.0078);
  float floorStrip=lineAt((h-2.68)/40.96,.018);
  float catwalk=lineAt((h-37.33)/40.96,.135);
  float slat=lineAt(h/.51,.56);
  float join=lineAt(h/10.24,.023);
  float beacon=band(h-896.,2.76)+band(h-4659.,2.69)+band(h-top+2.,.764);
  float raking=1.-smoothstep(1100.,4100.,dist);
  float sidelamp=lineAt(station*2.,.086)*lineAt((h-38.)/40.96,.009);
  // Shadows at the foot of the interleaved flanges. Derivatives are
  // applied to continuous values so the thin joins do not strobe.
  float shank=lineAt(station,.169)-braces;
  float support=lineAt(station*2.,.142);
  float lamps=lineAt(station*2.,.37);
  float amber=lineAt(station*.25,.676);
  float span=lineAt(station*.125,.371);
  float slits=lineAt(station*8.,.109);
  float split=lineAt(station*4.,.377);
  float cableShade=lineAt(station*4.+.027,.042);
  float glassSlot=band(seam,10.)+lightBelt+base*skirt;
  vec3 fw=vec3(.708,.746,.729);
  vec3 zinc=vec3(.31,.413,.462);
  vec3 paint=mix(vec3(.169,.225,.273),fw,.47+.128*cos(128.*angle)*smoothstep(.15,.5,r)+.068*sign(spokes));
  vec3 warm=vec3(.671,.313,.15);
  if(shell+bars>.0001){
    float swath=mod(floor(station*4.),4096.);
    float t=hash(vec2(swath,floor(h/10.24)));
    float m=hash(vec2(floor(swath*.25),floor(h/40.96)));
    float tide=exp(-abs(h)*.192);
    float angleToEye=angle-eye.x/R+1.57079632679;
    if(h<top+5.2){
      paint=mix(zinc,fw,.691-.131*dark-.177*cable+.231*braces);
      paint*=1.-.264*tide-.181*smoothstep(-5.,4.,17.-h);
      paint=mix(paint,vec3(.209,.334,.377),.91*lineAt((h-4.7)/40.96,.137));
      paint=mix(paint,warm,clamp(floorStrip+outer*.641+border,0.,1.));
      paint*=1.-.672*core-.138*shank-.141*cableShade-.177*catwalk;
    }else{
      float channel=clamp(.681*radial+.82*margin+.29*stripe+.416*harmonic,.0,1.);
      paint=mix(paint,zinc,channel);
      paint=mix(paint,warm,clamp(.877*stripe+.614*harmonic*span,.0,1.));
      float cut=clamp(.449*support*scallop+.369*side+.26*margin+.327*upper,0.,.742);
      paint*=1.-cut;
      paint+=vec3(.117,.093,.058)*span*split;
    }
    float ribs=clamp(.426*flange+.324*seamX+.182*join+.116*cable,.0,.665);
    paint*=1.-ribs;
    paint*=1.+(t-.5)*.112*(1.-smoothstep(1.49,22.,px))+(m-.5)*.132*(1.-smoothstep(11.,54.,px));
    paint*=1.-clamp(vent*(.239+.53*slat),.0,.921);
    if(dist<1372.)paint*=clad(metal,ray,angleToEye,dist,orientation);
    // A high-contrast sector marking at a constant physical size.
    float markX=orientation*(panel+.26)*pitch;
    float markY=mod(h,40.96)-18.4;
    float deckMark=mod(floor(h/40.96),11.);
    bool zone=(h<160.?deckMark==2.:deckMark==3.)&&mod(floor(station+.5),2.)<.5;
    if(zone&&abs(markX)<14.&&abs(markY)<7.7&&dist<1130.&&vent<.143&&px<1.7){
      float id=mod(floor(station+.5),1024.);
      float index=floor(id/2.);
      vec2 pos=vec2(markX/5.69-.5,markY/5.69);
      float line1=abs(markY-5.81)<1.81?numeral(12.,vec2((markX+3.59)/17.,(markY-5.81)/2.16),clamp(log2(73.*px),.0,5.)):0.;
      float value=marking(pos,index,orientation,px/5.69);
      float plate=slot(markX,12.52,px)*slot(markY-.928,6.336,px);
      float print=clamp(value+line1,.0,1.);
      paint=mix(paint,paint*vec3(.248,.368,.434),plate*.94);
      paint=mix(paint,vec3(.863,.859,.772),print*plate*.823);
    }
    float relief=clamp(.453+.194*max(.0,sun.z*orientation)+.114*raking+.201*(1.-abs(ray.z)),.0,1.);
    vec3 material=lit(paint*(relief+.194));
    if(dist<175.)material*=direct(vPos);
    float corona=max(.0,dot(ray,sun));
    material+=vec3(.078,.057,.034)*day*pow(corona,8.);
    float contact=clamp(glassSlot+catwalk*.969,.0,1.);
    if(contact>.002)material=mix(material,concourse(material,station,h,px,amber),contact);
    // Alternating colour on the evacuation routes, and slow lights
    // moving along the cargo line on each girder.
    vec3 goldLamp=vec3(1.08,.712,.341),whiteLamp=vec3(.692,.918,1.08);
    vec3 led=mix(whiteLamp,goldLamp,amber);
    float location=station*.03125-clock*.01571;
    float loco=lineAt(location,.023);
    float heading=lineAt(location-.011,.0021);
    float run=band(h-897.2,2.177)+band(h-4659.,1.691);
    material+=led*(.719*sidelamp+.314*lightBelt*slits+.131*catwalk*lamps);
    material+=vec3(1.,.337,.081)*beacon*lamps*.97;
    material+=run*(1.061*heading+vec3(.412,.684,.771)*loco*slits);
    float warning=step(.718,sin(clock*2.381+floor(station*.5)*3.14159));
    material+=warning*vec3(.917,.128,.054)*band(h-top+.78,.433)*core;
    material+=vec3(.983,.856,.621)*.536*band(h-top+8.,.536)*split;
    float dull=1.-.47*bars*(1.-shell);
    glass=mix(glass,material,clamp(shell+bars,0.,1.))*dull;
  }
  return glass;
}
`

export const architecturalSkin = panelFinish + architecture
export const architecturalGlass = `

 // A layer of light returns from the fields onto the inner glass.
 // Frost on the outside of the panes follows the pressure wall,
 // independently of the much nearer moving weather.
 vec2 polarCap=vec2(cos(a),sin(a))*r;
 float frost=.681*noise(7.1*polarCap-.319)+.22*noise(22.*polarCap+.913)+.099*noise(62.*polarCap);
 float coating=(1.-observatory)*smoothstep(.001,.25,abs(ray.z));
 float crownFrost=(.389+.724*frost)*coating;
 float grazing=1.-abs(ray.z);
 float frostLight=smoothstep(.173,.812,frost);
 vec3 bounced=mix(vec3(.378,.515,.616),vec3(.807,.653,.534),gold*gold);
 float returnLight=.061+.108*(1.-smoothstep(.321,.973,r))+.101*frostLight+.058*grazing*grazing;
 glass=mix(glass,bounced,returnLight*coating*day*(1.-.68*storm));
 glass+=day*vec3(.112,.112,.106)*crownFrost*(.641+.371*(1.-frost));

 // Project what is actually opposite the window into its inner face.
 // Offsetting the normal by a few hundredths of a degree separates
 // neighbouring panes without displacing the rear trusses or the sky.
 vec2 k=ray.xy+.00079*sharp*glint*vec2(1.,-.52);
 float A2=max(.000001,dot(k,k)),B2=dot(p,k);
 float nearGlass=1.-smoothstep(1764.,15722.,dist);
 float backSpan=R*(sqrt(max(.0,B2*B2+A2*(1.-r*r)))-B2)/A2;
 vec2 onLand=p+k*(backSpan/R);
 float coast=atan(onLand.x,-onLand.y)+eye.x/R;
 float backZ=sign(ray.z)*50000.-backSpan*ray.z;
 vec2 reverse=vec2(coast*.159154943,backZ*.00001);
 float landBounce=(1.-smoothstep(48610.,50100.,abs(backZ)))*(1.-smoothstep(33140.,69963.,backSpan));
 vec3 shore=textureLod(biomes,vec2(.5)+reverse*vec2(1.,-1.),mix(.51,2.47,smoothstep(1500.,24000.,backSpan))).rgb;
 float lamps=textureLod(uplight,reverse+.5+.5/2048.,.0).r;
 vec2 coastHeight=textureLod(height,reverse+.5+.5/2048.,.0).rg;
 float waterline=dot(coastHeight,vec2(1020.,255./64.))-256.;
 shore=mix(vec3(.148,.265,.337),shore,smoothstep(-1.614,3.776,waterline));
 float transmitted=exp(-.000032*backSpan);
 float density=smoothstep(.087,.693,crownFrost)*.151;
 float aerosol=1.-transmitted;
 vec3 coldSky=vec3(.238,.406,.579)*(.831+.36*frostLight);
 vec3 returnSky=(mix(shore,coldSky,aerosol)+.11*frostLight)*day;
 vec2 ward=vec2(C,100000.)*reverse;
 float roofLight=noise(ward*.0341)*noise(ward*.0573);
 float roadLight=smoothstep(.316,.639,roofLight)+.071;
 vec3 streetTint=mix(vec3(.974,.567,.263),vec3(.65,.903,1.),smoothstep(.409,.891,noise(ward*.0033)));
 vec3 streets=streetTint*(.657+1.156*transmitted)*lamps*lamps*roadLight;
 returnSky+=streets*(1.-day);
 float fresnel=.083+.281*grazing*grazing+density;
 glass=mix(glass,returnSky,landBounce*fresnel*(1.-.961*observatory)*nearGlass);

 // The deep braces stand proud of the cold inner face. A broad
 // penumbra runs across the film of condensed water behind them.
 vec2 incident=sun.xy/max(.39,abs(sun.z));
 vec2 atWall=p+(.00812*incident);
 float hitAng=atan(atWall.y,atWall.x)+phi;
 float hitRing=length(atWall);
 float hit=.125*hitRing*sin(8.*hitAng);
 float blocker=1.-smoothstep(.0031,.0173,abs(hit));
 blocker+=1.-smoothstep(.0071,.023,abs(hitRing-.69));
 blocker+=1.-smoothstep(.026,.038,abs(hitRing-.943));
 float wipe=clamp(blocker,.0,1.)*day*(1.-observatory)*smoothstep(.181,.34,r);
 glass*=1.-.394*wipe;
 // Triangulated rear truss, set 197 m behind the inner glazing.
 // It shifts against the front surface as the viewer moves past.
 vec2 rear=vec2(ba*40.74366543,br*48.);
 float zig=abs(fract(rear.x*.5)-.5)*2.;
 float lattice=panes(rear.y*.5-zig,.017);
 float backGrid=panes(rear.x,.019)+panes(rear.y,.019);
 float reinforcement=clamp(backGrid+.94*lattice*band(bk,.0213)*smoothstep(.15,.28,br),.0,1.);
 float sight=1.-observatory;
 vec3 backing=mix(vec3(.085,.145,.181),vec3(.307,.389,.436),.44+.17*zig);
 glass=mix(glass,lit(backing),clamp(backWall+reinforcement*.382*sight,0.,1.));
 // The vertical and horizontal joints line up with the edge of each
 // glazing panel. Fine seals appear in front of the deep structure.
 float subgrid=panes(a*162.9746617,.0067)+panes(r*144.,.005);
 float trim=panes(a*20.37183272,.0143)+panes(r*24.,.0091);
 float bar=clamp(grid*.691+subgrid*.574*sight,0.,1.);
 float rim=clamp(grid-trim,.0,1.);
 glass*=1.-bar*(.527-.164*crownFrost);
 glass+=vec3(.099,.131,.147)*rim*day;
 glass*=mix(.98,1.14,day);
 bar*=.343;
`

// Both sides of the rim sit in the same moving air as the ground.
// The thick collars eclipse the axial strip light. Its long source
// leaves an extended penumbra behind the braces on the outer glass.
export const windowHaze = `


 // Diffuse aluminium returns from a swept side of each collar.
 // Keep the splines continuous when the angle wraps through pi.
 vec2 outwards=p/max(.00001,r);
 vec2 tangent=vec2(-outwards.y,outwards.x)*sign(cos(8.*a));
 float face=dot(tangent,sun.xy);
 float shelf=dot(outwards,sun.xy);
 float crown=band(spokes,.0054);
 float bandLight=band(spokes-.00456,.00088)*max(.0,face)+band(spokes+.00456,.00088)*max(.0,-face);
 float skim=band(r-.6811,.00133)*max(.0,-shelf)+band(r-.699,.00136)*max(.0,shelf);
 float amber=band(r-.6896,.00146)+band(r-.926,.00162)+band(r-.966,.00094);
 vec3 metalLight=vec3(.637,.521,.372)*(skim+.941*bandLight);
 metalLight+=vec3(.484,.162,.043)*amber*(.572+.427*shelf);
 metalLight*=day*(1.-.73*storm)*smoothstep(.142,.39,r);
 cap+=metalLight;
 cap*=1.-.148*crown;
 // The load is carried by cables standing 74 m inboard of the panes.
 // Their stays return to the main rib on 512 m centres. Use a second
 // ray/plane intersection so that they move against the glass.
 const float girderHeight=74.;
 vec2 truss=p-ray.xy*(girderHeight/(R*max(.003,abs(ray.z))));
 float tRad=length(truss)*R;
 float tAng=atan(truss.y,truss.x)+phi;
 float lateral=tRad*abs(mod(tAng+.19634954085,.3926990817)-.19634954085);
 float bottom=2070.,upperRing=10356.;
 float span=clamp((tRad-bottom)/(upperRing-bottom),.0,1.);
 float yoke=clamp((tRad-upperRing)/(13703.-upperRing),.0,1.);
 float curve=4.*span*(1.-span)*(522.+312.*span)+1367.*yoke*(1.-yoke);
 float wire=lateral-107.-curve;
 float hangerExtent=smoothstep(bottom-26.,bottom+54.,tRad)*(1.-smoothstep(13660.,13760.,tRad));
 hangerExtent*=smoothstep(76.,211.,dist*abs(ray.z));
 float mainStay=band(wire,8.41)+band(wire+23.,4.15);
 float rope=lineAt((tRad-99.)/512.,.0083);
 float stay=rope*smoothstep(89.,96.,lateral)*(1.-smoothstep(-7.,1.,wire));
 float gusset=band(wire+14.,19.)*lineAt((tRad-99.)/512.,.068);
 float post=clamp(mainStay+.96*stay+.96*gusset,.0,1.);
 vec2 web=vec2(band(lateral-85.,12.2),band(lateral-95.,1.977));
 vec3 iron=mix(vec3(.021,.037,.052),vec3(.158,.203,.236),day);
 float sideLight=.541+.453*dot(vec2(-sin(tAng-phi),cos(tAng-phi)),sun.xy);
 float polished=band(wire-6.,1.37)+web.y;
 iron+=day*vec3(.876,.639,.351)*polished*(.411+.54*sideLight);
 iron+=(.32+.68*day)*vec3(.884,.412,.139)*gusset*.699;
 iron+=vec3(1.,.417,.203)*(1.-day)*rope*band(wire,15.56);
 cap=mix(cap,iron,hangerExtent*clamp(post+web.x,.0,1.));
 float reach=smoothstep(1860.,18240.,dist);
 float clear=day*(1.-smoothstep(.13,.811,storm));
 float dry=1.-smoothstep(.16,.95,storm);
 float toward=dot(ray,sun);
 float along=clamp(.694+.361*toward,.0,1.);
 float rib=band(spokes,.00568);
 float arch=band(r-.691,.0087)+band(r-.943,.0117)+band(r-.155,.0033);
 float umbra=band(bk,.0076)+band(br-.695,.0127)+band(br-.948,.0251);
 float shade=clamp(.612*umbra+.713*rib+.469*arch,.0,1.);
 vec3 steel=vec3(.036,.046,.063);
 vec3 film=mix(cap,cap*.687+steel*shade,clear*reach*shade);
 vec3 haze=atmos(film,vPos);
 // Give the lattice a readable silhouette even far down the barrel.
 // Integrated line coverage suppresses subpixel flicker in flight.
 float latticeWeight=clamp(shade+.28*bar,.0,1.)*smoothstep(.084,.221,r);
 float aperture=smoothstep(.0,.29,.996-r);
 float ringShadow=exp(-abs(r-.694)*92.)+.752*exp(-abs(r-.945)*66.);
 float occlusion=clamp(.689*latticeWeight+.142*ringShadow+.189*backWall,.0,1.);
 float visibility=exp(-dist*.0000108)*reach;
 float veil=visibility*clear;
 float wash=.069+.153*frostLight+.087*pow(clamp(1.+toward,.0,1.),3.);
 vec3 skyReflection=mix(air(ray),bounced,.167);
 haze=mix(haze,skyReflection,day*coating*wash*(.052+.948*smoothstep(1160.,9036.,dist)));
 haze*=1.-mix(.087,.153,smoothstep(25000.,53500.,dist))*veil*occlusion;
 haze+=vec3(.072,.112,.137)*aperture*veil*(1.-latticeWeight);
 float glow=exp(-r*6.85)*reach*clear*(.64+.38*along);
 float bloom=exp(-r*r*7.)*aperture;
 haze+=vec3(1.,.761,.481)*(glow*.661+bloom*.132*veil)*(1.-.604*occlusion);
 // At night, retain the colour and parallax of the lit concourses.
 float clubs=band(r-.93913,.00187)+band(r-.69207,.00121)+band(r-.12827,.00187);
 float warmStrip=.314+.686*panes(a*61.115498,.217);
 haze+=vec3(.96,.536,.233)*visibility*(1.-day)*dry*.231*clubs*warmStrip;

 // A humid layer wrings out along the inner pressure face. Sample
 // two depths in the rotating frame. The outflow curls around the
 // collar, in front of the metal and independently of the pane frost.
 float aboveGround=smoothstep(.021,.167,1.-r);
 float airPath=1.-exp(-.00033*dist);
 float mask=(1.-observatory)*airPath*aboveGround;
 float airShift=clock*.000151;
 vec3 cloudBody=vec3(polarCap*.791+vec2(.27,.139),.136*sign(ray.z)-airShift*.148);
 vec4 parcelA=textureLod(cloudNoise,cloudBody,.0);
 vec2 delta=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*ray.xy;
 vec2 drift=.022*delta/max(abs(ray.z),.06);
 vec3 at=vec3(2.241*polarCap-1.34*drift+.072*(parcelA.gb-.5),.051+airShift*.498);
 vec4 parcelB=textureLod(cloudNoise,at,.0);
 vec4 curl=textureLod(cloudNoise,vec3(7.19,2.591,4.71)*at+.12*parcelB.bgr,.0);
 float weight=.492*parcelA.g+.199*parcelA.b+.222*parcelB.r+.087*curl.g;
 float curtain=smoothstep(.252,.807,weight);
 float relief=smoothstep(.014,.874,.72*parcelB.g+.28*curl.r);
 float reachLight=(.428+.69*along)*(.86+.2*parcelA.b);
 float seasonal=.207+.59*gold;
 vec3 cloudLight=mix(vec3(.806,.894,.975),vec3(1.15,.685,.361),seasonal*seasonal);
 vec3 backLit=mix(vec3(.41,.487,.613),cloudLight,reachLight*(.516+.419*relief));
 float airlight=mask*day*(.021+.433*curtain)*(.851+.131*along)*(1.-.51*storm);
 float shaft=exp(-r*4.632)*(.223+.197*curtain)*reach;
 haze=mix(haze,backLit,airlight);
 haze+=vec3(1.,.844,.624)*shaft*clear*(.493+.459*curtain);
 haze+=vec3(.208,.33,.581)*(.009+.037*relief)*mask*(1.-day);
 c=haze;
`
