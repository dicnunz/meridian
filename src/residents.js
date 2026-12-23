import { passingLook } from './valley/people/notice.js'
import { form } from './valley/people/proportions.js'
import { sleeveChart, armLight } from './valley/people/forearm.js'
import { lap, seatedFold } from './valley/people/lap.js'
import { streetPortrait } from './valley/people/cartouche.js'
import { stitch } from './valley/people/band.js'
import { drape, followHair } from './valley/people/drape.js'
import { enamel } from './valley/people/speech.js'
import { upperLight } from './valley/people/field.js'
import { portraitLight, portraitPass } from './portraitLight.js'
import { arcadeLight } from './cays/crosshall.js'
import { common as peach, tent } from './peach/bearings.js'
import { shadowBounds } from './cluster.js'
import { leadHand } from './hounds/grip.js'
import { heelStrike } from './borough/footways/ears.js'
import { footsteps } from './borough/footways/plant.js'
import { stride } from './borough/footways/gait.js'
export { stride }
import { dressFor, pieces, blendSkin } from './borough/footways/wardrobes.js'
import { compactGarment } from './cast.js'
import { lampSpill } from './borough/footways/lamps.js'
import { cabCostume, motorman } from './borough/lakeside/uniform.js'
import { roomPortrait } from './bell/radiance.js'
import { contacts } from './bell/contacts.js'
import { chorus, ensembleShader, fingerCurl } from './chorus.js'
import { agentUniform } from './steward.js'
import * as T from 'three'
import { umbrellas } from './umbrellas.js'
import { marketLamps } from './market.js'
import { subjectKey, listen } from './neighbours.js'
import { acknowledge } from './hello.js'
import { tailoring } from './wardrobe.js'
import { channels, motionShader, cornea, performanceAt } from './expression.js'
import { solve } from './joints.js'
import { citizen } from './figure.js'
import { indoorLight } from './sittingRoom.js'
import { U, camera, mesh, shader, uni } from './render.js'
import { mod, clamp, mix, smooth, ground, hash, pavementHeight } from './land.js'
const rot = new T.Euler()
const jointMatrix = () => Array.from({ length: 15 }, () => new T.Matrix4())
const bodyPoint = new T.Vector3(),
  lapPoint = new T.Vector3(),
  reachDirection = new T.Vector3()
let articulatedMaterial, ensembleMaterial
export function articulated() {
  if (articulatedMaterial) return articulatedMaterial
  uni('joints', jointMatrix())
  uni('carryHair', new T.Vector4(0, 0, 0, 0))
  uni('expression', new T.Vector4())
  uni('lapFold', 0)
  uni('grasp', 0)
  uni('visor', 0)
  uni('fixation', new T.Vector4())
  uni('variation', new T.Vector4())
  uni('skinMix', new T.Vector3(1, 1, 1))
  uni('recitalOrigin', new T.Vector4())
  const colour =
    roomPortrait +
    lampSpill +
    indoorLight +
    cornea +
    marketLamps +
    tailoring +
    `
    uniform float aboard;
    uniform mat4 cabInterior;
    uniform vec3 reflectedOrigin;
    uniform vec4 silverLight;
    uniform vec4 recitalOrigin;
    uniform highp sampler3D shopLight;
    uniform vec4 shopOrigin,shopSpace,shopAz;
    uniform sampler2D complexion,locks;
    varying vec2 portraitUV;
    varying vec3 outward,restPoint;
    varying vec4 materialTint;
    ${portraitLight}
    ${streetPortrait}
    void main(){
      vec3 view=normalize(reflectedOrigin-vPos);
      vec3 n=normalize(outward);
      float id=floor(materialTint.w+.5);
      if(id==9.){
        // At the contour the interpolated jaw normal can turn away
        // slightly before the triangle itself. Flipping at that point
        // put a hairline of direct sunlight under the chin. Orient the
        // smooth normal with its actual visible face, even in a mirror.
        vec3 facet=cross(dFdx(vPos),dFdy(vPos));
        if(dot(n,facet)*dot(facet,view)<.0)n=-n;
      }else if(dot(n,view)<.0)n=-n;
      float d=length(vPos);
      float directLight=max(0.,dot(sun,n));
      vec3 c=materialTint.rgb;
      float fade=1.-smoothstep(5.,18.,d);
      float fiber=0.;
      float gloss=.051,nails=.0;
      if(id==15.||id==16.||id>=18.){
        c=fabric(id,c,portraitUV,n,d,materialTint.w-15.);
        directLight=max(0.,dot(sun,n));
        gloss=id==16.?.091:.036;
      #ifndef STREET_CAST
      }else if(id==13.&&materialTint.w>13.0001){
        float sweep=restPoint.x,v=restPoint.y,lower=restPoint.z;
        float scale=mix(84.,43.,lower);
        float unit=sweep*scale;
        float gather=sin(unit*1.177+variation.x)*.409+.526*sin(unit*.326+variation.y)-.22*cos(unit*1.539);
        float row=unit-v*(gather+1.17*sweep-.336)+.119*sin(2.117*unit-.93*variation.w);
        float glint=hash(vec2(floor(row),variation.z));
        float w=.239+.523*glint;
        float tip=abs(fract(row)-w);
        float ratio=1.-.217*smoothstep(.611,.98,sweep);
        float size=(.583+.417*hash(vec2(floor(row),11.17)))*ratio;
        size*=.362+.638*smoothstep(.012,.27,sweep);
        size*=1.-.118*lower;
        float base=1.-smoothstep(.009,.18,v);
        float width=(.207-.063*lower)*(.616+.788*glint);
        width*=.214+.786*(1.-smoothstep(.069,size+.139,v));
        float afar=smoothstep(.431,1.642,fwidth(unit));
        float fill=clamp(.47+width-tip,.0,1.);
        float mask=mix(fill,.312+.278*base,afar);
        if((v>size||mask<.468)&&v>mix(.064,.178,afar)*(1.-.63*lower))discard;
        c=vec3(.152,.119,.091)*(.736+.477*glint)+vec3(.101,.063,.044)*lower;
        c*=1.-.119*base;
        gloss=.029;
        directLight=.144+.68*directLight;
      #endif
      }else if(id==14.){
        vec2 q=portraitUV;
        float seed=restPoint.x;
        float lengthwise=q.y*6.2831853;
        float u=q.x+.043*sin(lengthwise+seed*29.)+.026*sin(lengthwise*1.7-seed*39.);
        float band=6.2831853*(4.087+.716*seed)*(u-.5)+.381*sin(lengthwise+seed*17.);
        float aa=1.-smoothstep(1.68,5.266,fwidth(band));
        float lobe=.728*cos(band)+.24*cos(band*1.648+seed*7.-.829*q.y);
        float distanceToCentre=abs(u-.5)*2.;
        float taper=1.-.811*pow(abs(q.y*2.-1.),3.);
        float cutoff=mix(.327+.099*seed,.103,aa)*taper;
        if(distanceToCentre>cutoff&&lobe*aa<.122+.481*distanceToCentre+.463*(1.-taper))discard;
        c*=.911+.249*lobe*aa+.096*(1.-distanceToCentre);
        directLight=.167+.684*directLight;
        gloss=.062;
      }else if(id>=10.5&&id<13.5){
        vec4 lock=texture2D(locks,portraitUV);
        if(lock.a<(id==11.?.317:id==12.?.296:.432))discard;
        float filaments=.28+lock.r*1.3;
        c*=mix(.857,filaments,.913);
        if(id==12.)c=mix(c,vec3(.46,.316,.235),.619*(1.-.74*lock.a));
        if(id==13.)c=mix(c,vec3(.399,.246,.195),.654*(1.-.66*lock.a));
        gloss=id==11.?.158:.029;
        directLight=.144+.68*directLight;
      }else if(id==1.||id==9.||id==17.){
        // Wrap the key slightly around skin and warm the shadow terminator.
        float scattered=clamp(dot(sun,n)*.61+.39,.0,1.);
        if(id==9.&&portraitUV.x<.0001&&portraitUV.y>.01&&portraitUV.y<.442){
           c=fromPolar(restPoint,portraitUV.y,c);
        }else if(id==9.&&portraitUV.x>.0001){
          vec3 tex=texture2D(complexion,portraitUV).rgb*(255./141.);
          float area=smoothstep(.012,.056,restPoint.y+max(0.,restPoint.z-.024)*.4);
          float ao=dot(tex,vec3(.282,.59,.128));
          vec3 tint=mix(vec3(ao),tex,.782);
          c*=mix(vec3(1.),clamp(tint,.15,1.61),area*.911);
          vec2 v=restPoint.xy+vec2(.354,.185)*restPoint.z;
          float pores=noise(v*697.)-.5;
          vec2 blush=(abs(restPoint.xy)-vec2(.043,.098))/vec2(.021,.024);
          c+=area*(vec3(.052,.006,.003)*exp(-dot(blush,blush))+.038*pores*fade);
        }
        c*=1.+variation.w*.081;
        if(materialTint.w>1.1&&materialTint.w<1.4){
          vec2 skin=restPoint.xy+restPoint.z*vec2(.794,.746);
          float rough=noise(skin*711.)-.5;
          float warmth=noise(skin*136.)-.5;
          c+=fade*(vec3(.033,.023,.019)*rough+vec3(.046,.024,.017)*warmth);
          if(materialTint.w>1.24){
             // T lies along the three phalanges. A continuous coordinate
             // round the section puts the cuticle on the back of each
             // fingertip and the whorl on the pad.
             float t=portraitUV.x;
             float h=portraitUV.y;
             float a=2.*h-1.;
             float side=sqrt(max(.0,1.-a*a));
             float tip=step(1.28,materialTint.w);
             float root=.821+.047*side*side-.017*tip;
             float end=.966-.041*side*side;
             float edge=.681+.076*tip;
             float sd=max(max(root-t,t-end),.189*(side-edge));
             float aa=min(.029,.002+.691*fwidth(sd));
             float nail=step(.54,h)*(1.-smoothstep(-aa,aa,sd));
             float moon=1.-smoothstep(.006,.021+aa,t-root+.013*side);
             float rim=1.-smoothstep(.005,.017+aa,end-t);
             float cuticle=step(.54,h)*(1.-smoothstep(.001,.009+aa,abs(sd-.004)));
             float grooves=.0;
             for(int i=0;i<3;i++){
               float fold=abs(t-(i==0?.448:i==1?.513:.738)-.019*side-.011*warmth);
               grooves+=1.-smoothstep(.002,.012+aa,fold);
             }
             float pad=length(vec2((t-.874)*5.97,side+.03*sin(skin.x*673.)));
             float ridge=.5+.5*sin(112.*pad);
             float printFade=(1.-smoothstep(.011,.051,fwidth(pad)))*(1.-smoothstep(.331,.92,pad))*(1.-h);
             c*=1.-.221*cuticle-.123*grooves+.069*(ridge-.5)*printFade;
             vec3 plate=c*vec3(.921,1.097,1.12)+vec3(.043,.054,.046);
             plate=mix(plate,vec3(.934,.836,.683),.216*moon+.351*rim);
             c=mix(c,plate,nail);
             nails=nail;
             n=normalize(n+(1.-nail*.76)*vec3(.054,.034,.071)*rough);
          }
        }
        if(id==1.&&restPoint.y>.34)c*=.782+.027*smoothstep(.383,.442,restPoint.y);
        if(id==9.){
          float shadow=1.-smoothstep(-.036,.036,restPoint.y);
          c*=1.-.191*shadow;
        }
        c+=vec3(.046,.012,.007)*(1.-directLight);
        directLight=.67*scattered+.33*directLight;
        gloss=.093+.109*nails;
        if(id==9.&&materialTint.w<9.){
          // The thin tear film follows a separate ring along the lid.
          float line=clamp(9.-materialTint.w,.0,.441);
          float tear=smoothstep(.053,.314,line);
          float duct=smoothstep(.038,.091,restPoint.z)*(1.-smoothstep(.0171,.0232,abs(restPoint.x)));
          float glaze=(.523+.44*max(.0,n.y))*tear;
          c=mix(c,vec3(.594,.252,.218),(.179+.47*duct)*tear);
          c+=vec3(.221,.232,.214)*glaze*glaze*fade;
          gloss+=.231*tear;
        }
        // Dark mucosa. The inner mouth has its own disconnected UV
        // island which never receives the cheek and forehead albedo.
        if(id==9.&&portraitUV.x<.0001&&portraitUV.y>.99){
           c*=vec3(.221,.085,.077);
           gloss=.006;
        }
      }${enamel}
      else if(id==2.||id==10.){
        c*=.74+.24*max(.0,n.y);
        float kind=materialTint.w-2.;
        if(kind>.055&&kind<.381){
           float cell=restPoint.y*92.;
           float broad=step(.176,kind);
           float wave=sin(cell+abs(restPoint.x)*46.);
           float band=.5+.5*sin(restPoint.x*336.+wave*(1.-broad)*2.64);
           float twist=(1.-broad)*(.119*wave+.281*sin(cell*.5+restPoint.x*57.))*smoothstep(.019,.083,-restPoint.y);
           float weight=1.-smoothstep(.01,1.44,fwidth(cell));
           c*=1.321+weight*(twist+.421*(band-.5));
           directLight=.182+.651*directLight;
        }
        if(fade>.0)c+=fade*.037*noise(vec2(restPoint.x*690.+restPoint.z*216.,restPoint.y*120.));
        gloss=.083;
      }else if(id==8.){
        c=irisColor(c,restPoint,d,portraitUV);
        gloss=.043;
        directLight=directLight*.47+.187;
      }else if(id==5.){
        gloss=.62;
        vec3 reflection=reflect(-view,n);
        c+=.126*air(reflection);
        float trim=materialTint.w-5.;
        if(trim>.166&&trim<.284){
           // Warm awnings below the horizon, cool sky and bright
           // streaks of the station roof in the upper lens.
           float fresnel=1.-max(.0,dot(n,view));
           float street=smoothstep(-.017,.043,reflection.y-.081);
           vec3 env=mix(vec3(.07,.055,.043),vec3(.286,.347,.373),street);
           float k=reflection.y-.089*reflection.x+.017*reflection.z;
           float windows=1.-smoothstep(.017,.028,abs(k-.226));
           windows*=smoothstep(.054,.14,abs(fract(reflection.x*8.3)-.5));
           c=mix(c,env,.182+.159*street+.243*fresnel*fresnel);
           c+=day*vec3(.317,.263,.184)*windows*fade;
           gloss=.877;
        }else if(trim>.316){
           c+=vec3(.18,.17,.154)*smoothstep(.0,.241,reflection.y);
           gloss=.928;
        }else if(trim>.062){
           c*=vec3(1.03,.91,.812)+.071*variation.xyz;
           gloss=.317;
        }
      }else if(id>=3.&&fade>.0){
        vec2 coord=vec2(restPoint.x+restPoint.z*.63,restPoint.y);
        vec2 weave=coord*vec2(184.,157.);
        fiber=noise(weave)-.5;
        float t=.67*noise(coord*68.)+.33*noise(coord*29.);
        c*=1.+(.23*fiber+.14*(t-.5))*fade;
        if(id==7.){
          float stripe=1.-smoothstep(.398,.47,abs(fract(coord.y*17.)-.5));
          c=mix(c,vec3(.78,.745,.65),.54*(1.-stripe));
        }
        if(materialTint.w>4.06&&materialTint.w<4.4){
          float type=materialTint.w-4.;
          vec3 pt=restPoint;
          float a=atan(pt.x,(pt.z+.006)*.781);
          float az=a/6.2831853;
          float f=az*72.;
          float rib=pow(.5+.5*cos(6.2831853*f),2.);
          float y=pt.y;
          float line=length(pt.xz*vec2(1.24,1.));
          if(type<.25||type>.291){
             float shade=.813+.224*variation.w;
             vec3 dye=variation.y<-.39?vec3(.784,.493,.281):
                variation.x<-.4?vec3(.353,.433,.304):vec3(.242,.357,.412);
             c=mix(c,dye*shade,.213+.438*variation.z*variation.z);
          }
          #ifndef STREET_CAST
          ${stitch}
          if(type>.294&&type<.347){
             float width=fwidth(f);
             float ravel=1.-smoothstep(.32,.75,width);
             float grain=.5+.5*sin(y*1942.+3.*sin(6.283*f));
             c*=1.+((rib-.41)*.512+.175*(grain-.5))*ravel;
             c*=1.-.133*smoothstep(.201,.211,y);
             n=normalize(n+vec3(cos(a),0.,-sin(a))*(rib-.386)*.28*ravel);
          }else if(type>.238&&type<=.294){
             float r=line+.00041*sin(21.*a);
             float curl=1.-smoothstep(.0,.27,abs(n.y));
             float woof=mix(r,y,curl)*298.;
             float weave=.5+.5*sin(6.283*woof);
             c*=1.+(.5-weave)*.289*(1.-smoothstep(.26,.68,fwidth(woof)));
          }else if(type>.159&&type<=.238){
             vec2 q=vec2(pt.x,pt.y+pt.z*.512);
             q=vec2(q.x+q.y,q.x-q.y);
             vec2 check=abs(fract(q*vec2(29.,34.))-.5);
             float wool=(1.-smoothstep(.025,.083,min(check.x,check.y)));
             float cut=sin(q.x*1761.+6.*abs(fract(q.y*127.)-.5));
             c*=1.+(.246*wool-.041-.107*cut)*fade;
          }else if(type<=.159){
             float seam=abs(fract(az*6.+.5)-.5);
             float ridge=(1.-smoothstep(.004,.023,seam))*smoothstep(.108,.16,y);
             float stitch=1.-smoothstep(.001,.013,abs(seam-.031));
             float needle=smoothstep(.421,.52,fract(y*247.+line*136.));
             c*=1.-.306*ridge+.448*stitch*needle;
          }else c*=.892+.159*sin(y*2132.)*fade;
          #endif
        }
        c*=1.-.177*smoothstep(.62,.8,storm);
        gloss=.024;
      }
      ${armLight}
      float key=direct(vPos);
      float initialKey=key;
      if(materialTint.w>4.06&&materialTint.w<5.4)key=mix(.854,key,.31);
      if(id==9.||id==8.||id==6.||(id>=10.&&id<15.)||(id==1.&&restPoint.y>.442))key=mix(.92,key,.243);
      if(id>=15.){
        // Smooth out the changing slope of the shadow receiver across
        // small folds. Most of its fill light comes from the open sky.
        key=mix(.892,key,.524+.201*directLight);
      }
      if(materialTint.w>1.1&&materialTint.w<1.4)key=mix(.89,key,.249);
      if(id==1.&&restPoint.y>.412)key=mix(.92,key,.243);
      float soft=clamp(.665+.162*n.y+.427*directLight,.42,1.25);
      float sheen=pow(1.-clamp(dot(n,view),.0,1.),3.);
      vec3 halfway=normalize(view+sun);
      vec3 lighting=vec3(soft)+vec3(.035,.012,-.009)*directLight;
      vec3 spec=vec3(1.,.882,.704)*gloss*pow(max(0.,dot(n,halfway)),id==5.?135.:43.);
      vec3 room=vec3(.0);
      interiorLight(eye+vPos,c*lighting,.0,key,room);
      vec3 colour=lit(c*lighting+spec+.034*sheen)*key+room;
      if(materialTint.w>1.1&&materialTint.w<1.4){
        float front=.31+.33*max(.0,n.y)+.21*max(.0,dot(n,view));
        // Keep the naturally warmer fingertips in the same exposure
        // as the forearm. The close camera can still catch a nail.
        colour*=.997;
        colour+=c*vec3(.071,.064,.057)*front*mix(.319,.644,day);
      }
      vec3 local=vPos+eye;
      if(abs(local.z-(${peach.z}.))<53.&&abs(local.x-(${peach.x}))<76.){
        vec3 fair=local-vec3(${peach.x},110.,${peach.z}.);
        float dance=length(fair.xz-vec2(21.345,3.49));
        float booth=abs(abs(fair.x+14.)-8.34);
        float road=1.-smoothstep(32.,39.,abs(fair.z-9.));
        float lantern=exp(-.057*booth*booth)*road;
        float crown=1.-smoothstep(7.,16.,dance);
        float venue=max(lantern,crown);
        float wash=mix(.318,.817,venue)+.145*max(.0,n.y);
        vec3 warm=vec3(1.091,.762,.456);
        vec3 cool=vec3(.341,.548,.839);
        vec3 litSide=normalize(vec3(-sign(fair.x+14.),.371,.217));
        float fill=.5+.5*dot(n,litSide);
        float edge=pow(1.-clamp(dot(n,view),.0,1.),2.);
        vec3 spill=c*mix(cool,warm,.415+.532*fill);
        float dark=1.-smoothstep(.091,.782,day);
        colour+=wash*(.167+.942*dark)*spill;
        colour+=vec3(1.,.767,.496)*(.107*edge+.019*fill)*dark;
        vec3 pit=fair-vec3(${tent.x},.411,${tent.z});
        if(dot(pit.xz,pit.xz)<158.){
           float actor=smoothstep(2.46,4.06,pit.y);
           vec3 amber=vec3(1.,.758,.431)*max(.0,dot(n,normalize(vec3(.728,.358,-.661))));
           vec3 white=vec3(.419,.539,1.)*max(.0,dot(n,normalize(vec3(-.881,.527,.737))));
           float stage=.474+.427*actor;
           vec3 spot=(amber+white)*(.912+actor*.532);
           colour=colour*.292+c*(spot*stage+vec3(.643,.469,.593)*(.357+.472*actor))+.039*edge;
        }
      }
      vec3 shop=local-(local.x<0.?vec3(-22052.495,24.114,29670.9):vec3(38278.838,27.959,4670.9));
      if(abs(shop.x)<9.45&&abs(shop.z)<5.49&&abs(shop.y)<5.23){
        vec3 lamp=normalize(vec3(-.217,.625,.407));
        float ceiling=.593+.417*max(.0,dot(lamp,n));
        colour+=c*vec3(.993,.799,.617)*ceiling*(.309+.581*(1.-day));
      }else colour+=streetFace(c,n,.214)*.94;
      if(abs(vPos.z+eye.z+19299.)<62.&&abs(vPos.x+eye.x+4287.)<82.)colour+=c*(1.-day)*.562;
      if(abs(local.y-1057.3)<2.&&aboard<.5)colour+=c*vec3(.613,.484,.37)*(.08+.717*(1.-day));
      if(abs(local.y-4561.)<4.&&abs(local.z-49930.)<46.){
        vec3 lamp=normalize(vec3(-.171,.821,-.412));
        float front=dot(lamp,n);
        float overhead=.817+.219*front;
        colour=c*vec3(1.079,1.031,.953)*overhead+spec*.381+.074*sheen;
      }
      ${arcadeLight}
      if(aboard>.5)colour+=vec3(.851,.691,.422)*c*(.157+.652*(1.-day))*(.84+.231*n.y);
      colour+=localSpill(local,n,c,view,d);
      colour=portraitLight(local-gardenOrigin,c,n,colour,directLight,initialKey,sheen);
      colour+=passingLights(vPos)*.22+stallLight(local,c);
      vec3 car=(local-cabInterior[3].xyz)*mat3(cabInterior);
      if(abs(car.z)<6.5&&abs(car.x)<1.75&&car.y>.196&&car.y<3.2) {
        // Incandescent ceiling lights, reflected warmth off the old
        // bodywork and soft window light on the face nearest the glass.
        float inside=1.-smoothstep(1.17,1.75,abs(car.x));
        vec3 facing=n*mat3(cabInterior);
        float z=abs(car.z);
        float nearest=z>4.09?5.037:min(2.,floor(z/1.563+.5))*1.563;
        vec3 to=vec3(-car.x,3.014-car.y,sign(car.z)*nearest-car.z);
        vec3 key=normalize(to);
        float falloff=1./(1.+.589*dot(to,to));
        float warm=(.281+.489*(1.-day))*(.431+.361*max(.0,facing.y)+(.93+.813*dot(key,facing))*falloff);
        float west=.248+.48*max(0.,facing.x*sign(car.x));
        float brightness=.63+.28*max(.0,facing.y)+.28*max(.0,facing.z);
        float winter=clamp(1.-.211*storm-.36*(1.-day),.51,1.);
        vec3 lamp=vec3(1.113,.843,.593)*warm;
        vec3 tint=lamp+vec3(.971,.954,.923)*day*brightness*winter*(.401+.276*west+.16*day);
        float spot=pow(max(0.,dot(reflect(-key,facing),view*mat3(cabInterior))),23.);
        float contact=smoothstep(.889,1.286,car.y);
        vec3 coach=c*tint+(.741*lamp+.089)*gloss*spot+.024*sheen;
        coach+=clamp(colour,0.,1.25)*.192;
        colour=mix(colour,coach*(.726+.274*contact),inside);
      }
      if(shopOrigin.w>.5){
        vec3 q=local-shopOrigin.xyz;
        q.xz=mat2(shopAz.x,shopAz.y,-shopAz.y,shopAz.x)*q.xz;
        vec3 pos=vec3(q.x/shopSpace.x+.5,q.y/shopSpace.y,-q.z/shopSpace.z);
        if(all(greaterThan(pos,vec3(.0)))&&all(lessThan(pos,vec3(1.)))){
           vec4 fall=texture(shopLight,pos);
           vec3 front=vec3(shopAz.y,.0,shopAz.x);
           float keyFace=max(.0,dot(n,front));
           float daylight=fall.b*(.425+.477*keyFace);
           float amber=(.43+.32*fall.g)*(.92+.362*n.y+.281*keyFace);
           vec3 store=c*(vec3(1.064,.938,.786)*amber+lit(vec3(.923,1.,1.072))*daylight);
           store+=.174*spec+.021*sheen+colour*.137;
           colour=mix(colour,store,smoothstep(.0,.18,-q.z)*(1.-.211*fall.r));
        }
      }
      #ifndef STREET_CAST
      if(recitalOrigin.w>.5){
        // A porcelain pendant above the stage, a soft front light at
        // the lectern and a cooler bounce from the park. Several city
        // light probes overlap the pavilion. Keep their contribution
        // small enough for the musicians' faces to hold a half tone.
        vec3 seat=local-recitalOrigin.xyz;
        vec3 key=normalize(vec3(-.811,2.965,4.146)-seat);
        vec3 top=normalize(vec3(.0,3.812,.0)-seat);
        vec3 rim=normalize(vec3(.714,.281,-.589));
        float front=clamp(.194+.806*dot(n,key),.0,1.);
        float crown=max(.0,dot(n,top));
        float edge=pow(max(.0,dot(n,rim)),2.)*(.322+.678*sheen);
        vec3 spot=vec3(1.064,.858,.638)*(.527*front+.29*crown)
                  +vec3(.314,.294,.317)*(.83+.171*n.y)
                  +vec3(.173,.24,.379)*edge;
        float flash=pow(max(.0,dot(n,normalize(key+view))),29.);
        vec3 show=c*spot+(.051+gloss)*flash*vec3(.97,.85,.739)+.033*edge;
        show+=.128*min(colour,vec3(1.153));
        colour=mix(colour,show,1.-smoothstep(.15,.847,day));
      }
      #endif
      if(silverLight.z>.0){
         vec3 key=normalize(vec3(-.217,.625,.407));
         vec3 softbox=vec3(.998,.851,.702)*silverLight.x*(.511+.384*max(.0,dot(key,n)));
         vec3 fill=vec3(.27,.291,.32)*(.17+silverLight.y);
         float face=.36+.53*max(.0,dot(view,n));
         colour=c*(softbox+fill+vec3(.824,.734,.651)*(.21+.363*silverLight.x)*face)+.478*spec;
      }
      ${portraitPass}
      finish(atmos(colour,vPos),1.);
    }`
  const mask = `varying vec2 portraitUV; varying vec4 materialTint; uniform sampler2D locks;
      void main(){if(materialTint.w>=13.5&&materialTint.w<14.5)discard;if(materialTint.w>10.5&&materialTint.w<13.5&&texture2D(locks,portraitUV).a<.46)discard;gl_FragColor=vec4(1.);}`
  articulatedMaterial = shader(
    `
    ${motionShader}
    ${lap}
    ${sleeveChart}
    ${form}
    uniform float lapFold;
    ${drape}
    uniform vec4 carryHair;
    ${upperLight}
    ${fingerCurl}
    attribute vec4 tint;
    attribute float joint;
    attribute vec4 alternate;
    uniform mat4 joints[15];
    uniform float grasp,visor;
    varying vec2 fibreAngles;
    uniform vec3 reflectedOrigin;
    uniform vec3 skinMix;
    uniform vec4 variation;
    varying vec2 portraitUV;
    varying vec3 outward;
    varying vec3 restPoint;
    varying vec4 materialTint;
    void main(){
      if(visor>.5&&joint==2.&&!casting){gl_Position=vec4(0.,0.,2.,1.);depth=1.;return;}
      mat4 pose=modelMatrix*joints[int(joint+.01)];
      outward=mat3(pose)*normal;
      restPoint=position;
      if(tint.w==17.||(tint.w>1.1&&tint.w<1.4))restPoint=forearmPoint(position,joint);
      if(joint==2.&&tint.w>10.5&&tint.w<14.5)restPoint=smileDelta;
      if(joint==2.&&tint.w>13.0001&&tint.w<13.4){
         float lane=(tint.w-13.)*32.;
         restPoint=vec3((fract(lane)-.05)/.9,.25*mod(floor(lane),5.),step(4.99,lane));
      }
      if(tint.w>8.002&&tint.w<8.5)restPoint.y+=.0035-(tint.w-8.)/64.;
      materialTint=tint;
      if(joint==2.&&tint.w>=8.&&tint.w<14.)materialTint.rgb*=keySide(mat3(pose),alternate);
      if(joint!=2.&&((tint.w>=1.&&tint.w<1.44)||tint.w==17.))materialTint.rgb*=skinMix;
      portraitUV=uv;
      // Preserve submillimetre detail even at the opposite end of the cylinder.
      vec3 local=joint==2.?changeFace(position,tint.w):position;
      if(joint==2.){
        vec3 localNormal=normal;
        individual(local,localNormal,variation);
        outward=mat3(pose)*localNormal;
      }
      if(tint.w==17.&&grasp!=.0){
        vec3 heldNormal=normal;
        graspItem(local,heldNormal,joint,tint.w,grasp);
        outward=mat3(pose)*heldNormal;
      }
      if((joint==11.||joint==14.)&&tint.w>1.25&&tint.w<1.32&&grasp>=4.&&alternate.w>0.){
        local=alternate.xyz;
        // The evening paper takes a little less space than the book.
        float hand=joint==14.?1.:-1.;
        float finger=tint.w>1.28?-.00651-.00123*hand:.00309-.00045*hand;
        local.x+=sign(local.x)*(grasp-4.)*finger*smoothstep(.11,.91,uv.x);
        vec3 shade=mod(floor(alternate.w*16777216./vec3(1.,256.,65536.)),256.)/127.5-1.;
        outward=mat3(pose)*shade;
      }else if(((joint==11.&&grasp>.0)||(joint==14.&&(grasp<.0||grasp>2.5)))&&tint.w>1.1&&tint.w<1.4&&dot(smileDelta,smileDelta)>.5){
        if(grasp>2.5){
          float grip=clamp(grasp-3.,.0,1.);
          local+=lidDelta*.113*grip;
          outward=mat3(pose)*mix(normal,smileDelta,grip);
        }else if(grasp>1.5){
          local+=partDelta*.113;
          outward=mat3(pose)*browDelta;
        }else{
          local+=lidDelta*.113*abs(grasp);
          outward=mat3(pose)*mix(normal,smileDelta,abs(grasp));
        }
      }
      else if((joint==11.||joint==14.)&&tint.w>1.24&&tint.w<1.32&&dot(smileDelta,smileDelta)>.5){
        // The unused hand hangs with a gentle curl, from the
        // index finger out towards the little finger.
        float flex=.394+.154*variation.y-.114*clamp(position.z/.032,-1.,1.);
        flex*=tint.w>1.28?.69:1.;
        local+=lidDelta*.113*flex;
        outward=mat3(pose)*mix(normal,smileDelta,flex);
      }
      vec3 q=(joints[int(joint+.01)]*vec4(local,1.)).xyz;
      if(tint.w>=15.){
        mat4 second=joints[int(floor(alternate.w))];
        q=mix(q,(second*vec4(alternate.xyz,1.)).xyz,fract(alternate.w));
        outward=mix(outward,mat3(modelMatrix*second)*normal,fract(alternate.w));
      }
      if(lapFold>.0&&looseHem(joint,tint.w,position.y)){
        float slope=sitFold(q,joints[1][3].xyz,lapFold);
        outward+=modelMatrix[1].xyz*(.706*slope*dot(modelMatrix[2].xyz,outward));
      }
      if(tint.w>9.&&tint.w<9.5){
        float w=clamp((tint.w-9.)/.431,.0,1.);
        vec4 collar=joints[0]*vec4(local+vec3(.0,.56,.022),1.);
        q=mix(q,collar.xyz,w);
        outward=mix(outward,mat3(modelMatrix*joints[0])*normal,w);
      }
      if(joint==2.&&hanging(tint.w,local)){
        vec3 now=mat3(joints[2])*normal;
        drapeHair(q,now,local,normal,joints[0],tint.w,carryHair);
        outward=mat3(modelMatrix)*now;
      }
      // Give both sides of the moving neckline the same tangent
      // at the seam. The head and the torso have independent topology.
      if((joint==0.&&tint.w==1.&&local.y>.35)||(joint==2.&&tint.w>=9.&&tint.w<9.5&&local.y<.0)){
        vec3 r=joint==2.?local+vec3(.0,.56,.022):local;
        float weight=smoothstep(.388,.447,r.y)*(1.-smoothstep(.501,.543,r.y));
        vec3 tangent=normalize(vec3(r.x,.014,(r.z-.021+.19*(r.y-.46))*1.32));
        outward=mix(outward,mat3(modelMatrix*joints[0])*tangent,weight);
      }
      // Only the root follows the station chart. Transform the pose
      // in its metric tangent frame, including near the solar axis.
      vec3 delta=mat3(modelMatrix)*q;
      float a=(modelMatrix[3].x-eye.x)/R;
      vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*delta.xy;
      vPos=bend(modelMatrix[3].xyz)+vec3(xy,delta.z);
      // Scalar alignment survives interpolation even across a hair
      // part where adjacent tangent vectors have opposite signs.
      fibreAngles=vec2(1.);
      if(joint==2.&&(tint.w>10.5&&tint.w<11.5||tint.w>13.5&&tint.w<14.5)&&dot(partDelta,partDelta)>.01){
        vec3 line=mat3(pose)*partDelta;
        if(hanging(tint.w,local)){
          line=mix(line,mat3(modelMatrix*joints[0])*partDelta,smoothstep(-.127,.188,-local.y));
        }
        vec3 cam=normalize(reflectedOrigin-vPos);
        vec3 sky=normalize(vec3(-.41,.738,.16)+cam*.653+sun*.503);
        vec3 cut=normalize(line);
        fibreAngles=abs(vec2(dot(cut,normalize(cam+sun)),dot(cut,normalize(cam+sky))));
      }
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
    }`,
    colour,
    { mask },
  )
  const stageColour = colour
    .replace('uniform vec4 variation;', 'varying vec4 variation;')
    .replace('uniform vec4 expression,fixation;', 'const vec4 expression=vec4(.0),fixation=vec4(.0);')
  ensembleMaterial = shader(ensembleShader, '#define STREET_CAST 1\n' + stageColour, { mask })
  for (let mat of [articulatedMaterial, articulatedMaterial.economy, articulatedMaterial.caster]) {
    mat.defaultAttributeValues.alternate = [0, 0, 0, 0]
    for (let name of channels) mat.defaultAttributeValues[name] = [0, 0, 0]
  }
  return articulatedMaterial
}
export function jointObject(g, mat, kind = 'citizen') {
  const ob = mesh(g, mat, 1)
  ob.userData.always = true
  ob.userData.kind = kind
  if (kind === 'citizen' || kind === 'spectator') ob.userData.rigidRadius = 2.204
  ob.userData.joints = jointMatrix()
  ob.layers.enable(1)
  const skinMix = (ob.userData.skinMix = new T.Vector3(1, 1, 1))
  const face = (ob.userData.face = new T.Vector4())
  const look = (ob.userData.look = new T.Vector4())
  const variation = (ob.userData.variation = new T.Vector4())
  ob.onBeforeRender = (renderer, scene, camera, geometry, m) => {
    U.joints.value = ob.userData.joints
    U.lapFold.value = seatedFold(ob.userData.joints)
    U.grasp.value = ob.userData.joints.grasp || 0
    U.visor.value = ob.userData.hiddenHead ? 1 : 0
    if (kind !== 'citizen' && ob.geometry.attributes.lidDelta)
      performanceAt(face, look, ob.userData.number ?? ob.id, U.clock.value)
    U.carryHair.value = followHair(ob, U.clock.value, U.storm.value)
    U.expression.value = face
    U.fixation.value = look
    U.variation.value = variation
    U.skinMix.value = skinMix
    const venue = ob.userData.recital
    if (venue) U.recitalOrigin.value.set(venue.x, venue.y, venue.z, 1)
    else U.recitalOrigin.value.w = 0
    m.uniformsNeedUpdate = true
  }
  return ob
}
// In a chair the hips and feet stay planted. Tilt from the waist and
// solve the hand positions from shoulder, elbow and wrist rotations.
export function hospitality(m, id, t, glance, role, scale, passenger = false, counter = null) {
  const serving = role === 'service' || role === 'maker' || role === 'vendor',
    talk = role === 'chat'
  const wave = Math.sin(0.689 * t + id)
  const nod = Math.sin(1.752 * t + id * 0.35)
  const breath = Math.sin(2.14 * t + id * 1.7)
  const task = role === 'maker' ? 1 : 0.0
  const focus = (1 + Math.cos(1.12 * t + id)) * 0.5
  const hip = serving
    ? 0.904 + 0.004 * breath
    : (passenger === 'bench' ? 0.498 : passenger === 'tram' ? 0.564 : passenger ? 0.604 : 0.464) / scale +
      0.087
  const read = counter ? smooth(0.021, 0.769, Math.sin(0.341 * t + id)) * counter.quiet : 0
  const lean = counter
    ? 0.094 + 0.092 * read
    : serving
      ? 0.068 + 0.077 * focus * task
      : 0.116 + 0.036 * wave + 0.014 * nod
  const turn = serving ? 0.082 * wave + 0.231 * task * nod : 0.074 * wave
  const set = (i, x, y, z, rx = 0, ry = 0, rz = 0) =>
    m[i].makeRotationFromEuler(rot.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  set(1, 0, hip, 0)
  set(0, 0.013 * wave, hip, 0.012, lean, turn, 0.01 * nod)
  const neck = bodyPoint.set(0, 0.561, 0.021).applyMatrix4(m[0])
  const pitch = serving
    ? (task ? 0.417 : counter ? 0.029 + 0.517 * read : 0.083) + 0.071 * nod
    : role === 'rest'
      ? 0.387 + 0.086 * wave
      : 0.063 + (talk ? 0.046 : 0.119) * nod
  set(2, neck.x, neck.y, neck.z, pitch, turn + 0.156 * wave + glance, -0.043 * wave)
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1
    const j = 3 + k * 3,
      arm = 9 + k * 3
    const x = side * 0.097
    const down = serving ? 0.039 * side : passenger === 'bench' ? 1.386 : passenger ? 1.335 : 1.478
    const kneeY = hip - 0.437 * Math.cos(down),
      kneeZ = 0.437 * Math.sin(down)
    set(j, x, hip, 0, -down, side * 0.056)
    const shin = serving ? 0.071 : 0.157 + side * 0.093
    set(j + 1, x, kneeY, kneeZ, shin, 0, -0.012 * side)
    set(
      j + 2,
      x,
      passenger ? kneeY - 0.421 * Math.cos(shin) : 0.089,
      kneeZ - 0.427 * Math.sin(shin),
      0,
      side * 0.139,
    )
    const shoulder = bodyPoint.set(0.191 * side, 0.43, 0.006).applyMatrix4(m[0])
    if (counter) {
      // Brace the weight against the counter with one hand and tend the
      // open book with the other. Targets follow the actual desk height.
      const active = counter.side * side < 0
      const motion = active ? read * (0.5 + 0.5 * Math.sin(1.21 * t + id)) : 0
      const indicate = active ? smooth(0.55, 0.97, Math.sin(t * 0.853 + id)) * (1 - counter.quiet) : 0
      const cross = active ? 0.123 - 0.052 * motion : 0.208 + 0.017 * wave
      const x = side * (cross - 0.043 * indicate)
      const y = counter.top / scale + 0.044 + 0.029 * motion + 0.184 * indicate + 0.003 * breath
      const z = 0.429 + 0.049 * motion - 0.095 * indicate
      lapPoint.set(x, y, z)
      reachDirection.set(0.631 * side, -0.717, -1)
      const hand = solve(m, arm, 0.307, 0.26, shoulder, lapPoint, reachDirection)
      const bend = active ? -1.459 - 0.211 * motion - 0.462 * indicate : -1.417
      set(
        arm + 2,
        hand.x,
        hand.y,
        hand.z,
        bend,
        -side * (active ? 0.507 : 0.241),
        side * (0.115 + indicate * 0.268),
      )
      continue
    }
    if (passenger) {
      // Between gestures, drop the forearms across the lap. One hand
      // lifts in conversation, the opposite elbow stays beside the body.
      const lead = (id & 1) === k
      const animated = role === 'chat' && lead
      const rise = animated
        ? smooth(-0.28, 0.91, Math.sin(t * 1.532 + id))
        : role === 'listen' && lead
          ? 0.103
          : 0
      const a = side * (0.12 + 0.025 * wave + rise * 0.035)
      const b = 0.778 + 0.179 * rise + 0.033 * nod * rise + 0.009 * wave + 0.024 * k
      const d = 0.222 + 0.059 * k + 0.186 * rise
      lapPoint.set(a, b, d)
      reachDirection.set(side * 0.731, -1, -0.632)
      const hand = solve(m, arm, 0.307, 0.26, shoulder, lapPoint, reachDirection)
      set(
        arm + 2,
        hand.x,
        hand.y,
        hand.z,
        -1.259 - 0.539 * rise,
        -side * 0.384,
        side * (0.613 - 0.264 * rise),
      )
      continue
    }
    const activity = role === 'maker' ? Math.sin(t * 3.24 + 0.87 * k) : Math.sin(t * 1.46 + side)
    const gesture = serving
      ? 0.34 + 0.284 * task + 0.201 * activity
      : talk
        ? 0.41 + 0.334 * activity
        : 0.089 + 0.05 * activity
    const lifting = smooth(0.74, 1, Math.sin(t * 0.71 + id + side * 2.41))
    const reach = serving
      ? task
        ? -0.733 - 0.213 * gesture
        : -0.762 - 0.026 * activity
      : -0.742 - 0.136 * gesture
    set(arm, shoulder.x, shoulder.y, shoulder.z, reach, turn + 0.066 * side, 0.083 * side)
    const elbow = bodyPoint.set(0, -0.307, 0).applyMatrix4(m[arm])
    const rotate = serving
      ? task
        ? -1.872 - 0.22 * gesture
        : -1.768 - 0.394 * lifting
      : -1.793 - 0.569 * gesture * lifting
    const across = turn - side * (0.338 - 0.12 * activity)
    set(arm + 1, elbow.x, elbow.y, elbow.z, rotate, across, 0)
    const wrist = bodyPoint.set(0, -0.26, 0).applyMatrix4(m[arm + 1])
    set(
      arm + 2,
      wrist.x,
      wrist.y,
      wrist.z,
      rotate + (serving && !task ? 0.468 : 0.316),
      across,
      side * 0.414,
    )
  }
}
export function residents(forms = new Map()) {
  const pool = [],
    canopies = umbrellas()
  const contact = contacts()
  const legs = footsteps()
  const mat = articulated()
  const grouped = !new URLSearchParams(location.search).has('separate')
  const members = grouped ? chorus() : null
  let troupe
  if (members) {
    uni('movement', members.palette)
    uni('actorShadowCull', true)
    troupe = mesh(members.g, ensembleMaterial, 1)
    troupe.visible = false
    troupe.userData.kind = 'ensemble'
    troupe.userData.bays = (eye, fast, planes, sphere, streets) => {
      const fineLight =
        !fast && U.hasDetail.value && U.actorShadowCull.value
          ? shadowBounds(U.sun.value, U.lightGrid.value, true, false)
          : null
      troupe.layers.mask = troupe.visible
        ? members.screen(eye, fast, planes, sphere, U.hasDetail.value, fineLight, streets, U.poseCull.value)
        : 0
    }
    troupe.onBeforeRender = () => {
      const bit = U.casting.value ? (U.detailCast.value ? 4 : 2) : 1
      members.select(bit, U.crowdContours.value && (bit === 2 || U.mirroring.value))
    }
  }
  function portraitView(obj, head, body, smallHead, smallBody) {
    let top = obj.userData.headView
    const view = pieces(head).head
    if (!top) {
      top = obj.userData.headView = mesh(view, mat, 1)
      top.userData.kind = 'sitter'
      top.userData.bays = () => {
        top.layers.mask = obj.layers.mask
      }
      top.onBeforeRender = obj.onBeforeRender
    }
    top.visible = true
    top.position.copy(obj.position)
    top.scale.copy(obj.scale)
    top.quaternion.copy(obj.quaternion)
    top.geometry = view
    obj.geometry = pieces(body).coat
    top.userData.glossContour = obj.userData.glossContour
    top.userData.crowdContour = smallHead && pieces(smallHead).head
    obj.userData.crowdContour = smallBody && pieces(smallBody).coat
  }
  let index = 0
  function place(p, x, z, seconds, number, angle, speed = 1.25, pose) {
    const id = mod(number, 24)
    const listener = pose?.coach || pose?.fair || pose?.cays ? U.eye.value : p
    const elevated = pose?.aboard === 'tram' || pose?.terminal
    let dx = (x - listener.x) * (elevated ? (15000 - listener.y) / 15000 : 1),
      dz = z - listener.z
    const distance = Math.hypot(dx, dz)
    const vertical = listener.y - (pose?.base ?? ground(x, z))
    if (vertical > 93 || distance > (U.fast.value ? 58 : 106)) return
    const side = Math.cos(angle) * dx - Math.sin(angle) * dz
    const forward = Math.sin(angle) * dx + Math.cos(angle) * dz
    const away = side < 0 ? -1 : 1
    if (
      (!pose || (pose.walk && !pose.steered && pose.role !== 'crew')) &&
      Math.abs(vertical) < 3 &&
      (p.mode === 'walk' || p.mode === 'drive' || p.mode === 'bike')
    ) {
      const steer =
        away * (1 - smooth(0.07, 0.79, Math.abs(side))) * (1 - smooth(0.28, 2.68, Math.abs(forward)))
      const clearance = pose?.walk && pose.seed == null ? 0.413 : 0.681
      x += clearance * Math.cos(angle) * steer * (pose?.terminal ? 15000 / (15000 - p.y) : 1)
      z -= clearance * Math.sin(angle) * steer
    }
    const dist = Math.hypot(distance, vertical - 1.36)
    const busy = pose?.borough || (pose?.shop >= 413052 && pose?.shop < 413500)
    const lod = pose?.flyer
      ? 2
      : pose?.coach
        ? dist < (U.fast.value ? 1.21 : 2.72)
          ? 2
          : dist < (U.fast.value ? 4.123 : 12.1)
            ? 1
            : 0
        : dist < (U.fast.value ? (busy ? 3.64 : 5) : busy ? 7.641 : 13)
          ? 2
          : dist < (U.fast.value ? (busy ? 8 : 12) : busy ? 22 : 31)
            ? 1
            : 0
    const crew = pose?.terminal && !!pose.role
    const apron = !crew && (pose?.role === 'service' || pose?.role === 'maker')
    const wheelhouse = pose?.role === 'motorman'
    const key =
      lod * 100 + id + (pose?.flyer ? 1800 : wheelhouse ? cabCostume : crew ? 800 : apron ? 400 : 0)
    if (!forms.has(key)) {
      const made = citizen(
        id,
        lod,
        apron,
        pose?.flyer ? pose.flyer : wheelhouse ? motorman() : crew ? agentUniform(id) : null,
      )
      forms.set(key, crew && !wheelhouse ? made : compactGarment(made))
    }
    const g = forms.get(key)
    let body = g
    let pattern = key,
      clothesKey = key
    if (pose?.borough && g.userData.neck) {
      const clothes = dressFor(id, pose.actor)
      const dressKey = lod * 100 + clothes
      if (!forms.has(dressKey)) forms.set(dressKey, compactGarment(citizen(clothes, lod)))
      body = forms.get(dressKey)
      clothesKey = dressKey
      if (body !== g) pattern = 16000 + id * 32 + clothes
    }
    let obj = pool[index]
    if (!obj) pool[index] = obj = jointObject(g, mat)
    index++
    obj.visible = true
    obj.geometry = body
    obj.userData.shoulders = body.userData.shoulders
    if (obj.userData.headView) obj.userData.headView.visible = false
    blendSkin(obj.userData.skinMix, g, body)
    obj.userData.boundPose = !crew && !!busy && !pose?.act
    obj.userData.number = id
    obj.userData.joints.grasp = 0
    obj.userData.weatherGear = false
    obj.userData.hiddenHead = pose?.hiddenHead
    const identity = subjectKey(number, pose)
    obj.userData.subject = identity
    obj.userData.sheltered = !!(pose?.indoors || pose?.aboard || pose?.terminal)
    obj.userData.variation.set(
      hash(identity, 23, 111) * 2 - 1,
      hash(identity, 83, 912) * 2 - 1,
      hash(identity, 93, 217) * 2 - 1,
      hash(identity, 9, 762) * 2 - 1,
    )
    obj.position.set(x, pose ? pose.base : pavementHeight(x, z), z)
    const focus =
      !pose?.coach &&
      dist < 8 &&
      listen(p, identity, id, elevated ? dx : x - p.x, vertical, z - p.z, angle, pose, speed)
    obj.rotation.set(0, angle + (focus?.body || 0), 0, 'YXZ')
    const size =
      pose && pose.seed == null
        ? apron
          ? 1.031
          : 0.984 + 0.034 * hash(id, 1, 751)
        : 0.936 + 0.167 * hash(id, 22, 51)
    const base = pose?.borough ? 0.5 * hash(identity, 16, 505) + 0.5 * hash(id, 42, 106) : hash(id, 42, 106)
    const weight = size * (0.885 + 0.226 * base)
    obj.scale.set(weight, size, weight)
    const glance = (1 - smooth(1.4, 4.09, dist)) * smooth(-1, 0.47, -forward) * clamp(-side, -0.48, 0.48)
    let awareness = 1
    obj.userData.inConversation = !!focus
    if (pose?.act) pose.act(obj, pose.subject, seconds)
    else if (pose && !pose.walk)
      hospitality(
        obj.userData.joints,
        id,
        seconds,
        glance + (pose.look || 0),
        pose.role,
        size,
        pose.aboard,
        pose.counter,
      )
    else {
      const travel = legs.at(identity, U.clock.value, x, z, obj.rotation.y, weight)
      if (dist < 13 || travel.fix !== undefined) {
        passingLook(
          travel,
          identity,
          distance,
          side,
          forward,
          vertical - 1.551 * size,
          p.mode === 'drive' ? smooth(1.22, 10, Math.abs(p.v || 0)) : 0,
        )
        awareness = travel.fix
      } else awareness = 0
      stride(
        obj.userData.joints,
        id,
        seconds,
        speed / size,
        clamp((travel.yaw || 0) + (1 - 0.561 * awareness) * (pose?.look || 0), -1.041, 1.041),
        pose?.grade,
        weight / size,
        identity,
        travel,
        clothesKey % 100,
      )
      if (pose) heelStrike(pose, travel)
    }
    if (pose?.encore) pose.encore(obj, pose)
    if (lod === 2) {
      const joints = obj.userData.joints[2].elements
      const towards = Math.atan2(-side, -forward) - (focus?.body || 0) - Math.atan2(joints[8], joints[10])
      const up =
        Math.atan2(vertical - size * (joints[13] + 0.124), Math.max(0.42, distance)) -
        Math.asin(clamp(joints[9], -1, 1))
      const near =
        awareness *
        (1 - smooth(2.817, 5.68, dist)) *
        smooth(0.067, 0.86, -forward) *
        smooth(0.124, 0.93, Math.cos(towards))
      performanceAt(
        obj.userData.face,
        obj.userData.look,
        Math.abs(identity % 96563),
        seconds,
        near,
        Math.sin(towards),
        up,
        pose?.role,
        U.day.value,
      )
      if (focus) acknowledge(obj.userData.joints, obj.userData.face, obj.userData.look, id, focus)
    } else {
      obj.userData.face.set(0, 0, 0, 0)
      obj.userData.look.set(0, 0, 0, 0)
    }
    if (pose?.dog) leadHand(obj, pose.dog, seconds)
    if (!pose?.terminal && !pose?.indoors) canopies.dress(obj, pose, id, identity, seconds, dist, lod)
    if (busy && (pose.indoors || pose.borough)) contact.take(obj, dist, pose.borough, pose.grade)
    // Use only pre-sewn garments. Synchronous fallback and bespoke
    // uniforms can simply retain their regular outline. A polished floor
    // keeps extra detail near the eye and when looking through a long lens.
    const paired = body !== g
    const simpler = lod > 0 && !U.fast.value && forms.has(clothesKey - 100) && forms.has(key - 100)
    const coat = simpler ? forms.get(clothesKey - 100) : null
    const head = simpler && paired ? forms.get(key - 100) : null
    obj.userData.crowdContour = coat
    obj.userData.glossContour =
      !!coat &&
      dist >
        Math.max(
          lod === 2 ? 3.9 : 10.8,
          U.motionSize.value.y * camera.projectionMatrix.elements[5] * (lod === 2 ? 0.0039 : 0.0097),
        )
    if (
      members &&
      busy &&
      lod < 2 &&
      !apron &&
      members.assign(pattern, lod, obj, paired ? g : null, coat, head)
    )
      obj.visible = false
    else if (paired) portraitView(obj, g, body, head, coat)
    return obj
  }
  function end() {
    contact.end()
    legs.finish()
    if (members) troupe.visible = members.close() > 0
    canopies.end()
    for (let i = index; i < pool.length; i++) {
      pool[i].visible = false
      if (pool[i].userData.headView) pool[i].userData.headView.visible = false
    }
    index = 0
  }
  return { place, end }
}
