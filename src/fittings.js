import { prepared } from './preparation.js'
import { meshBytes } from './archive.js'
import { tv, television } from './television.js'
import { U, mesh, shader, scene } from './render.js'
import { indoorLight } from './sittingRoom.js'
import { upholster, furniturePack } from './upholstery.js'

const fabric = `
varying vec2 velvetUV;
uniform sampler2D velvet;
vec3 surface(){
  vec4 tex=texture2D(velvet,velvetUV);
  if(tex.a<.393) discard;
  return tex.rgb;
}
`
function cloth() {
  U.tvOn = tv.signal
  U.tvPicture = tv.film
  return shader(
    `
    varying vec2 velvetUV;
    attribute vec4 tint;
    varying vec4 upholstery;
    varying vec3 facing;
    void main(){
      facing=normal;
      upholstery=tint;
      velvetUV=uv;
      project(position);
    }
  `,
    fabric +
      indoorLight +
      television +
      `
    varying vec4 upholstery;
    varying vec3 facing;
    void main(){
      vec3 n=normalize(facing+vec3(.000001));
      float nl=dot(n,sun);
      float bounced=.794+.126*n.y+.246*max(.0,nl);
      vec3 c=surface()*upholstery.rgb*bounced;
      float visibility=direct(vPos);
      vec3 emission=vec3(.0);
      interiorLight(eye+vPos,c,upholstery.a>.539?91.:.0,visibility,emission);
      if(tvOn>.5&&upholstery.a>.46&&upholstery.a<.535){
        emission+=phosphor(velvetUV,eye+vPos,n);
      }
      vec3 eyeRay=normalize(vPos);
      float shine=pow(max(.0,dot(n,normalize(sun-eyeRay))),23.)*.044;
      finish(atmos(lit(c+shine)*visibility+emission,vPos),1.);
    }
  `,
    { mask: fabric + `void main(){surface();gl_FragColor=vec4(1.);}` },
  )
}
let pack, mat
export function install(home, items) {
  if (!mat) mat = cloth()
  if (!pack) {
    pack = prepared('furniture') || furniturePack(meshBytes(furnitureData))
    // Books in shelf rows use the reduced mesh even at full quality.
    pack.push(pack[1].map((m, i) => (i === 6 ? pack[0][i] : m)))
  }
  const far = upholster(home, items, pack[0])
  const obj = mesh(far, mat)
  obj.layers.enable(1)
  const data = obj.userData
  Object.assign(data, { kind: 'furnishings', far, fastNear: 2.5, highNear: 9.36, limit: 33, fastLimit: 19 })
  return {
    approach(p) {
      if (
        !data.near &&
        Math.hypot(p.x - (home.a ?? home.x), p.y - home.floor, p.z - (home.b ?? home.z)) < 23.76
      ) {
        data.near = upholster(home, items, pack[home.atrium ? 2 : 1])
      }
    },
    dispose() {
      scene.remove(obj)
      data.near?.dispose()
      far.dispose()
    },
  }
}
