import { C } from './land.js'
import { mesh, shader, geo, U } from './render.js'

// Cylindrical layers of broken cloud. Both near and far intersections can
// be seen, and an aircraft can pass through a layer and look down onto it.
export function cloudDeck() {
  const xSteps = 256,
    zSteps = 30
  let points = [],
    idx = []
  for (let j = 0; j <= zSteps; j++)
    for (let i = 0; i <= xSteps; i++) {
      points.push((i / xSteps - 0.5) * C, 0, (j / zSteps - 0.5) * 100000)
      if (i === xSteps || j === zSteps) continue
      const a = i + j * (xSteps + 1),
        b = a + xSteps + 1
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const g = geo({ position: [points, 3] }, idx)
  const layers = []
  for (let upper of [0, 1]) {
    let m = shader(
      `
      varying vec2 coords;
      varying vec3 radial;
      void main(){
        vec3 p=position;
        float phi=p.x/R;
        p.y=${upper ? 2910 : 1460}.+127.*sin(11.*phi+.00082*p.z)+184.*cos(6.*phi-p.z*.00037);
        coords=p.xz;
        float a=(p.x-eye.x)/R;
        radial=vec3(-sin(a),cos(a),.0);
        project(p);
      }`,
      `
      varying vec2 coords;
      varying vec3 radial;
      uniform sampler2D vapour;
      void main(){
        float d=length(vPos);
        if(d<160.||d>34400.)discard;
        vec3 ray=vPos/d;
        float tangent=abs(dot(ray,radial));
        vec2 u=coords/vec2(C,103200.)*${upper ? 4 : 7}.;
        u+=vec2(-.00029,-.000081)*clock+vec2(${upper ? 0.27 : 0.36},${upper ? 0.63 : 0.16});
        vec3 field=texture2D(vapour,u).rgb;
        vec3 whorl=texture2D(vapour,u*vec2(3.,6.)+vec2(clock*.000088,.19)).rgb;
        float cover=smoothstep(.14,.88,storm);
        float alpha;
        float silver=max(.0,dot(ray,sun));
        vec3 colour;
        ${
          upper
            ? `
          float strands=.52*field.x+.24*whorl.y+.24*texture2D(vapour,u*vec2(1.,7.)+field.xy*.23).b;
          alpha=smoothstep(.421-.18*cover,.756-.24*cover,strands)*(.22+.59*cover);
          colour=mix(vec3(1.06,1.11,1.13),vec3(.76,.81,.895),cover);
        `
            : `
          float shape=.52*field.r+.24*field.g+.15*field.b+.09*whorl.b;
          float threshold=mix(.672,.16,cover);
          float depth=smoothstep(threshold-.135,threshold+.172,shape);
          float thickness=clamp(.58+.32*(1.-tangent)+cover*.14,.0,1.);
          alpha=depth*thickness*(.64+.34*storm);
          float litEdge=0.;
          #ifndef ECONOMY
            vec3 nearSun=texture2D(vapour,u+vec2(.0032,.0069)).rgb;
            litEdge=clamp(dot(field-nearSun,vec3(1.7,1.18,.58)),-.29,.25);
          #endif
          float edge=1.-depth;
          float light=.96+.18*edge+.36*litEdge+.19*(whorl.y-.5)-.32*cover;
          if(dot(ray,radial)<.0)light+=.128;
          colour=vec3(light*.979,light,light*1.026)+vec3(1.,.82,.61)*edge*pow(silver,6.)*.46;
        `
        }
        float mist=mix(.17,.72,smoothstep(3600.,27300.,d));
        mist=mix(mist,.954,cover*smoothstep(1810.,7600.,d));
        colour=mix(lit(colour)+pow(silver,8.)*.27*day*(1.-cover),
          air(ray),mist);
        alpha*=smoothstep(160.,680.,d)*(1.-smoothstep(15600.,34000.,d));
        float rim=smoothstep(.01,.31,tangent);
        alpha*=rim*(1.-.82*smoothstep(.88,1.,storm));
        alpha*=1.-.66*smoothstep(7600.,17300.,d)*cover;
        finish(colour,alpha);
      }`,
      { transparent: true, depthWrite: false },
    )
    const o = mesh(g, m, upper ? 3.65 : 4.3)
    o.userData.always = true
    o.userData.kind = 'cloud deck'
    layers.push(o)
  }
  return (weather, fast, volumetric) => {
    layers[0].visible = !volumetric && weather !== 1 && (!fast || weather > 1)
    layers[1].visible = weather !== 1 && (!fast || (!!volumetric && U.motionClouds.value))
  }
}
