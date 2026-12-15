import { cafes, nearCafe } from './roastery.js'
import { cups } from './pastry.js'
import { shader, geo, mesh } from './render.js'

export function vapor() {
  const positions = [],
    uv = [],
    index = []
  for (let site of cafes)
    for (let [x, y, z] of cups) {
      const k = positions.length / 3
      for (let i = 0; i < 4; i++) positions.push(site.x + x, site.floor + y + 0.117, site.z + z)
      uv.push(0, 0, 1, 0, 1, 1, 0, 1)
      index.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  const paper = shader(
    `
    varying vec2 st;
    varying float seed,strength;
    uniform vec4 steep;
    void main(){
      st=uv;
      seed=hash(floor(position.xz*10.))*13.7;
      bool held=position.y==0.&&position.x==0.&&position.z==0.;
      strength=held?steep.w*.757:1.;
      vec3 pos=bend(position+modelMatrix[3].xyz);
      float size=held?.491:1.;
      vec3 right=vec3(1.,0.,0.)*mat3(viewMatrix);
      right=normalize(vec3(right.x,.001,right.z));
      vPos=pos+size*(right*((uv.x-.5)*.402)+vec3(.0,.451*uv.y,.0));
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      depth=gl_Position.w+1.;
      placeDepth();
    }`,
    `
    varying vec2 st;
    varying float seed,strength;
    void main(){
      if(length(vPos)>9.)discard;
      float phase=clock+seed;
      float h=st.y;
      float axis=(st.x-.5)+h*(.123*sin(h*5.-phase*.949)+.116*cos(h*4.2-phase*1.66));
      float curl=noise(vec2(axis*9.-phase*.279,h*7.646-phase*3.313));
      float v=noise(vec2(axis*15.+curl,h*6.6-2.123*phase));
      float x=axis+.084*(v-.46)+.064*sin(9.*h-2.42*phase+.43);
      float width=.064+.134*h;
      float plume=exp(-x*x/(width*width))*(.341*curl+.658*v);
      float soft=smoothstep(.0,.081,h)*(1.-smoothstep(.09,.988,h));
      float tiny=1.-smoothstep(4.,9.,length(vPos));
      finish(vec3(.807,.862,.873),.3*soft*tiny*plume*strength);
    }`,
    { transparent: true, depthWrite: false },
  )
  const actor = mesh(geo({ position: [positions, 3], uv: [uv, 2] }, index), paper, 3)
  actor.userData.always = true
  const cup = mesh(
    geo({ position: [Array(12).fill(0), 3], uv: [[0, 0, 1, 0, 1, 1, 0, 1], 2] }, [0, 1, 2, 0, 2, 3]),
    paper,
    3,
  )
  cup.userData.always = cup.userData.noCast = true
  cup.userData.kind = 'steam-cup'
  cup.visible = false
  return (p) => {
    actor.visible = !!nearCafe(p, 8)
    const plate = p.serving
    cup.visible = !!plate?.heat
    if (cup.visible) cup.position.copy(plate.surface)
  }
}
