import { U, mesh, shader } from './render.js'
import { umbrella, umbrellaHand, rainTilt, canopyChoice } from './rainGear.js'
import { Vector3 } from 'three'
import { unfurl, ribsVertex } from './valley/parasol.js'

export function umbrellas() {
  const parade=unfurl()
  const uniforms=Object.assign(Object.create(U),{shelterPose:{value:new Vector3()}})
  const forms = new Map(),
    pool = []
  let index = 0,
    cloth
  function material() {
    const m=shader(
      `
      ${ribsVertex}
      attribute vec4 tint;
      varying vec4 dye;
      varying vec3 local;
      void main(){
        local=dome(position);
        dye=tint;
        project((modelMatrix*vec4(local,1.)).xyz);
      }
    `,
      `
      varying vec4 dye;
      varying vec3 local;
      void main(){
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        float aa=max(length(dFdx(local)),length(dFdy(local)));
        vec3 v=normalize(-vPos);
        float light=.614+.284*max(0.,n.y)+.159*max(0.,dot(n,sun));
        float sheen=pow(1.-max(0.,dot(v,n)),2.76);
        vec3 base=dye.rgb;
        if(dye.w>.5){
          float clear=1.-smoothstep(.001,.013,aa);
          float wet=rainAir.x*(1.-smoothstep(.19,.89,rainAir.z));
          float phase=atan(local.x,local.z)*1.5915494;
          float seam=abs(fract(phase+.5)-.5);
          float w=length(local.xz);
          float binding=1.-smoothstep(.001,.016+aa,seam*w);
          float thread=sin(1341.*local.y+371.*local.x)*cos(1552.*local.z);
          base*=.977-.16*wet-.14*binding+clear*(.081*(noise(local.xz*311.)-.44)+.026*thread);
          float speed=clock*.597;
          float path=pow(noise(vec2(phase*41.,w*9.62-speed*4.)),9.);
          base+=vec3(.19,.215,.228)*wet*path*clear;
          base+=wet*.078*pow(abs(dot(v,n))+.0001,2.1);
          base+=vec3(.111,.127,.137)*sheen;
          base*=1.-.078*smoothstep(.478,.599,length(local.xz));
        }
        vec3 c=lit(base)*light*direct(vPos);
        c+=streetBounce(base)+passingLights(vPos)*.416;
        float glint=max(0.,dot(reflect(-sun,n),v));
        c+=vec3(.386,.383,.368)*pow(glint,41.)*day;
        finish(atmos(c,vPos),1.);
      }
    `,
      {mask:'void main(){gl_FragColor=vec4(1.);}'}
    )
    m.uniforms=m.economy.uniforms=m.caster.uniforms=uniforms
    return m
  }
  return {
    dress(actor, pose, id, identity, t, dist, lod) {
      // Open-air walkers carry umbrellas. Never take one into a shop or
      // place it in the path of an aisle, roof or cafe seating.
      if (
        !pose?.walk ||
        pose.hood ||
        pose.aboard ||
        pose.indoors || pose.dog || pose.terminal ||
        U.snowfall.value > 0.49 ||
        dist > 76
      )
        return
      const hand=parade.attend(identity,U.clock.value,U.rainLevel.value,U.rainAir.value.y,U.storm.value,U.snowfall.value)
      if (!hand || (!hand.lift && dist>32)) return
      actor.userData.weatherGear=true
      const colour = canopyChoice(identity)
      const level = dist < 7.2 && lod === 2 ? 2 : dist < 24 ? 1 : 0
      const key = colour + level * 10
      if (!forms.has(key)) forms.set(key, umbrella(colour, level))
      const geometry = forms.get(key)
      const grip = umbrellaHand(actor.userData.joints, id, t, hand.lift, hand.pull)
      let cover = pool[index]
      if (!cover) {
        if (!cloth) cloth = material()
        cover = pool[index] = mesh(geometry, cloth, 1)
        cover.userData.kind = 'umbrella'
        cover.userData.rigidRadius = 1.371
        cover.onBeforeRender=(r,s,c,g,m)=>{
          const h=cover.userData.motion
          uniforms.shelterPose.value.set(h.fan,.578+.422*h.lift,h.rock)
          m.uniformsNeedUpdate=true
        }
      }
      index++
      actor.updateMatrix()
      cover.userData.motion=hand
      cover.geometry = geometry
      cover.visible = true
      cover.position.copy(grip).applyMatrix4(actor.matrix)
      cover.scale.setScalar(actor.scale.y)
      rainTilt(cover.rotation, id, t, actor.rotation.y, hand.lift, hand.fan, hand.pull)
    },
    end() {
      parade.trim(U.clock.value)
      for (let i = index; i < pool.length; i++) pool[i].visible = false
      index = 0
    },
  }
}
