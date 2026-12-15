import { contractSheet } from './parkway/transfers.js'
import * as T from 'three'
import { U, shader, uni } from './render.js'
import { woods, ground, smooth } from './land.js'
import { autoColours } from './vehicles.js'
import { clearCoat } from './chrome.js'

// A small station registry with letterpress numbers for both bumpers.
function registrations() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')
  const letters = 'ACDEFGHKMNPRSTVW'
  g.textAlign = 'center'
  for (let i = 0; i < 32; i++) {
    const x = (i % 4) * 256,
      y = Math.floor(i / 4) * 64
    g.fillStyle = '#182431'
    g.fillRect(x, y, 256, 64)
    g.fillStyle = i % 5 ? '#e7e4cc' : '#e4ae4f'
    g.fillRect(x + 2, y + 2, 252, 60)
    g.fillStyle = '#223849'
    g.fillRect(x + 2, y + 1, 252, 16)
    g.fillStyle = '#f0e9c7'
    g.font = 'bold 13px sans-serif'
    g.fillText('M E R I D I A N', x + 128, y + 14)
    g.fillStyle = '#202837'
    g.font = 'bold 46px monospace'
    g.fillText(
      letters[i % 16] + letters[(i * 7 + 5) % 16] + ' · ' + (132 + ((i * 193) % 867)),
      x + 128,
      y + 55,
    )
    for (let a of [17, 239]) {
      g.fillStyle = '#899498'
      g.beginPath()
      g.arc(x + a, y + 9, 3, 0, Math.PI * 2)
      g.fill()
    }
  }
  const tx = new T.CanvasTexture(c)
  tx.anisotropy = 2
  return tx
}
export function environment(p, range) {
  const snow = smooth(410, 570, ground(p.x, p.z))
  const city = (1 - snow) * (1 - smooth(258, 461, range))
  const forest = (1 - snow - city) * smooth(0.466, 0.664, woods(p.x, p.z))
  U.horizon.value.set(Math.max(0, 1 - snow - city - forest), city, forest, snow)
}
const moving = `
    attribute vec4 tint;
    #ifdef PLATOON
      attribute vec4 positioning,spindle,controls,tone;
      varying vec4 enamel;
      varying vec3 drive;
      varying float indicator;
      vec3 swivel(vec3 p){
        vec3 a=spindle.xyz;
        return p+2.*cross(a,cross(a,p)+spindle.w*p);
      }
    #else
      uniform vec3 drive;
      uniform float steering;
      uniform vec3 motorCentre;
    #endif
    varying vec4 vc;
    varying vec2 st;
    varying vec3 local,worldN;
    void main(){
      #ifdef PLATOON
        enamel=vec4(tone.rgb,mod(tone.w,32.));
        indicator=floor(tone.w/32.)-1.;
        drive=controls.xyz;
        float steering=controls.w;
      #endif
      vc=tint;st=uv;
      vec3 q=position;
      vec3 n=normal;
      if(tint.w==55.||tint.w==61.){
        bool truck=tint.w==61.;
        vec2 axle=truck?uv:vec2(.37,sign(position.z)*1.44);
        vc.a=55.;
        mat2 spin=mat2(drive.x,drive.y,-drive.y,drive.x);
        q.yz=axle+spin*(position.yz-axle);
        n.yz=spin*n.yz;
        if(position.z>0.&&abs(steering)>.001){
          mat2 turn=mat2(cos(steering),sin(steering),-sin(steering),cos(steering));
          vec2 hub=vec2(sign(position.x)*(truck?axle.x*2.1:.852),axle.y);
          q.xz=hub+turn*(q.xz-hub);
          n.xz=turn*n.xz;
        }
      }
      #ifndef PLATOON
      if(tint.w==79.){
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
      local=q;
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
      if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
    }
  `
const coating =
  clearCoat +
  `
    varying vec4 vc;
    varying vec2 st;
    varying vec3 local,worldN;
    #ifdef PLATOON
      varying vec3 drive;
      varying vec4 enamel;
      varying float indicator;
    #else
      uniform vec3 drive;
      uniform vec4 enamel;
      uniform float indicator;
      uniform float inCoach;
    #endif
    uniform sampler2D registry,transfers;
    uniform highp samplerCube streetCube;
    uniform vec4 around;
    uniform vec4 streetEmitters[8];
    void main(){
      float id=floor(vc.a+.5);
      bool aboard=false;
      if(id==71.){
         id=51.;
         #ifndef PLATOON
         aboard=inCoach>.5;
         #endif
      }
      vec3 c=vc.rgb;
      float d=length(vPos);
      vec3 dir=normalize(vPos);
      vec3 n=normalize(worldN);
      if(dot(dir,n)>.0)n=-n;
      vec3 reflection=reflect(dir,n);
      float grazing=1.-clamp(-dot(dir,n),.0,1.);
      float angle=grazing*grazing*grazing*grazing;
      vec3 world=vPos+eye;
      float illumination=.711+.213*n.y+.352*max(-.32,dot(n,sun));
      vec3 emission=vec3(0.);
      float alpha=1.;
      bool coated=id==59.||id==60.;
      bool chrome=id==53.||(id==55.&&c.r>.33);
      if(id==50.||id==49.)c*=enamel.rgb;
      if(id==50.||id==51.||chrome||coated){
        bool glass=id==51.;
        float wet=storm>.71?1.:.0;
        float rough=glass?.73:chrome?2.17:2.56;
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
        float glint=pow(max(.0,dot(reflection,sun)),glass?467.:chrome?91.:184.);
        float sheen=glass?.398+.497*angle:chrome?.572+.32*angle:id==59.?.274+.45*angle:.105+.52*angle;
        if(!glass&&!chrome){
          float coat=smoothstep(.045,.87,grazing);
          sheen+=.086*coat+.069*wet;
          c*=.937+.095*coat;
        }
        c*=1.-sheen;
        emission=paint*sheen+glint*day*(1.-storm)*vec3(1.18,1.063,.856);
        if(glass){
          c*=vec3(.31,.41,.49);
          #ifdef WINDSCREEN
          alpha=aboard?.084+.284*angle:.599+.358*angle;
          emission*=aboard?.661:1.19;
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
      if(id>=76.&&id!=79.){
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
      if(id==62.)emission=c*(.17+.957*(1.-day));
      if(id==63.)emission=c*(.081+.49*(1.-day));
      if(id==52.){
        c*=.51;
        emission=vec3(1.37,.067,.017)*(.141+.34*(1.-day)+drive.z);
      }
      if(id==54.)emission=vec3(1.21,1.235,1.24)*(.22+1.09*(1.-day));
      if(id==57.)emission=vec3(.9,.29,.035)*(.119+.61*(1.-day));
      if(drive.z<-.5&&(id==52.||id==54.||id==57.))emission=vec3(.0);
      if((id==57.||id==52.||id==54.)&&local.x*indicator<-.625){
        c*=.24;
        emission=vec3(2.7,1.138,.047);
      }
      if(id==56.){
        vec2 uv=(vec2(mod(enamel.w,4.),7.-floor(enamel.w*.25))+.01+.98*st)*vec2(.25,.125);
        c=texture2D(registry,uv).rgb;
        emission=c*.17*(1.-day);
      }
      float shade=direct(vPos);
      float under=.582+.418*smoothstep(.004,.489,local.y);
      if(id==58.)shade=.766+.234*shade;
      vec3 colour=lit(c)*illumination*under*shade+emission;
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
      colour+=streetBounce(c)*.79+.43*passingLights(vPos);
      finish(atmos(colour,vPos),alpha);
    }
  `
export function trafficSkin() {
  const code = '#define PLATOON\n'
  return shader(code + moving, code + coating, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
}
export function coachwork() {
  uni('drive', new T.Vector3(1, 0, 0))
  uni('steering', 0)
  uni('inCoach', 0)
  uni('motorCentre', new T.Vector3())
  uni('indicator', 0)
  uni('horizon', new T.Vector4(1, 0, 0, 0))
  uni('enamel', new T.Vector4(1, 1, 1, 0))
  uni('registry', registrations())
  uni('transfers', contractSheet())
  return {
    body: shader(moving, coating, { mask: 'void main(){gl_FragColor=vec4(1.);}' }),
    windows: shader(moving, '#define WINDSCREEN\n' + coating, { transparent: true, depthWrite: false }),
  }
}
export function motion(ob, body) {
  const state = body?.userData || ob.userData
  if (!body) {
    state.wheels = new T.Vector3()
    state.enamel = new T.Vector4()
    state.colour = (id) => {
      const c = autoColours[id % 16]
      state.enamel.set((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, id % 32)
    }
  }
  ob.userData.kind = 'motor'
  ob.userData.rigidRadius = 3.3
  ob.onBeforeRender = (renderer, scene, camera, geometry, m) => {
    // Perform the subtraction before converting to GPU floats. At
    // the end caps the cabin used to jump several mm on every frame.
    U.inCoach.value = state.inCoach ? 1 : 0
    U.motorCentre.value.copy(ob.position).sub(U.eye.value)
    U.drive.value = state.wheels
    U.steering.value = state.steering || 0
    U.indicator.value = state.indicator || 0
    U.enamel.value = state.enamel
    m.uniformsNeedUpdate = true
  }
}
