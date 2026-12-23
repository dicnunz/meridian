// Use exactly the same pose for the sun, the observer and the person
// reflected in brass and standing water. In this local chart there is no
// log depth or curvature. Render the clothed head from the public rig
// and use the inspection suit below the collar when wearing that outfit.
import * as T from 'three'
import { fieldSweep } from '../valley/people/materials.js'

const vertex=`
${fieldSweep}
uniform float layer,grip;
attribute vec4 tint;
attribute float joint;
varying vec3 albedo,viewNormal;
varying float emit;
void main(){
   bool closeKit=layer>1.5;
   bool hide=layer>.5&&!closeKit&&joint!=2.;
   hide=hide||(closeKit&&((joint==11.&&grip>.5)||(joint>15.&&grip<.5)||(joint>31.&&grip>1.5)));
   if(hide){gl_Position=vec4(2.,2.,2.,1.);return;}
   int index=int(mod(joint,16.)+.01);
   vec3 n=mat3(joints[index])*normal;
   vec3 q=closeKit?jointSweep(index,crankGrip(joint,grip,position),n):(joints[index]*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
   viewNormal=mat3(modelMatrix)*n;
   albedo=tint.rgb;
   emit=closeKit&&floor(tint.a*255.+.5)==11.?1.:0.;
}
`
const fragment=`
varying vec3 albedo,viewNormal;
varying float emit;
uniform vec3 sun;
uniform float day,storm;
void main(){
   // A rough or ruffled floor integrates an area of the silhouette.
   // Preserve its low-frequency colour and silhouette under the same
   // incident light. The orthographic pass uses this program for depth.
   vec3 n=normalize(viewNormal);
   if(!gl_FrontFacing)n=-n;
   float sunlit=max(.0,dot(sun,n))*(1.-.81*storm);
   vec3 fill=vec3(.093,.064,.045)+day*(vec3(.126,.161,.198)+
      vec3(.53,.417,.331)*sunlit);
   vec3 colour=albedo*albedo*fill;
   gl_FragColor=vec4(colour+emit*vec3(.571,.774,1.),1.);
}
`
export function visitor(u,local,origin){
  const wardrobe=new T.Group()
  const active={value:null}
  const grip={value:0}
  local.add(wardrobe)
  wardrobe.visible=false
  const stats={steps:0,casts:0,reflections:0}
  const foot=u.stepEnds.value.elements
  const spot=new T.Vector3()
  let body,coat,present=false
  function model(g,layer){
    const material=new T.ShaderMaterial({
      uniforms:{joints:active,layer:{value:layer},grip,sun:u.sun,day:u.day,storm:u.storm},
      side:T.DoubleSide,vertexShader:vertex,fragmentShader:fragment
    })
    const mesh=new T.Mesh(g,material)
    mesh.frustumCulled=false
    wardrobe.add(mesh)
    return mesh
  }
  // The public rig already exists when the local scene is surveyed.
  // Compile the shared depth/colour program without changing its pose,
  // showing the wardrobe or marking a footprint.
  function prepare(actor,sun){
    if(!actor?.visible||actor.position.distanceToSquared(origin)>=70*70)return
    if(!body)body=model(actor.geometry,0)
    sun.set(body.material,actor.geometry)
  }
  function update(actor,field){
    present=!!actor?.visible&&actor.position.distanceToSquared(origin)<70*70
    foot[15]=0
    if(!present)return
    if(!body)body=model(actor.geometry,0)
    body.geometry=actor.geometry
    wardrobe.position.copy(actor.position).sub(origin)
    wardrobe.quaternion.copy(actor.quaternion)
    const kit=actor.userData.coat
    const joints=active.value=actor.userData.joints
    if(kit&&!coat){
      const g=kit.geometry,subset=new T.BufferGeometry()
      // Share the published buffers across all passes. The vertex
      // program needs only four of the field coat's attributes.
      subset.setAttribute('position',g.attributes.position)
      subset.setAttribute('normal',g.attributes.normal)
      subset.setAttribute('tint',g.attributes.shadeCode)
      subset.setAttribute('joint',g.attributes.piece)
      subset.setIndex(g.index)
      coat=model(subset,2)
    }
    body.material.uniforms.layer.value=kit?1:0
    if(coat)coat.visible=!!kit
    grip.value=kit?field.y:0
    for(let j=0;j<4;j++){
      spot.set(0,-.086,j&1?.152:-.034).applyMatrix4(joints[5+3*(j>>1)])
      spot.applyQuaternion(wardrobe.quaternion).add(wardrobe.position)
      spot.toArray(foot,4*j)
      foot[4*j+3]=1
    }
    stats.steps++
  }
  function render(renderer,camera){
    if(!present)return renderer.render(local,camera)
    if(camera.isPerspectiveCamera)stats.reflections++
    else stats.casts++
    wardrobe.visible=true
    try { renderer.render(local,camera) }
    finally { wardrobe.visible=false }
  }
  return {stats,update,render,prepare}
}
