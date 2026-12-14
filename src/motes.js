import * as T from 'three'
import { U, uni, mesh, shader } from './render.js'
import { rng, homeZ, ground, smooth } from './land.js'
import { cafes } from './roastery.js'

// World-locked: dust passes the lens when the player walks, and stays
// suspended in the shaft when the player turns. Two gentle draft fields
// carry individual fibres through the real occlusion of each window.
export function suspendedDust() {
  uni('airBox', new T.Vector4())
  uni('airRadius', new T.Vector3())
  uni('airDust', 0)
  uni('motePower', 1)
  const g = new T.InstancedBufferGeometry()
  const count = 1952,
    seeds = new Float32Array(count * 4),
    r = rng(683)
  for (let i = 0; i < seeds.length; i++) seeds[i] = r()
  const coords = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0])
  g.setAttribute('position', new T.BufferAttribute(coords, 3))
  g.setAttribute('particle', new T.InstancedBufferAttribute(seeds, 4))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.instanceCount = count
  const shade = shader(
    `
   attribute vec4 particle;
   uniform vec4 airBox;
   uniform vec3 airRadius;
   uniform vec2 pixels;
   uniform sampler2D shade, detailShade;
   uniform float motePower,airDust;
   varying vec2 cell;
   varying vec4 mote;
   void main(){
     cell=position.xy;
     vec3 q=particle.xyz;
     vec3 volume=vec3(15.,8.,15.);
     float t=clock*.617;
     vec3 drift=vec3(.061*t,-t*(.024+.024*particle.w),.031*t);
     drift+=.274*sin(6.283*q.yzx+vec3(.719,.57,.451)*t);
     drift+=.124*sin(21.4*q.zxy+vec3(1.43,1.17,1.084)*t);
     // Rebase to the room origin before doing sub-millimetre motion.
     vec3 location=eye-airBox.xyz;
     vec3 offset=volume*(fract(q+(drift-location)/volume)-.5);
     vec3 walls=airRadius-abs(location+offset);
     float diffuse=smoothstep(.011,.372,min(walls.x,min(walls.y,walls.z)));
     float d=length(offset);
     float fade=smoothstep(.11,.736,d)*(1.-smoothstep(2.25,7.437,d));
     fade*=diffuse*(1.-smoothstep(3.18,3.999,abs(offset.y)));
     if(fade<.001){
       gl_Position=vec4(2.,2.,2.,1.);mote=vec4(.0);vPos=offset;depth=1.;return;
     }
     vec3 sunPoint=(sunProjection*vec4(offset,1.)).xyz*.5+.5;
     float light=textureLod(shade,sunPoint.xy,.0).x;
     float beam=smoothstep(-.00036,.00031,light-sunPoint.z);
     if(hasDetail){
       vec3 grid=sunSpace(offset);
       vec2 at=(grid.xy+lightGrid.zw)/18.+.5;
       float visible=textureLod(detailShade,at,.0).x;
       float fine=smoothstep(-.000271,.000231,visible-grid.z*.5-.5);
       beam=mix(beam,fine,1.-smoothstep(.28,.46,max(abs(at.x-.5),abs(at.y-.5))));
     }
     float facing=max(.0,dot(sun,offset/max(d,.01)));
     float strength=beam*day*(1.-.91*storm);
     float phase=.41+.33*facing+1.03*pow(facing,5.);
     float grain=particle.w;
     float flash=.39+.61*pow(abs(sin((q.y+.4)*clock*1.431+q.z*24.)),3.);
     float scale=clamp(2.51/max(.32,d),.27,2.17);
     float alpha=fade*flash*(.13+grain*grain)*(.072+1.33*strength*phase)*scale;
     vec3 tint=mix(vec3(.94,.711,.47),vec3(1.45,1.307,1.094),strength);
     mote=vec4(tint,clamp(alpha*motePower*airDust,.0,.952));
     float size=(.00123+.0031*grain)+max(.0,1.093-d)*.0026;
     float physical=max(size,2.28*d/max(1.,pixels.y*projectionMatrix[1][1]));
     vec3 axis=vec3(position.xy*physical,0.)*mat3(viewMatrix);
     vPos=offset+axis;
     gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
     depth=1.+gl_Position.w;
     placeDepth();
   }
  `,
    `
   varying vec2 cell;
   varying vec4 mote;
   void main(){
     float r=dot(cell,cell);
     float response=(1.-smoothstep(.08,.94,r))*.344+.656*exp(-7.5*r);
     finish(mote.rgb,response*mote.a);
   }
  `,
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  )
  const actor = mesh(g, shade, 3)
  actor.userData.always = true
  actor.userData.kind = 'motes'
  const rooms = [
    [32, homeZ - 37, 5.32, 4.29, 0.45, 3.288, 0.87],
    [-84, homeZ - 150, 5.32, 4.29, 0.45, 3.288, 0.87],
    [40, homeZ - 76, 7.36, 10.46, 0.58, 9.53, 0.96],
    ...cafes.map((site) => [site.x, site.z, 9.26, 5.42, 0.46, 5.04, 0.566]),
  ]
  return (fast, venue = null) => {
    actor.visible = false
    const eye = U.eye.value
    U.airDust.value = 0
    function show(x, y, z, a, b, h, depth) {
      const edge = Math.min(a - Math.abs(x - eye.x), b - Math.abs(z - eye.z), y + h - eye.y, eye.y - y)
      const amount = smooth(-0.717, 0.734, edge) * depth
      if (amount <= 0) return
      U.airDust.value = amount
      U.airBox.value.set(x, y + h * 0.5, z, depth)
      U.airRadius.value.set(a, h * 0.5, b)
      actor.visible = !fast && U.motePower.value > 0.001 && U.day.value > 0.03
    }
    if (venue) show(...venue)
    else
      for (const [x, z, a, b, off, h, depth] of rooms) {
        if (Math.abs(eye.x - x) < a + 1 && Math.abs(eye.z - z) < b + 1)
          show(x, ground(x, z) + off, z, a, b, h, depth)
      }
  }
}
