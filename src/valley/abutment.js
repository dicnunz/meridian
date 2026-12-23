import { shellX, shellZ, pumpBays, serviceBays, storey } from './caisson.js'
import { clearCoat } from '../chrome.js'
import { rooms } from '../borough/roomCards.js'

// Each window opens onto a bay, not an individual room per pane.
// These use the same occupied office and depot interiors as the city.
export const caissonSurface = `
${clearCoat}
${rooms}
uniform sampler2D mill,relief;
float flange(float x,float halfSpan,float pixel) {
 float lo=max(x-pixel,-halfSpan);
 float hi=min(x+pixel,halfSpan);
 return max(.0,hi-lo)/max(.000001,2.*pixel);
}
vec3 castRelief(vec2 point,vec2 uvx,vec2 uvy,vec2 tile,out vec2 n){
 vec2 pos=(tile+.025+.95*fract(point))*.25;
 vec3 albedo=textureGrad(mill,pos,uvx*.2375,uvy*.2375).rgb;
 n=textureGrad(relief,pos,uvx*.2375,uvy*.2375).rg*2.-1.;
 return clamp(albedo,vec3(.062),vec3(.926));
}
`

export const ventilation = `
        // Perspective into the two chambers, through an anti-aliased wire screen.
        vec2 outer=(plate-.5)*vec2(16.867,16.87)+vec2(.0,1.992);
        vec2 dex=dFdx(outer),dey=dFdy(outer);
        vec2 pixel=.561*(abs(dex)+abs(dey));
        if(abs(outer.x)<7.036&&abs(outer.y)<3.648){
          vec2 centre=vec2(sign(outer.x)*3.503,.0);
          vec2 uv=outer-centre;
          vec3 along=vec3(.0,.0,grain.y);
          vec3 up=vec3(-dir.x,dir.y,.0);
          float facing=max(.044,-dot(ray,n));
          vec2 dirIn=vec2(dot(ray,along),dot(ray,up))/facing;
          vec2 back=uv+dirIn*.429;
          float r=length(uv);
          float radius=length(back);
          float radial=length(pixel);
          float window=1.-smoothstep(3.025,3.105+radial,max(radius,r));
          float nozzle=flange(r-3.166,.161,radial);
          float bead=flange(r-3.341,.022,radial)+flange(r-3.005,.027,radial);
          float grainy=hash(vec2(round(surface.z/109.024)+number+centre.x,sign(local.x)));
          float speed=(.655+1.082*grainy)*(.122+.878*step(.192,grainy));
          float angle=clock*speed*sign(outer.x)+grainy*29.813;
          float ca=cos(angle),sa=sin(angle);
          mat2 wheel=mat2(ca,sa,-sa,ca);
          vec2 map=vec2(.375,.125)+.0391*clamp(wheel*back,vec2(-3.071),vec2(3.071));
          vec3 paddle=textureGrad(railworks,map,.0391*wheel*dex,.0391*wheel*dey).rgb;
          vec3 rim=vec3(.412,.457,.46)*(.872+.338*uv.y/3.);
          float recess=smoothstep(2.612,3.102,max(radius,r));
          float pin=flange(radius,.416,radial);
          float under=flange(r-2.95,.148,radial);
          // Swept vanes. Their chords narrow towards the tips. A work light
          // picks up the twist of each blade as it comes round to the rim.
          vec2 disk=wheel*back;
          float azimuth=atan(disk.y,disk.x+1.e-6);
          float radialPosition=clamp((radius-.47)/2.374,.0,1.);
          float lead=fract(1.432394488*azimuth+.032-.119*radialPosition+.277*radialPosition*radialPosition);
          float chord=max(.491,.771-.227*radialPosition-.057*pow(radialPosition,5.));
          float blur=clamp(1.434*radial/max(radius,.332),.0001,.438);
          float rotor=flange(lead-.5,.5*chord,blur)*(1.-smoothstep(2.812-radial,2.825+radial,radius));
          float gradient=clamp((lead-.5)/chord+.5,.0,1.);
          vec3 foil=vec3(.451,.465,.46);
          float beam=.879+.245*dot(vec2(-.753,-.658),back/max(.53,radius));
          float ridge=flange(lead-.5+chord*.427,.013,blur);
          vec3 foilLight=foil*beam*(.561+.909*gradient);
          foilLight+=vec3(.198,.174,.134)*ridge;
          float safety=flange(radius-2.713,.055,radial);
          foilLight=mix(foilLight,stripe*beam,.711*safety);
          float cavity=clamp(1.-.79*recess-.115*max(0.,uv.y),.3,1.);
          float boltFlange=1.-smoothstep(.509-radial,.537+radial,radius);
          vec3 bladed=mix(vec3(.069,.086,.096),foilLight,rotor);
          float hubRing=flange(radius-.528,.039,radial);
          vec3 rotorHub=mix(vec3(.272,.34,.37),paddle,1.-smoothstep(.413,.481,radius));
          vec3 disc=(mix(bladed,rotorHub,boltFlange)+hubRing*vec3(.237,.223,.194))*cavity;
          vec3 casing=mix(vec3(.119,.149,.169),rim,nozzle)+bead*.317;
          vec2 offset=uv+.11*dirIn;
          vec2 meshCell=vec2(.132,.164);
          vec2 wires=abs(fract(offset/meshCell+.5)-.5)*meshCell;
          vec2 strand=vec2(flange(wires.x,.008,pixel.x),flange(wires.y,.008,pixel.y));
          strand=mix(strand,vec2(.128,.102),smoothstep(meshCell*.251,meshCell*.64,pixel));
          float guard=1.-(1.-strand.x)*(1.-strand.y);
          float crossRail=max(flange(uv.x,.052,pixel.x),flange(uv.y,.052,pixel.y));
          float fold=flange(abs(uv.y)-1.721,.048,pixel.y);
          vec3 cover=mix(casing,disc,window);
          vec3 zinc=vec3(.18,.211,.221)*(.791+.38*smoothstep(.0,.0072+radial,min(wires.x,wires.y)));
          cover=mix(cover,zinc,guard);
          rim*=.66+.69*clamp(.66+6.*min(.0,uv.y-round(uv.y/1.721)*1.721),.0,1.);
          c=mix(cover,rim*1.137,max(crossRail,fold));
          float ventPower=smoothstep(.161,.292,grainy);
          vec3 innerGlow=mix(vec3(.154,.232,.271),vec3(.74,.436,.148),step(.652,grainy));
          float slit=(1.-max(guard,max(fold,crossRail)))*window;
          fire=innerGlow*slit*(.27+night*.908)*(.173+.797*ventPower)*(disc*(.561+.55*pin)+.487*under+.144*(1.-rotor)*(1.-boltFlange));
          reflectivity=.063;
          metal=.648;
          sheen=.157;
        }
`

export const caisson = `
   }else if(m==3.&&side<.7&&jig<68.5){
      // Long sides have 65 bays, short ends 26. Match the coordinates
      // of the real sills and uprights even at a reversed corner.
      float lengthwise=step(.66,abs(local.x));
      float h=surface.y-floorMarker;
      vec2 wall=vec2(face.x,h);
      vec2 dx=dFdx(wall),dy=dFdy(wall);
      vec2 px=max(vec2(.00041),.58*(abs(dx)+abs(dy)));
      float roomHeight=${storey};
      float bays=mix(${pumpBays}.,${serviceBays}.,lengthwise);
      float span=mix(${shellX * 2},${shellZ * 2},lengthwise)/bays;
      vec2 size=vec2(span,roomHeight);
      vec2 wallId=wall/size+vec2(bays*.5,.0);
      vec2 roomNumber=floor(wallId);
      vec2 unit=fract(wallId);
      vec2 pos=(unit-.5)*size;
      float aspect=step(0.,local.x+local.z)+2.*lengthwise;
      vec2 seed=roomNumber+vec2(75.41*aspect,31.77*number);
      float tenant=hash(seed);
      float choice=hash(seed+13.45);
      float material=hash(seed-53.2);
      float course=hash(vec2(roomNumber.y,number+4.124*aspect));
      float city=hash(vec2(floor(roomNumber.x*.25)+3.37*aspect,number));
      // Vary the pre-printed maintenance panels and inspection labels
      // without rotating the lettering or taking derivatives across a seam.
      vec2 card=floor(4.*vec2(hash(seed+.867),hash(seed-14.1)));
      vec2 inset=clamp(unit,vec2(.004),vec2(.996));
      vec2 at=vec2(.5)+(card+inset)*.125;
      vec3 coating=textureGrad(railworks,at,.125*dx/size,.125*dy/size).rgb;
      vec3 alloy=vec3(.937,.96,.971);
      vec3 band=normalize(stripe+.38)*1.419;
      float anchor=smoothstep(.59,.93,city);
      float floorLine=smoothstep(.574,.83,course);
      vec3 finishTone=mix(alloy,band,.178*floorLine+.286*anchor);
      float frame=1.-flange(pos.x,span*.5-.156,px.x);
      float upright=1.-flange(pos.x,span*.5-.274,px.x);
      float slab=flange(pos.y-.216,.069,px.y);
      float reliefShade=.267*upright+.137*slab;
      float finish=clamp(.916+.177*material+.156*course-.233*anchor-.149*floorLine,.636,1.16);
      c=coating*finishTone*finish;
      c=mix(c,vec3(.166,.223,.241)*(.87+.254*material),frame);
      c*=1.-reliefShade;
      // A low dam, dark tide line and the marks from successive concrete
      // pours continue below the lowest row, including on steep slopes.
      vec3 along=vec3(grain.x*dir.y,grain.x*dir.x,grain.y);
      vec3 up=vec3(-dir.x,dir.y,.0);
      vec2 micro=vec2(.0);
      float nearEdge=1.-smoothstep(64.,202.,d);
      if(nearEdge>.001){
        vec2 scale=vec2(4.881,3.991);
        vec3 pigment=castRelief(wall/scale,dx/scale,dy/scale,vec2(.0,1.),micro);
        c*=mix(vec3(1.),vec3(.84)+.327*pigment,nearEdge);
      }
      if(h<2.361){
        vec2 scale=vec2(4.818,3.827);
        vec3 form=castRelief(wall/scale,dx/scale,dy/scale,vec2(.0,.0),micro);
        vec2 pitch=vec2(span*.5,1.386);
        vec2 joint=abs((fract(wall/pitch)-.5)*pitch);
        float seal=max(flange(joint.x-pitch.x*.5,.011,px.x),flange(joint.y-pitch.y*.5,.008,px.y));
        float hole=length(joint-vec2(1.143,.471));
        float cone=1.-smoothstep(.013,.033+length(px),hole);
        float tide=1.-smoothstep(.0,3.7,abs(surface.y-.347));
        float damp=smoothstep(.16,.912,noise(vec2(.252,.174)*wall));
        float rust=noise(vec2(wall.x*1.6,wall.y*.119+3.8));
        float waterline=1.-smoothstep(.29,.58+.453*rust,surface.y);
        vec3 lime=vec3(.399,.401,.376);
        c=mix(lime*(.67+.39*damp),vec3(.701,.717,.653)*form,.467+.109*nearEdge);
        c*=1.-.207*seal-.324*cone*nearEdge;
        c*=1.-.384*tide-.179*damp;
        c=mix(c,c*vec3(.461,.77,.61),waterline*.837);
        c*=1.-.242*rust*smoothstep(.096,1.,fract(-h/1.386));
        c+=stripe*flange(h-1.891,.036,px.y)*.473;
        c*=1.-.5*flange(h-2.262,.064,px.y);
        sheen=.126+.254*tide;
        metal=.081+.336*tide;
        n=normalize(n+.427*nearEdge*(micro.x*along+micro.y*up));
      }else{
        metal=.361;
        float reveal=flange(pos.y-1.244,.748,px.y)*flange(pos.x,span*.5-.164,px.x);
        float mullion=(fract(unit.x*5.)-.5)*(span*.2);
        float frameIn=flange(abs(mullion)-span*.1,.031,px.x);
        float rail=flange(pos.y-1.53,.029,px.y);
        float glass=reveal*(1.-max(frameIn,rail));
        // Frosted service galleries sit between the occupied floors.
        float ledge=flange(pos.y-.383,.054,px.y);
        c=mix(c,vec3(.192,.244,.271),reveal);
        c+=vec3(.39,.37,.311)*ledge;
        float pane=hash(seed+floor(unit.x*5.)*.197);
        if(glass>.002){
          float facing=clamp(-dot(ray,n),.001,1.);
          float fresnel=pow(1.-facing,3.45);
          vec2 shift=vec2(dot(ray,along),dot(ray,up))/max(.06,facing);
          vec2 aperture=vec2(unit.x,.5+(pos.y-1.242)/3.38);
          vec2 warp=vec2(mullion*(pane-.379),pos.y-1.24);
          vec3 normal=normalize(n+along*(.012*warp.x+.008*(pane-.5))+up*.00289*warp.y);
          vec3 returnRay=reflect(ray,normal);
          vec3 horizonImage=air(returnRay)*(.741+.162*returnRay.y);
          if(d<648.)horizonImage=mix(horizonImage,lightProbe(returnRay,1.26+pane),1.-smoothstep(319.,648.,d));
          vec3 inside=vec3(.302,.303,.294);
          float rate=hash(seed+1.573);
          if(d<238.){
            float depot=step(.781,course);
            float desk=mix(16.+floor(tenant*8.),36.+floor(tenant*4.),depot);
            vec3 view=cutaway(aperture,shift/vec2(span,3.38),desk,material,rate,city,choice,d,facing,.0,1.,.0);
            inside=mix(view,inside,smoothstep(90.,238.,d));
          }
          vec3 tint=mix(vec3(.821,.941,1.),vec3(.697,.881,.937),rate);
          float open=smoothstep(.171,.69,choice)*(.528+.392*material);
          float awake=smoothstep(.257,.721,tenant+.416*course-.172);
          vec3 filterColour=mix(vec3(.977,.686,.438),vec3(.742,.897,.956),smoothstep(.762,.823,rate));
          float glow=(.471+.569*night)*awake*(.503+.732*open);
          vec3 room=inside*(vec3(.237*day)+filterColour*glow);
          vec3 sky=horizonImage*tint;
          float reflected=clamp(.192+.535*fresnel+.164*material+.089*day-.227*awake*night,.113,.918);
          float highlight=pow(max(.0,dot(returnRay,sun)),342.)*day*(1.-storm);
          vec3 interior=mix(room,sky,reflected)+vec3(1.302,1.029,.691)*highlight;
          // Do not light the returned image as if it were a wall.
          c*=1.-glass*.952;
          fire=glass*interior*(.885+.11*day);
          reflectivity=.17*glass;
        }
        n=normalize(n+.096*nearEdge*(micro.x*along+micro.y*up));
      }
   }else if(m==19.||m==20.){
      // Folded metal channels above deeply keyed, poured footings.
      vec2 uv=face*(m==19.?vec2(.617,.418):vec2(.339,.287));
      vec2 x=dFdx(uv),y=dFdy(uv);
      vec2 micro;
      vec3 sampleWall=castRelief(uv,x,y,m==19.?vec2(.0,1.):vec2(.0),micro);
      float nearFace=1.-smoothstep(48.,193.,d);
      float runoff=noise(vec2(plate.x*3.,plate.y*.31));
      if(m==19.){
        c*=1.12+.16*(runoff-.54);
        c*=mix(vec3(1.),.638+.746*sampleWall,.58*nearFace);
        metal=.677;
        sheen=.139;
      }else{
        float tide=1.-smoothstep(-.13,3.43,surface.y);
        float drop=fract((surface.y-floorMarker)/1.386);
        float joint=1.-smoothstep(.002,.014+.018*d*.021,abs(drop-.5));
        c*=mix(.531+.979*sampleWall,vec3(.84),.6-.339*nearFace);
        c*=.87+.233*(runoff-.37)-.128*joint-.273*tide;
        c*=mix(vec3(1.),vec3(.769,.921,.793),tide);
      }
`
