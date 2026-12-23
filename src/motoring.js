import * as T from 'three'
import { outfitLight } from './valley/keel/soft.js'
import { cabinRig, driverPose } from './grip.js'
import { mesh, shader, uni } from './render.js'

import { lightInCabin } from './motors/cabin/sun.js'
import { shoePose } from './pedals.js'
import { drivingGear } from './gloves.js'
export function gloveMaterial(marine = false) {
  const rig = marine ? 'skipperRig' : 'gloves'
  const projection = marine
    ? `
      deck=vPos;
      orientation=mat3(modelMatrix)*orientation;
      vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*vPos;
      float a=rel.x/R,halfSin=sin(a*.5),r=R-rel.y-eye.y;
      vPos=vec3(r*sin(a),rel.y+2.*r*halfSin*halfSin,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
      depth=1.+gl_Position.w;
      placeDepth();
  `
    : `
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      depth=1.+gl_Position.w;
      cabinDepth();`
  return shader(
    `
    uniform mat4 ${rig}[13];
    ${marine ? 'attribute vec4 flex;' : ''}
    attribute float joint,kind;
    attribute vec4 leatherLight;
    uniform vec4 ${marine ? 'seaGrip' : 'roadGrip'};
    attribute vec3 colour;
    varying vec4 surface;
    varying float weave;
    varying vec2 st;
    varying vec3 orientation;
    ${marine ? 'varying vec3 deck;' : ''}
    void main(){
      mat4 model=${rig}[int(joint+.5)];
      surface=vec4(colour,kind);
      st=uv;
      vec4 hand=${marine ? 'seaGrip' : 'roadGrip'};
      vec2 swing=joint<5.5?hand.xz:hand.yw;
      float loose=swing.y;
      float roll=mix(leatherLight.r,swing.x<0.?leatherLight.g:leatherLight.b,min(abs(swing.x),1.));
      weave=mix(roll,leatherLight.a,loose);
      vec3 at=position,facing=normal;
      ${
        marine
          ? `
      at.xz+=flex.xy*loose;
      facing.xz+=flex.zw*loose;`
          : ''
      }
      orientation=mat3(model)*facing;
      vPos=(model*vec4(at,1.)).xyz;
      ${projection}
    }`,
    `
    varying vec4 surface;
    varying float weave;
    varying vec2 st;
    varying vec3 orientation;
    ${marine ? 'varying vec3 deck;' : ''}
    ${marine ? '' : lightInCabin}
    void main(){
      int m=int(surface.a+.5);
      vec3 n=normalize(orientation);
      vec3 ray=normalize(vPos);
      float k=dot(n,sun);
      float edge=pow(1.-clamp(abs(dot(n,ray)),.0,1.),3.);
      float spec=pow(max(.0,dot(reflect(ray,n),sun)),18.);
      vec3 c=surface.rgb;
      float gloss=.118;
      // Unwrapped profiles run at very different scales. Integrate the
      // cuff ribs and thread towards their mean before the knit aliases.
      vec2 spread=sqrt(dFdx(st)*dFdx(st)+dFdy(st)*dFdy(st));
      float grainFade=1.-smoothstep(.41,1.63,length(spread*vec2(289.,144.)));
      if(m<4){
        vec2 grain=st*vec2(289.,144.);
        float mid=1.-smoothstep(1.27,3.76,length(spread*vec2(289.,144.)));
        c*=.9815+.211*grainFade*(noise(grain)-.5)+.099*noise(grain*.117)
           +.172*(1.-.8*grainFade)*mid*(noise(grain*.353)-.5);
        if(m==1){
          vec2 uv=st*vec2(28.,11.);
          uv.x+=.5*mod(floor(uv.y),2.);
          float punch=length(fract(uv)-.5);
          float panel=1.-smoothstep(.183,.231,abs(st.y-.453));
          float filterWidth=length(spread*vec2(28.,11.));
          float hole=mix(1.-smoothstep(.056,.146+.16*min(.5,filterWidth),punch),.033,smoothstep(.16,.51,filterWidth));
          float lip=smoothstep(.073,.116,punch)*(1.-smoothstep(.117,.166,punch));
          c*=1.+panel*(-.56*hole+.101*lip*(1.-smoothstep(.1,.29,filterWidth)));
          // A curved double welt falls away beside the knuckles.
          float run=abs(abs(st.x-.5)-.25)-.152+.041*sin(3.96*st.y+.728);
          float welt=min(abs(run),abs(run-.023));
          float grooves=1.-smoothstep(.0009,.006+min(.008,spread.x*.61),welt);
          float gate=smoothstep(.174,.321,st.y)*(1.-smoothstep(.573,.761,st.y));
          float pitch=.5+.5*cos(2.*3.14159265*(st.y*28.+.3));
          float thread=1.-smoothstep(.001,.0047,abs(run-.011));
          c*=1.+gate*(.291*thread*pitch-.32*grooves)*(1.-smoothstep(.004,.029,spread.x));
        }
        if(m==2){
          float pinch=st.y+.009*cos(12.56637*st.x)+.006*sin(25.13274*st.x);
          float line=min(abs(pinch-.481),abs(pinch-.691));
          float fold=(1.-smoothstep(.0,.018,line))*(1.-smoothstep(.013,.062,spread.y));
          c*=.919+.131*sin(st.y*3.14)-.235*fold;
          float pinky=abs(abs(st.x-.5)-.253);
          float lineEnds=smoothstep(.008,.158,st.y)*(1.-smoothstep(.82,.973,st.y));
          float rib=lineEnds*(1.-smoothstep(.019,.089,spread.x));
          float tack=mix(1.-smoothstep(.176,.414,abs(fract(st.y*31.)-.5)),.59,smoothstep(.007,.021,spread.y));
          c*=1.-.363*rib*(1.-smoothstep(.008,.031,pinky));
          c=mix(c,vec3(.795,.487,.301),.64*rib*tack*(1.-smoothstep(.0,.014,pinky)));
          c*=1.+.124*exp(-96.*abs(line-.018))*(1.-smoothstep(.015,.062,spread.y));
        }
        if(m==3){
          float seam=1.-smoothstep(.022,.084,abs(abs(st.y-.5)-.19));
          float thread=1.-smoothstep(.283,.391,abs(fract(st.x*44.)-.5));
          thread=mix(thread,.674,smoothstep(.006,.014,spread.x));
          c=mix(c,vec3(.889,.718,.478),.79*seam*thread);
        }
      }
      if(m==4||m==8){
        vec2 twill=st*vec2(256.,384.);
        float fiber=1.-smoothstep(1.17,4.48,length(spread*vec2(694.,641.)));
        float medium=1.-smoothstep(1.23,4.32,length(spread*vec2(256.,384.)));
        float grain=1.0245+.246*(noise(twill)-.5)*fiber+.085*sin(2.71*twill.x+twill.y*1.67)*fiber
                    +(.187-.14*fiber)*(noise(twill*.305)-.5)*medium;
        c*=grain;
        if(m==8){
          float offset=abs(st.x-.25);
          float panel=1.-smoothstep(.01,.011,offset);
          float teeth=(1.-smoothstep(.0018,.0026,offset))*(.5+.5*sin(st.y*831.4)*(1.-smoothstep(.0018,.0047,spread.y)));
          c=mix(c,vec3(.097,.138,.146)+teeth*.21,panel);
          c*=.78+.22*smoothstep(.01,.019,offset);
        }
        gloss=.061;
      }
      if(m==5){
        c*=.831+.254*sin(st.x*421.)*(1.-smoothstep(.0038,.0102,spread.x));
        gloss=.044;
      }
      if(m==6){
        float stamp=1.-smoothstep(.018,.084,abs(st.y-.853));
        gloss=.314*(1.-.79*stamp);
        c*=.934-.573*stamp;
      }
      if(m==7){
        vec2 twill=st*vec2(357.,211.);
        float fiber=1.-smoothstep(1.17,4.48,length(spread*vec2(675.,367.)));
        float grain=1.014+(.27*(noise(twill)-.5)+.078*cos(1.89*twill.x+twill.y*1.74))*fiber
                    +.163*(noise(twill*.307)-.5)*(1.-fiber)*(1.-smoothstep(1.12,4.22,length(spread*vec2(357.,211.))));
        float line=abs(abs(st.x-.5)-.481);
        float seam=1.-smoothstep(.001,.004,line);
        float shade=1.-smoothstep(.006,.01,abs(st.x-.5));
        float thread=1.-smoothstep(.28,.398,abs(fract(st.y*54.)-.5));
        c=mix(c*grain*(1.-.461*shade),vec3(.601,.468,.315),seam*thread*.591);
        gloss=.041;
      }
      float shade=clamp(.767+.286*n.y+.251*k,.217,1.13);
      ${marine ? 'shade*=.94;' : 'shade*=1.-.258*smoothstep(.34,.663,-vPos.y);'}
      c=c*shade+(.41*edge+spec)*gloss;
      ${
        marine
          ? outfitLight
          : `
      c*=mix(vec3(.202,.238,.312),vec3(1.,.977,.961)+vec3(.117,.026,-.114)*gold,day)*(1.-.228*storm);
      c+=vec3(.061,.086,.088)*exp(-3.78*abs(vPos.y+.367))*(1.-day)*(.64+.36*n.y);
      float directLight=throughGlass(vPos);
      float light=directLight*max(.0,k);
      if(m<4){
        // Oiled hide at the palm, a darker seam in the crease and
        // a soft lobe where the leather has polished against the rim.
        vec3 graphite=mix(vec3(.048,.043,.041),vec3(.317,.268,.226),c.r);
        graphite*=.9805+.247*(noise(st*vec2(321.,397.))-.5)*grainFade;
        float contact=1.-smoothstep(.07,.47,st.y);
        c=mix(graphite,c*.573,.15)*(1.-.31*contact);
        if(m==3)c+=vec3(.104,.038,.013)*.6;
        c+=spec*.14*light;
      }else if(m!=6)c*=vec3(.601,.527,.481);
      float visor=smoothstep(-.796,-.283,vPos.y);
      c*=.509+.327*visor;
      c*=.81+1.19*cabinTint()*light;
      c+=.056*edge*day+.104*spec*light;
      if(m==6)c+=.29*light;
      `
      }
      c*=mix(vec3(.409,.423,.447),vec3(1.),weave);
      finish(c,1.);
    }
  `,
    marine ? { mask: 'void main(){gl_FragColor=vec4(1.);}' } : {},
  )
}
export function drivingHands(daylight) {
  const rigs = [cabinRig(), cabinRig()]
  const seated = new T.Matrix4()
  const grip = new T.Vector4()
  uni('roadGrip', grip)
  uni('gloves', [...rigs.flat(), seated])
  const hands = mesh(drivingGear(), gloveMaterial(), 0)
  Object.assign(hands.userData, { always: true, cabin: true, kind: 'gloves' })
  daylight.add(hands, true)
  const attitude = new T.Matrix4()
  function hold(inside, q, steer, switchFoot, gas, posture, step, sight) {
    hands.visible = inside
    if (!inside) return
    attitude.makeRotationFromQuaternion(q).setPosition(posture)
    seated.copy(attitude)
    grip.set(steer, steer, 0, 0)
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      const grasp = step ? (side === step.hand ? step.closeGrip : step.firstGrip) : 1
      grip.setComponent(i + 2, 1 - grasp)
      const arm = driverPose(rigs[i], side, steer, grasp, sight)
      shoePose(arm, i ? 1 : -1, switchFoot, gas)
      for (let joint of arm) joint.premultiply(attitude)
    }
  }
  hold.part = hands
  return hold
}
