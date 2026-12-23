import { waterSurface } from '../../swell.js'
import { mesh, shader, U } from '../../render.js'
import { waterGrid, saltGrid, writeGrid, spatter } from './boil.js'

const varying = `
varying vec2 fluxPosition;
varying vec4 ride;
varying vec4 incoming;
varying float frothSlope;
`
export const waveVertex =
  waterSurface +
  varying +
  `
attribute vec4 course;
attribute vec4 pressure;
void main(){
  ride=course;
  incoming=pressure;
  vec2 q=position.xz;
  float age=course.z;
  float crest=course.w;
  float w=abs(course.x),s=course.y,power=pressure.x;
  float scale=.199+.15*age;
  float d=(w-crest)/scale;
  float ridge=exp(-.761*d*d);
  float n=sin((w-.116*s)*5.734-3.218*clock+.712*s)*sin(7.13*s+4.827*clock);
  float stem=(.91+.179*n+.39*pressure.y)*(.05+.114*power);
  float energy=power*(1.-smoothstep(.92,4.389,age));
  float wing=.37*min(1.,crest)*exp(-abs(w-.653*crest)*2.318);
  float behind=smoothstep(1.464,3.17,s);
  float thrust=behind*pressure.z*exp(-abs(w)/(.428+.33*age))*(1.-smoothstep(.2,1.581,age));
  float h=lakeAt(q,-4.).z+.0083+.008*windForce();
  h+=(ridge+wing)*energy*stem+(.137+.089*n)*thrust;
  frothSlope=clamp(-d*ridge*energy,-1.,1.);
  // Retain small spatial differences in the two high frequency bands
  // even at the far end of the habitat.
  fluxPosition=q-eye.xz;
  project(vec3(q.x,h,q.y));
}`
export const waveLight =
  varying +
  `
uniform sampler2D spindrift;
void main(){
  if(mirroring)discard;
  float age=ride.z;
  float power=incoming.x;
  float s=ride.y;
  float w=abs(ride.x);
  float ridge=ride.w;
  float blast=incoming.y;
  float rudder=incoming.w;
  float energy=(1.-smoothstep(1.73,5.49,age))*power;
  float shell=.174+.21*age;
  float run=smoothstep(1.281,3.328,s);
  float lateral=w-ridge;
  // Long rotating eddies advect the cloud. Smaller bubbles on each
  // slope travel a little faster. Use partially independent scales
  // so the cell boundary never repeats across the whole wake.
  vec2 f=fluxPosition;
  vec2 start=f*.1043+fract(eye.xz*.1043);
  vec2 current=vec2(-.019,.024)*clock;
  vec3 swell=texture2D(spindrift,start+current).rgb;
  vec2 bend=swell.xy-vec2(.524,.45);
  vec2 x=f*.269+fract(eye.xz*.269)+.079*bend;
  vec3 churn=texture2D(spindrift,x-current.yx*1.76-.027*age).rgb;
  vec2 push=churn.xy-vec2(.524,.45);
  vec2 y=f*.993+fract(eye.xz*.993)+.181*bend+.051*push;
  vec3 beads=texture2D(spindrift,y+current*4.039+.036*age).rgb;
  float bob=(bend.x+.51*bend.y)+.46*push.x;
  float p=(lateral+shell*(1.918*bob+.614*push.y))/shell;
  float charge=exp(-abs(p)*.984);
  float lift=.34+.816*power+.36*blast;
  float bubbles=.12+.65*churn.b+.37*beads.b;
  float body=1.-smoothstep(-.45,1.66,p);
  float rim=exp(-abs(p+.786)*.849);
  float behind=run*(.81*power+.419*incoming.z);
  float screw=.317+.481*age+.274*incoming.z;
  float plume=(w+(.216+.141*age)*bob-.271*age*rudder)/screw;
  float twist=.687+.313*sin(6.83*w-9.763*age+3.33*clock+4.773*push.y);
  float hollow=exp(-.91*abs(plume-.745));
  float core=exp(-.456*plume*plume);
  float trail=.36*body*run*power*(1.-smoothstep(.18,4.61,age));
  float recede=1.-smoothstep(.7,4.18,age);
  float ang=sin(7.17*w-7.37*age+3.502*clock+5.04*bob);
  float striae=1.-smoothstep(.067,.64,abs(bend.y+push.y+.093*ang-.18));
  float heat=(charge+.409*rim)*lift*(1.+.229*frothSlope)+.298*body*(.4+striae);
  heat+=behind*(core*(.681+.4*twist)+hollow*.724*striae);
  heat+=behind*(.57+.53*striae)*exp(-.88*abs(plume-1.489))*.47;
  float speck=churn.g*.378+beads.g*.162+churn.b*.149+beads.b*.117;
  float scatter=heat*(.38+.482*bubbles)+speck-.648+.638*push.x+.214*bend.y;
  float glaze=clamp(.61+.38*churn.g+.42*push.y-.247*bob,.372,1.);
  float veil=clamp((.467*charge+.251*body+.56*core*run)*(.831+.417*bob),0.,1.);
  float cloud=smoothstep(-.248,.689,scatter);
  float white=smoothstep(.099,1.379,scatter+.17*push.y);
  float brightness=clamp(.549*white+(.116+.183*cloud)*bubbles+.196*beads.b,.0,1.);
  float cover=energy*(.221*veil+.642*cloud+.213*white)*(.61+.39*recede)*glaze+.377*trail;
  cover*=1.-smoothstep(1.639,3.424,lateral/(.129+.079*power+.252*age));
  if(cover<.003)discard;
  vec3 water=mix(vec3(.119,.37,.389),vec3(.421,.763,.746),clamp(.461*veil+.32*bubbles+.186*bob,.0,1.));
  vec3 whitecap=mix(vec3(.628,.785,.815),vec3(.967,1.017,1.061),brightness);
  vec3 pigment=mix(water,whitecap,smoothstep(.141,1.11,brightness+.144*cloud));
  float blush=clamp(.186*frothSlope+.081*push.y+.232*beads.b,-.196,.211);
  vec3 tint=pigment*(.818+blush);
  vec3 reflected=lit(tint);
  reflected+=vec3(1.,.883,.677)*day*max(.0,dot(sun,normalize(-vPos)))*.082*white;
  finish(atmos(reflected,vPos),min(.973,cover));
}`

export const sprayVertex =
  waterSurface +
  `
attribute vec3 birthSite;
attribute vec4 impulse;
attribute vec4 spritz;
varying vec3 rainlet;
varying vec4 fall;
void main(){
  float age=impulse.w;
  float ttl=spritz.z;
  float kind=step(1.,spritz.w);
  vec3 v=impulse.xyz;
  vec3 centre=birthSite+v*age;
  centre.y-=4.59*age*age;
  // Salt mist slows in the air. The heavier droplets retain nearly
  // all their horizontal velocity and a much sharper glint.
  float drag=mix(.791,.136,kind);
  centre.xz+=age*age*(vec2(.17,.249)-v.xz*drag*.5);
  v.xz+=age*(vec2(.34,.498)-v.xz*drag);
  v.y-=9.18*age;
  float level=lakeAt(centre.xz,-4.).z;
  float ratio=age/ttl;
  float clear=centre.y-level;
  float wet=1.-smoothstep(.014,.083,level-centre.y);
  float tail=smoothstep(.0,.051,age)*(1.-smoothstep(.779,1.049,ratio));
  vec2 dir=(mat3(viewMatrix)*v).xy;
  float speed=max(length(dir),.001);
  dir=dir/speed;
  if(speed<.01)dir=vec2(0.,1.);
  vec2 crossAxis=vec2(-dir.y,dir.x);
  float r=spritz.x*(1.+ratio*(1.049-.61*kind));
  float stretch=r+min(r*2.26,speed*.0037)*(.331+.67*kind);
  vec3 q=vec3(crossAxis*r*position.x+dir*stretch*position.y,.0)*mat3(viewMatrix);
  rainlet=vec3(position.xy,tail*wet*spritz.y);
  fall=vec4(kind,smoothstep(.0,.177,clear),fract(spritz.w),ratio);
  project(centre+q);
}`
export const sprayLight = `
varying vec3 rainlet;
varying vec4 fall;
uniform sampler2D spindrift;
void main(){
  if(mirroring)discard;
  vec2 u=rainlet.xy;
  float r=dot(u,u);
  float seed=fall.z, life=fall.w;
  vec2 phase=seed*vec2(8.71,2.347);
  vec3 mist=texture2D(spindrift,u*vec2(.128,.073)+phase+vec2(.031,-.038)*life).rgb;
  vec3 dust=texture2D(spindrift,u*.314+phase.yx+life*.134+.033*mist.xy).rgb;
  float mask=1.-smoothstep(.026,1.,r*1.16+.27*(mist.b-.51));
  float holes=clamp(.161+.43*mist.x+.36*dust.b+.497*mist.b+.236*dust.g,.0,1.);
  float fine=smoothstep(.314,1.,.742*mist.g+.51*mist.b+.471*dust.b);
  float cloud=mask*(.169+.497*fine)*holes;
  // Break the ejected sheets down into individual droplets. Integrate
  // their footprint to a mean density once they drop below a pixel.
  vec2 cell=u*vec2(1.826,2.173)+phase*11.083;
  vec2 i=floor(cell);
  vec2 centre=vec2(hash(i),hash(i+vec2(113.,349.)))-.5;
  vec2 h=fract(cell)-.5-.53*centre;
  float radius=.049+.172*hash(i+552.47);
  float d=length(h);
  float aa=clamp(.46*length(fwidth(cell)),.009,.52);
  float beads=1.-smoothstep(radius-aa,radius+aa,d);
  float diffuse=smoothstep(.254,.52,aa);
  beads=mix(beads,.097*holes,diffuse);
  float veil=1.-smoothstep(.19,.997,r);
  float strength=rainlet.z*mix(cloud*.846+beads*.249*veil,beads*veil+.089*cloud,fall.x);
  if(strength<.003)discard;
  float glint=pow(max(0.,dot(normalize(vec3(h*5.1,.37)),mat3(viewMatrix)*sun)),9.);
  vec3 col=mix(vec3(.563,.742,.757),vec3(.94,.983,1.),.37*fall.y+.34*fine+.19*beads);
  col*=.818+.275*holes;
  vec3 light=lit(col)+day*vec3(1.,.951,.842)*glint*.737*(1.-diffuse);
  finish(atmos(light,vPos),min(.94,strength));
}`

export function wakes() {
  let wall, spray
  const add = (g, v, f, tag, layer) => {
    const part = mesh(
      g,
      shader(v, f, { transparent: true, depthWrite: false, forceSinglePass: true }),
      layer,
    )
    part.userData.kind = tag
    part.userData.always = true
    return part
  }
  return (p, offer) => {
    const moving = p.mode === 'boat' && p.boat?.path?.length
    if (!wall && (moving || offer)) {
      wall = add(waterGrid(), waveVertex, waveLight, 'wake', 5)
      spray = add(saltGrid(), sprayVertex, sprayLight, 'spray', 6)
      offer?.(wall)
      offer?.(spray)
    }
    if (!moving) {
      if (wall) wall.visible = spray.visible = false
      return
    }
    wall.visible = writeGrid(wall.geometry, p)
    spray.visible = spatter(spray.geometry, p, U.fast.value)
  }
}
