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
    ${marine ? 'attribute vec4 flex;uniform vec2 pilotRelease;' : ''}
    attribute float joint,kind;
    attribute vec3 colour;
    varying vec4 surface;
    varying vec2 st;
    varying vec3 orientation;
    ${marine ? 'varying vec3 deck;' : ''}
    void main(){
      mat4 model=${rig}[int(joint+.5)];
      surface=vec4(colour,kind);
      st=uv;
      vec3 at=position,facing=normal;
      ${
        marine
          ? `
      float loose=joint<5.5?pilotRelease.x:pilotRelease.y;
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
      if(m<4){
        vec2 grain=st*vec2(289.,144.);
        c*=.873+.217*noise(grain)+.099*noise(grain*.117);
        if(m==1){
          vec2 uv=st*vec2(28.,11.);
          uv.x+=.5*mod(floor(uv.y),2.);
          float punch=length(fract(uv)-.5);
          float panel=1.-smoothstep(.183,.231,abs(st.y-.453));
          c*=1.-.43*panel*(1.-smoothstep(.077,.137,punch));
        }
        if(m==2){
          float line=min(abs(st.y-.481),abs(st.y-.691));
          float fold=1.-smoothstep(.0,.018,line);
          c*=.919+.131*sin(st.y*3.14)-.235*fold;
          float pinky=abs(abs(st.x-.5)-.253);
          c=mix(c,vec3(.727,.474,.286),.78*(1.-smoothstep(.0,.014,pinky)));
        }
        if(m==3){
          float seam=1.-smoothstep(.022,.084,abs(abs(st.y-.5)-.19));
          float thread=1.-smoothstep(.283,.391,abs(fract(st.x*44.)-.5));
          c=mix(c,vec3(.849,.69,.478),.78*seam*thread);
        }
      }
      if(m==4||m==8){
        vec2 twill=st*vec2(256.,384.);
        float grain=.894+.261*noise(twill)+.085*sin(2.71*twill.x+twill.y*1.67);
        c*=grain;
        if(m==8){
          float offset=abs(st.x-.25);
          float panel=1.-smoothstep(.01,.011,offset);
          float teeth=(1.-smoothstep(.0018,.0026,offset))*(.5+.5*sin(st.y*831.4));
          c=mix(c,vec3(.097,.138,.146)+teeth*.21,panel);
          c*=.78+.22*smoothstep(.01,.019,offset);
        }
        gloss=.061;
      }
      if(m==5){
        c*=.831+.254*sin(st.x*421.);
        gloss=.044;
      }
      if(m==6)gloss=.429;
      if(m==7){
        vec2 twill=st*vec2(357.,211.);
        float grain=.879+.27*noise(twill)+.078*cos(1.89*twill.x+twill.y*1.74);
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
        graphite*=.857+.247*noise(st*vec2(321.,397.));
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
      finish(c,1.);
    }
  `,
    marine ? { mask: 'void main(){gl_FragColor=vec4(1.);}' } : {},
  )
}
export function drivingHands(daylight) {
  const rigs = [cabinRig(), cabinRig()]
  const seated = new T.Matrix4()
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
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      const grasp = step ? (side === step.hand ? step.closeGrip : step.firstGrip) : 1
      const arm = driverPose(rigs[i], side, steer, grasp, sight)
      shoePose(arm, i ? 1 : -1, switchFoot, gas)
      for (let joint of arm) joint.premultiply(attitude)
    }
  }
  hold.part = hands
  return hold
}
