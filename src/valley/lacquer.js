import { clearCoat } from '../chrome.js'
import { turningMetal } from '../motors/rubber.js'
import { creases, paintLoss } from '../motors/beaten.js'
export const moving =
  creases +
  `
    attribute vec4 tint;
    #ifdef PLATOON
      attribute vec4 positioning,spindle,controls,tone;
      varying vec4 enamel;
      varying vec2 issueCode;
      varying vec3 drive;
      varying float indicator;
      vec3 swivel(vec3 p){
        vec3 a=spindle.xyz;
        return p+2.*cross(a,cross(a,p)+spindle.w*p);
      }
    #else
      uniform vec3 drive;
      uniform float steering;
      uniform vec4 enamel;
      uniform vec2 issueCode;
      uniform vec3 motorCentre;
      uniform vec4 chassisLoad;
      uniform vec4 doorMotion;
    #endif
    varying vec4 vc;
    varying vec2 st;
    varying vec3 local,worldN;
    void main(){
      #ifdef PLATOON
        int bodyTint=int(tone.x);
        enamel=vec4(vec3(bodyTint>>16,(bodyTint>>8)&255,bodyTint&255)/255.,mod(tone.w,64.));
        issueCode=tone.yz;
        indicator=floor(tone.w/64.)-1.;
        drive=controls.xyz;
        float steering=controls.w;
      #endif
      vec4 colourIn=tint;
      st=uv;
      vec3 rest=position;
      float contact=.852;
      float occluded=0.;
      #ifndef PLATOON
        // Near cars use packed fixed-point geometry. Lorries and the
        // coach retain their original draw buffers and wheel annotations.
        if(tint.w>255.){
          if(tint.w>=32256.&&tint.w<32512.&&doorMotion.x!=0.){
             gl_Position=vec4(2.,2.,2.,1.);return;
          }
          st/=10500.;
          rest=rest/vec3(24800.,31200.,12000.)+vec3(0.,.985,0.);
          vec2 lo=mod(tint.xy,256.);
          vec2 hi=floor(tint.xy/256.);
          colourIn=vec4(vec3(lo.x,hi.x,lo.y)/255.,mod(tint.w,256.)+(tint.z-32768.)/65536.);
          occluded=1.-hi.y/63.;
          contact=(mod(floor(tint.w/256.),128.)+768.)*.001;
        }
      #endif
      vc=colourIn;
      vec3 q=rest;
      vec3 n=normal;
      bool alloy=colourIn.w>=109.5&&colourIn.w<119.5;
      float castingId=floor(colourIn.w+.5);
      if(colourIn.w==55.||colourIn.w==61.||alloy){
        bool truck=colourIn.w==61.;
        vec2 axle=truck?st:vec2(.37,sign(rest.z)*(1.44+(alloy?colourIn.w-castingId:0.)));
        if(!alloy)vc.a=55.;
        mat2 spin=mat2(drive.x,drive.y,-drive.y,drive.x);
        if(castingId!=114.&&castingId!=119.){
          q.yz=axle+spin*(rest.yz-axle);
          n.yz=spin*n.yz;
        }
        if(alloy&&q.y<.095){
          float load=1.-smoothstep(.009,.086,q.y);
          q.y=max(.0005,q.y-.011*load);
          q.x+=load*sign(q.x)*smoothstep(.877,.94,abs(q.x))*.005;
        }
        if(rest.z>0.&&abs(steering)>.001){
          // The inner knuckle turns farther. Positive shaft angle turns
          // the nose toward negative local X, the driver's right.
          float rack=steering;
          if(alloy){
            float tangent=tan(steering);
            rack=atan(tangent/(1.+sign(rest.x)*contact*tangent/(2.*axle.y)));
          }
          mat2 turn=mat2(cos(rack),sin(rack),-sin(rack),cos(rack));
          vec2 hub=vec2(sign(rest.x)*(truck?axle.x*2.1:contact),axle.y);
          q.xz=hub+turn*(q.xz-hub);
          n.xz=turn*n.xz;
        }
      }
      if(colourIn.w>=149.5&&colourIn.w<=156.){
        float phase=.731*enamel.w+.048*clock;
        float beat=mod(clock+.647*enamel.w,4.617);
        float blink=smoothstep(.047,.123,beat)*(1.-smoothstep(.154,.297,beat));
        if(colourIn.w<150.5)q.y+=.03167*(colourIn.w-150.)*blink;
        else if(colourIn.w==151.)q.z-=.00309*blink;
        float k=steering*.533+.031*sin(phase+clock*.631)+.014*sin(.813*phase-clock*1.28);
        mat2 turn=mat2(cos(k),sin(k),-sin(k),cos(k));
        vec2 axis=vec2(.392,-.039);
        q.xz=turn*(q.xz-axis)+axis;
        n.xz=turn*n.xz;
      }
      if(colourIn.w==146.||colourIn.w==147.||colourIn.w==148.){
        vec3 centre=vec3(.392,st);
        const mat3 frame=mat3(1.,0.,0.,0.,.904,.428,0.,-.428,.904);
        vec3 arm=(q-centre)*frame;
        float weight=colourIn.w==148.?smoothstep(-.217,-.041,arm.z):1.;
        float k=clamp(steering*1.431,-.661,.661)*weight;
        mat2 turn=mat2(cos(k),sin(k),-sin(k),cos(k));
        q=centre+frame*vec3(turn*arm.xy,arm.z);
        vec3 a=n*frame;
        n=frame*vec3(turn*a.xy,a.z);
      }
      #ifndef PLATOON
      if(colourIn.w==79.){
         const vec3 wheel=vec3(.587,1.984,5.419);
         const mat3 basis=mat3(1.,0.,0.,0.,.862,.507,0.,-.507,.862);
         vec3 p=(q-wheel)*basis;
         vec3 axis=n*basis;
         float r=5.6*steering;
         mat2 rot=mat2(cos(r),sin(r),-sin(r),cos(r));
         q=wheel+basis*vec3(rot*p.xy,p.z);
         n=basis*vec3(rot*axis.xy,axis.z);
      }
      #endif
      vc.a=floor(vc.a+.5)+.31*occluded;
      local=q;
      #ifndef PLATOON
        if(alloy || castingId==55. || castingId==61. || castingId==160.){
          q.y+=sign(rest.x*rest.z)*chassisLoad.w;
        }else{
          if(dot(crush0.zw,crush0.zw)>.0&&(castingId<73.||castingId>109.)&&(castingId<144.||castingId==149.||castingId>=157.)){
            foldMetal(crush0,scrapes.x,local,q,n);
            foldMetal(crush1,scrapes.y,local,q,n);
            foldMetal(crush2,scrapes.z,local,q,n);
            // The thin registration bows out of the bent carrier.
            if(castingId==56.)q.z+=sign(local.z)*min(.027,.181*length(local-q));
          }
          // The inner panels, weather seals, mirror and glass are all
          // clipped to the same jamb in the coachworks. Dents follow
          // the original metal before the leaf pivots about the pin.
          if(tint.w>=32768.&&doorMotion.x*rest.x>0.){
             mat2 rotation=mat2(doorMotion.zw,-doorMotion.w,doorMotion.z);
             q.xz=doorMotion.xy+rotation*(q.xz-doorMotion.xy);
             n.xz=rotation*n.xz;
          }
          // Rotate the suspended parts around the roll centre. Keep
          // the wheel contacts and the shaft at the pavement height.
          vec2 lift=vec2(-chassisLoad.y,chassisLoad.x);
          float rise=dot(lift,q.xz);
          q.xz-=lift*(q.y-.443+.5*rise);
          q.y+=rise+chassisLoad.z-.5*dot(lift,lift)*(q.y-.443);
          float t=dot(lift,n.xz);
          n.xz-=lift*(n.y+.5*t);
          n.y+=t-.5*dot(lift,lift)*n.y;
        }
      #endif
      #ifdef PLATOON
        worldN=swivel(n);
        vec3 rel=positioning.xyz-eye+swivel(q);
      #else
        worldN=mat3(modelMatrix)*n;
        vec3 rel=motorCentre+mat3(modelMatrix)*q;
      #endif
      float a=rel.x/R,r=R-eye.y-rel.y,h=sin(.5*a);
      vPos=vec3(r*sin(a),rel.y+2.*r*h*h,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
    }
  `
export const coating =
  clearCoat +
  turningMetal +
  paintLoss +
  `
    varying vec4 vc;
    varying vec2 st;
    varying vec3 local,worldN;
    #ifdef PLATOON
      varying vec3 drive;
      varying vec4 enamel;
      varying vec2 issueCode;
      varying float indicator;
    #else
      uniform vec3 drive;
      uniform vec4 enamel;
      uniform vec2 issueCode;
      uniform float indicator;
      uniform float inCoach;
    #endif
    uniform sampler2D transfers;
    #ifndef PLATOON
    uniform sampler2D complexion,locks;
    #endif
    uniform highp samplerCube streetCube;
    uniform vec4 around;

    void main(){
      float id=floor(vc.a+.5);
      float crevice=clamp((vc.a-id)/.31,0.,1.);
      bool aboard=false;
      if(id==71.){
         id=51.;
         #ifndef PLATOON
         aboard=inCoach>.5;
         #endif
      }
      vec3 c=vc.rgb;
      if(id>=136.&&id<144.){
        vec2 uv=vec2((st.x+(id-136.))*.125,(256.+80.*st.y)/1024.);
        float mask=texture2D(registry,uv).r;
        if(mask<.425)discard;
        id=53.;
      }
      float d=length(vPos);
      vec3 dir=normalize(vPos);
      vec3 n=normalize(worldN);
      if(dot(dir,n)>.0)n=-n;
      vec3 reflection=reflect(dir,n);
      float grazing=1.-clamp(-dot(dir,n),.0,1.);
      float angle=grazing*grazing*grazing*grazing;
      vec3 world=vPos+eye;
      // Sky, ground bounce and sun have different visibility. Bias the
      // contact lookup slightly out of the clear coat. At grazing incidence
      // the panel is lit almost entirely by the sky and never exhibits the
      // repeated stripes of the directional shadow map.
      float incident=max(.0,dot(n,sun));
      float solarWeight=(1.-.814*storm)*day;
      float exposure=direct(vPos+n*.009);
      float shade=mix(1.,exposure,.061+.939*smoothstep(.041,.447,incident));
      float illumination=mix(.702+.216*n.y,.426+.194*n.y+.697*incident,solarWeight);
      float solarVisibility=smoothstep(.535,.916,exposure);
      vec3 emission=vec3(0.);
      float alpha=1.;
      bool coated=id==59.||id==60.||id==120.||id==121.||id==124.||id==127.||id==129.||id==130.;
      if(id==120.){
        vec2 weave=vec2(local.x+1.31*local.y,local.z+.837*local.y)*378.;
        float fade=1.-smoothstep(.4,1.1,length(fwidth(weave)));
        c*=1.+fade*.251*sin(weave.x-weave.y)*cos(weave.x+weave.y);
      }
      if(id==125.||id==131.){
        vec2 p=vec2((id==125.?local.x:local.z)-local.y*.012,local.y)*(id==125.?62.:108.);
        vec2 cell=vec2(1.,1.73205);
        vec2 a=mod(p,cell)-.5*cell,b=mod(p-.5*cell,cell)-.5*cell;
        vec2 v=dot(a,a)<dot(b,b)?a:b;
        float hex=max(abs(v.x),dot(abs(v),vec2(.5,.866025)));
        float w=length(fwidth(p));
        float slit=smoothstep(.357-.42*w,.397+.42*w,hex);
        float cap=smoothstep(.067,.38,v.y);
        float rib=mix(.108,1.22+cap*.49,slit);
        c*=mix(rib,.467,smoothstep(.224,.596,w));
      }
      bool chrome=id==53.||id==132.||(id==55.&&c.r>.33);
      float enamelMask=1.;
      if(id==157.||id==158.){
         vec3 layers=texture2D(registry,st).rgb;
         enamelMask=layers.r;
         bool rear=local.z<0.;
         c=enamel.rgb*layers.r+layers.g*vec3(.999,.995,.988);
         c+=layers.b*(rear?vec3(.387,.006,.002):vec3(.147,.184,.229));
         vec3 diode=rear?vec3(1.94,.024,.009):vec3(1.353,1.506,1.739);
         float current=drive.z<-.5?0.:(.29+.73*(1.-day));
         if(rear)current=.64*current+max(0.,drive.z);
         if(local.x*indicator<-.568||abs(indicator)>1.5){diode=vec3(1.985,.689,.023);current=1.43;}
         emission+=diode*current*layers.b;
      }
      if(id==50.||id==49.)c*=enamel.rgb;
      if(id==49.||id==158.||id==159.){
        bool glazing=id==159.;
        vec3 spec=lightProbe(reflection,glazing?2.1:3.28);
        float heat=pow(max(.0,dot(reflection,sun)),glazing?147.:69.);
        float sheen=glazing?.264+.389*angle:(.127+.237*angle)*(.37+.63*enamelMask);
        if(glazing)c*=vec3(.35,.414,.531);
        c*=1.-sheen;
        emission+=spec*sheen+.48*solarVisibility*heat*day*(1.-storm);
      }
      if(id==50.||id==51.||id==157.||chrome||coated){
        bool glass=id==51.||id==124.||id==127.;
        float wet=storm>.71?1.:.0;
        float rough=id==132.?.16:glass?.73:chrome?2.17:2.56;
        rough+=.67*smoothstep(12.,102.,d)-.44*wet;
        vec3 probe=reflection;
        // Close reflected trees cross the curvature of moving bodywork.
        probe.xz+=.12*vec2(sin(world.x*.416+world.z*.188),cos(world.z*.31+world.x*.213));
        probe=normalize(probe);
        vec3 paint=lightProbe(probe,rough);
        #ifndef ECONOMY
        if(around.w>.0){
          // A box projection keeps lines reflected in adjacent panes
          // continuous as they turn away from the viewer.
          vec3 delta=vPos-around.xyz;
          float influence=1.-smoothstep(3.12,7.81,length(delta));
          if(influence>.0){
            vec3 bound=vec3(13.,reflection.y>.0?26.:1.41,16.);
            vec3 t=(bound-sign(reflection)*delta)/max(vec3(.001),abs(reflection));
            float range=max(.01,min(t.x,min(t.y,t.z)));
            vec3 sampleRay=delta+range*reflection;
            vec3 live=textureLod(streetCube,sampleRay,max(0.,rough-.39)).rgb;
            paint=mix(paint,live,around.w*influence*(glass?.973:.926));
          }
        }
        #endif
        float heat=max(.0,dot(reflection,sun));
        float glint=solarVisibility*pow(heat,glass?467.:chrome?91.:184.);
        float sheen=glass?.398+.497*angle:chrome?.572+.32*angle:id==59.?.274+.45*angle:.105+.52*angle;
        if(!glass&&!chrome){
          float coat=smoothstep(.045,.87,grazing);
          sheen+=.086*coat+.069*wet;
          c*=.937+.095*coat;
        }
        if(id==132.)sheen=.941;
        if(id==121.)sheen=.296+.37*angle;
        if(id==120.)sheen=.061+.22*angle;
        if(id==129.||id==130.)sheen=.521+.278*angle;
        if(id==50.){
           // Mica only resolves in the direct specular lobe. Suppress
           // sub-pixel sparkle as the paint moves away from the lens.
           vec2 metalUV=vec2(local.x+.894*local.y,local.z+.216*local.y);
           float polish=mix(.012,.0,smoothstep(2.,8.,d));
           float grain=(noise(411.*metalUV)-.5)*polish;
           float flake=grain*(.714+6.*pow(heat,26.)*solarVisibility);
           float roadFilm=(1.-smoothstep(.162,.58,local.y))*(.061+.077*noise(metalUV*32.));
           sheen=clamp(sheen-.019+.046*angle+grain-roadFilm*.137,.028,.881);
           c=c*(.916+.09*incident)+vec3(.87,.814,.749)*roadFilm*.361;
           c+=max(.0,flake);
           glint+=.136*solarVisibility*pow(heat,26.);
        }
        if(id==157.)sheen*=.224+.653*enamelMask;
        sheen*=1.-.663*crevice;
        c*=1.-sheen;
        emission+=paint*sheen+glint*day*(1.-storm)*vec3(1.18,1.063,.856);
        if(glass){
          c*=vec3(.31,.41,.49);
          #ifdef WINDSCREEN
          alpha=aboard?.084+.284*angle:.422+.512*angle;
          emission*=aboard?.661:1.19;
          #ifndef PLATOON
          if(id==51.&&!aboard)alpha*=1.-.921*inCoach;
          #endif
          if(id==124.||id==127.){
             alpha=(id==124.?.194:.34)+.451*angle;
             emission*=id==124.?1.106:.813;
             if(id==127.)c=vec3(.183,.013,.003);
          }
          #endif
        }
        if(wet>.0&&d<9.5){
          float drop=noise(vec2(local.x+local.z*.721,local.y+local.z*.56)*312.);
          emission+=smoothstep(.864,.953,drop)*.146*day;
        }
        if(day<.78&&streetLights.x>.0){
          float corona=0.;
          for(int i=0;i<8;i++){
            if(streetEmitters[i].w<.001)continue;
            vec3 lamp=streetEmitters[i].xyz-world;
            float r=length(lamp);
            if(r>63.)continue;
            vec3 heading=lamp/max(.001,r);
            float same=max(.0,dot(reflection,heading));
            float radiance=streetEmitters[i].w*(1.-smoothstep(28.,63.,r))/(.92+.0044*r*r);
            float spec=pow(same,glass?362.:chrome?213.:82.);
            float diffuse=.0078*max(.0,dot(n,heading));
            corona+=radiance*(diffuse+sheen*spec+.027*pow(same,7.));
          }
          emission+=vec3(1.,.739,.457)*corona*(1.-day);
        }
      }
      if((id>=64.&&id<71.)||id==72.){
        vec2 mark=vec2(mod(enamel.w,4.),71.-id)+mix(vec2(.008,.014),vec2(.992,.986),st);
        if(id==72.)mark=mix(vec2(.008,.014),vec2(.992,.986),st);
        c=texture2D(transfers,mark*vec2(.25,.125)).rgb;
        float line=1.-day;
        if(id==65.||id==72.){emission=c*(.67+.93*line);c*=.18;}
        else emission=c*(.073+.14*line);
      }
      #ifndef PLATOON
      if(id>=76.&&id<110.&&id!=79.){
         vec2 uv;
         float column=id-75.;
         if(id>=80.){
            column=3.;
            uv=(vec2(mod(id-80.,4.),5.-floor((id-80.)*.25))+mix(vec2(.023,.036),vec2(.977,.964),st))/vec2(4.,6.);
         }else uv=mix(vec2(.009,.018),vec2(.991,.982),st);
         c=texture2D(transfers,(vec2(column,.0)+uv)*vec2(.25,.125)).rgb;
         emission=c*(id==77.?.35:.074)*(1.-day);
      }
      if(id>=73.&&id<76.){
         vec2 uv=vec2(local.x+.531*local.z,local.y+.38*local.z);
         float textureGain=1.-smoothstep(1.24,3.4,d);
         if(id==74.){
            float ring=noise(vec2(local.y*137.,local.x*4.+local.z*1.43));
            c*=.763+.36*ring+.095*noise(uv*43.);
         }else{
            float fabric=noise(uv*152.);
            float crosshatch=sin(2011.*uv.x)*sin(1762.*uv.y);
            c*=1.+textureGain*((fabric-.5)*.264+.055*crosshatch*(1.-smoothstep(.14,.585,d)));
            if(id==75.)c*=.77+.229*pow(abs(sin(st.x*12.566)),.71);
            else c+=vec3(.162,.134,.121)*grazing*grazing;
         }
      }
      #endif
      #ifndef PLATOON
      if(id>=150.&&id<=156.){
        if(id==150.&&st.x>.0001){
           vec3 complexionMap=texture2D(complexion,st).rgb*(255./141.);
           float value=dot(complexionMap,vec3(.282,.59,.128));
           vec3 stain=mix(vec3(value),complexionMap,.784);
           c*=mix(vec3(1.),clamp(stain,.118,1.72),.923);
        }
        if(id==151.){
           float r=length(st);
           vec3 iris=mix(vec3(.037,.022,.023),c,smoothstep(.128,.191,r));
           c=mix(iris,vec3(.714,.674,.615),smoothstep(.315,.391,r));
           c*=.817-.264*st.y;
           emission+=vec3(.59)*day*(1.-smoothstep(.044,.104,length(st-vec2(.092,.134))));
        }
        if(id>=152.&&id<=154.){
           vec4 fibre=texture2D(locks,st);
           if(fibre.a<(id==154.?.411:.306))discard;
           c*=.315+1.212*fibre.r;
        }
        illumination=.484+.125*n.y+.213*max(.0,dot(n,sun));
        shade=.769+.214*exposure;
        if(id==156.)emission+=.126*air(reflection);
        c*=vec3(1.089,.908,.877);
      }
      #endif
      if(id==149.){
          vec2 tray=vec2(local.x+.387*local.y,local.z+.813*local.y);
          float fleck=noise(tray*326.);
          float soot=.67+.11*fleck+.114*noise(tray*66.);
          float rail=min(.759-abs(local.x),min(local.z+2.343,-.974-local.z));
          float corner=min(local.y-.627,rail);
          float occlusion=(.67+.33*smoothstep(.0,.166,corner))*(.64+.36*smoothstep(.61,1.16,local.y));
          c*=soot+.163*pow(fleck,3.);
          illumination*=occlusion;
        }
      if(id==144.||id==148.){
         float weave=noise(vec2(local.x+.34*local.z,local.y+local.z)*266.);
         c*=.967+.146*(weave-.5);
         c+=vec3(.093,.072,.05)*grazing*grazing;
      }
      if(id>=144.&&id<=148.){
         shade=max(.816,shade);
         illumination+=.092+.057*max(0.,n.y);
         if(id==147.)illumination*=.74;
      }
      if(id==62.)emission=c*(.17+.957*(1.-day));
      if(id==63.)emission=c*(.081+.49*(1.-day));
      if(id==52.){
        c*=.51;
        emission=vec3(1.37,.067,.017)*(.141+.34*(1.-day)+drive.z);
      }
      if(id==54.)emission=vec3(1.21,1.235,1.24)*(.22+1.09*(1.-day));
      if(id==57.)emission=vec3(.9,.29,.035)*(.119+.61*(1.-day));
      if(drive.z<-.5&&(id==52.||id==54.||id==57.))emission=vec3(.0);
      if((id==57.||id==52.||id==54.)&&(local.x*indicator<-.625||abs(indicator)>1.5)){
        c*=.24;
        emission=vec3(2.7,1.138,.047);
      }
      if(id==126.||id==129.||id==128.||id==130.){
         bool aft=id==128.||id==130.;
         float line=id==126.||id==128.?1.:0.;
         float litUp=drive.z<-.5?0.:.136+.23*line+(.814-.24*line)*(1.-day);
         if(aft)litUp=.623*litUp+max(.0,drive.z);
         vec3 diode=aft?vec3(1.87,.031,.008):vec3(1.306,1.521,1.75);
         emission+=diode*litUp;
         if(local.x*indicator<-.551||abs(indicator)>1.5)emission=vec3(2.06,.773,.053);
      }
      if(id==56.){
        ivec2 mark=ivec2(floor(issueCode+.5));
        int seal=(mark.x+mark.y*3)&31;
        vec2 uv=(vec2(seal&7,15-(seal>>3))+.008+.984*st)*vec2(.125,.0625);
        c=texture2D(registry,uv).rgb;
        // Stay in the plate plane across the seven die changes. Use an
        // explicit mip level so clamped corners with zero texture slope
        // do not leave dark rectangles around the rim on software GL.
        vec2 label=st*vec2(256.,64.);
        bool letter=label.x<99.;
        vec2 word=(label-vec2(letter?4.:109.,1.))/vec2(28.,46.);
        int i=int(clamp(floor(word.x),0.,letter?2.:3.));
        int die=letter?((mark.x>>(5*i))&31):20+((mark.y>>(4*i))&15);
        vec2 glyph=vec2(word.x-float(i),word.y);
        vec2 face=(vec2(die&15,5-(die>>4))+clamp(glyph,.019,.981))*vec2(.0625,.125);
        vec2 fw=fwidth(label);
        vec2 size=fw*vec2(128./28.,128./46.);
        vec3 press=textureLod(registry,face,clamp(log2(max(1.,max(size.x,size.y)*.73)),.0,6.)).rgb;
        float edge=max(abs(glyph.x-.5),abs(glyph.y-.5));
        float density=1.-smoothstep(.44,.538,edge);
        float coarse=smoothstep(6.4,23.1,max(fw.x,fw.y));
        float ink=mix(press.r*density,.217*(1.-smoothstep(.275,.418,abs(st.y-.373))),coarse);
        c+=.236*(press.b-press.g)*density*(1.-coarse);
        c=mix(c,vec3(.064,.104,.159),ink);
        float tagLight=drive.z<-.5||local.z>0.?.0:.31+.34*st.y;
        emission=c*(.139+tagLight)*(1.-day);
      }
      #ifndef PLATOON
      if(dot(crush0.zw,crush0.zw)>.0&&id!=55.&&(id<73.||id>=120.)&&(id<144.||id==149.||(id>=157.&&id<160.))){
        float px=length(fwidth(local))*.685;
        abrasion(crush0,scrapes.x,local,id,px,c,emission,alpha);
        abrasion(crush1,scrapes.y,local,id,px,c,emission,alpha);
        abrasion(crush2,scrapes.z,local,id,px,c,emission,alpha);
      }
      #endif
      float under=.582+.418*smoothstep(.004,.489,local.y);
      // Short-range accessibility affects diffuse and bounced light.
      // The sun still comes from the live moving shadow and the emitters
      // remain bright when the deep end of a reflector is in shadow.
      float skyFactor=1.-crevice*(.738-.271*solarWeight*incident*solarVisibility);
      illumination*=skyFactor;
      if(id==58.)shade=.766+.234*shade;
      vec3 colour=lit(c)*illumination*under*shade+emission;
      if(id==160.||(id==117.&&st.x<0.)){
        colour=spokeMap(id,st,local,n,drive.xy,dir,shade,illumination,under);
      }else if(id>=110.&&id<120.){
        colour=spindleSurface(id,c,local,n,reflection,st,shade,illumination,under,angle,d);
      }
      #ifndef PLATOON
      if(inCoach>.5&&local.y>1.151&&abs(local.x)<1.21&&id!=51.){
         float edge=1.-smoothstep(2.445,3.,local.y);
         float height=smoothstep(1.161,1.842,local.y);
         float bay=abs(mod(local.z-3.623+.381,.762)-.381);
         float seat=1.-smoothstep(.111,.453,abs(abs(local.x)-.737));
         float occluded=(1.-smoothstep(1.83,2.254,local.y))*seat;
         float drape=.76+.24*smoothstep(.0,.39,1.179-abs(local.x));
         float light=1./(.614+3.*bay*bay+.96*(2.872-local.y)*(2.872-local.y)+.83*local.x*local.x);
         float softness=mix(.223,.087,day);
         vec3 lamps=vec3(1.,.69,.407)*(.251+.749*light)*mix(.11,.719,1.-day);
         float column=1.-.296*(1.-edge)*seat;
         float occlusion=column*drape*(.703+.297*height)*(1.-.367*occluded);
         vec3 bounce=c*(lamps+softness*vec3(.991,.942,.891));
         colour=(colour+bounce)*occlusion;
      }
      #endif
      colour+=streetBounce(c)*.79+trafficLight(vPos,n,reflection,c,true);
      finish(atmos(colour,vPos),alpha);
    }
  `
