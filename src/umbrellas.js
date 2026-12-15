import { U, mesh, shader } from './render.js'
import { umbrella, umbrellaHand, rainTilt, canopyChoice } from './rainGear.js'
import { hash } from './land.js'

export function umbrellas() {
  const forms = new Map(),
    pool = []
  let index = 0,
    cloth
  function material() {
    return shader(
      `
      attribute vec4 tint;
      varying vec4 dye;
      varying vec3 local;
      void main(){
        local=position;
        dye=tint;
        project((modelMatrix*vec4(position,1.)).xyz);
      }
    `,
      `
      varying vec4 dye;
      varying vec3 local;
      void main(){
        vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
        vec3 v=normalize(-vPos);
        float light=.614+.284*max(0.,n.y)+.159*max(0.,dot(n,sun));
        float sheen=pow(1.-max(0.,dot(v,n)),2.76);
        vec3 base=dye.rgb;
        if(dye.w>.5){
          base*=.96+.06*noise(local.xz*311.);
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
    )
  }
  return {
    dress(actor, pose, id, identity, t, dist, lod) {
      // Open-air walkers carry umbrellas. Never take one into a shop or
      // place it in the path of an aisle, roof or cafe seating.
      if (
        !pose?.walk ||
        pose.hood ||
        pose.aboard ||
        U.rainLevel.value < 0.052 ||
        U.snowfall.value > 0.49 ||
        dist > 76
      )
        return
      if (hash(identity, 621, 308) < 0.156) return
      const colour = canopyChoice(identity)
      const level = dist < 7.2 && lod === 2 ? 2 : dist < 24 ? 1 : 0
      const key = colour + level * 10
      if (!forms.has(key)) forms.set(key, umbrella(colour, level))
      const geometry = forms.get(key)
      const grip = umbrellaHand(actor.userData.joints, id, t)
      let cover = pool[index]
      if (!cover) {
        if (!cloth) cloth = material()
        cover = pool[index] = mesh(geometry, cloth, 1)
        cover.userData.kind = 'umbrella'
        cover.userData.rigidRadius = 1.371
      }
      index++
      actor.updateMatrix()
      cover.geometry = geometry
      cover.visible = true
      cover.position.copy(grip).applyMatrix4(actor.matrix)
      cover.scale.setScalar(actor.scale.y)
      rainTilt(cover.rotation, id, t, actor.rotation.y)
    },
    end() {
      for (let i = index; i < pool.length; i++) pool[i].visible = false
      index = 0
    },
  }
}
