import { Vector4 } from 'three'
import { U, uni, mesh, shader } from '../../render.js'
import { streetProjection } from '../bitumen.js'
import { housePlan } from './census.js'
import { vestibule, corridorLength } from './portal.js'
import { bookplateShader } from '../stores/press.js'
import { loomShader } from './textile.js'

const envelope = `
uniform float guildWindow;
uniform vec4 gates,jamb;
centroid varying vec3 roomP,wall;
centroid varying vec2 grain;
flat varying vec4 finishId,strip;
flat varying vec2 field;
`
const vertex =
  envelope +
  streetProjection +
  `
attribute vec4 tint,facet;
attribute vec3 roundNormal;
attribute float slide;
void main(){
   vec3 p=position;
   float left=abs(slide);
   if(left>.001&&abs(jamb.y+1.-guildWindow)<.5){
      if(left<1.5)p.x+=slide*gates.x;
      else p.x+=sign(slide)*.924*(left<2.5?gates.y:gates.z);
   }
   if(!casting){
      finishId=vec4(tint.rgb/255.,tint.w);
      grain=uv;
      strip=facet*vec4(1./1024.,1./1024.,1./4096.,1.);
      roomP=p;
      wall=roundNormal;
      field=modelMatrix[0].xz;
   }
   if(jamb.x==1.) p.z*=jamb.w;
   streetscape(modelMatrix[3].xyz-eye+mat3(modelMatrix)*p);
}
`
const fragment =
  envelope +
  loomShader +
  bookplateShader +
  `
uniform sampler2D mill;
uniform vec4 switches;
vec3 woodGrain(vec2 p){
   vec2 uv=(vec2(3.,3.)+.03+fract(p)*.938)*.25;
   return textureGrad(mill,uv,.2345*dFdx(p),.2345*dFdy(p)).rgb*2.;
}
void main(){
  bool outdoor=jamb.x==.0;
  bool car=jamb.x==2.;
  bool hall=jamb.x==1.;
  vec3 c=finishId.rgb;
  float m=finishId.w;
  float id=floor(c.r*255.+.5);
  vec3 ray=normalize(vPos);
  vec3 I=vec3(dot(ray.xz,field),ray.y,dot(ray.xz,vec2(-field.y,field.x)));
  vec3 N=normalize(cross(dFdx(roomP),dFdy(roomP)));
  if(dot(wall,wall)>.001)N=normalize(wall);
  if(dot(N,I)>.0)N=-N;
  vec2 uv=abs(N.y)>.71?roomP.xz:abs(N.x)>.7?roomP.zy:roomP.xy;
  float grit=noise(uv*69.397)-.5;
  float spec=.09,metal=.0,light=.0;
  vec2 q=grain;
  if(m==2.||m==188.||m==1.||m==143.){
    spec=(m==2.?.479:.239)+.021*grit;
    metal=m==2.?.866:.471;
    float r=sin(uv.y*487.+11.212*noise(uv*16.1));
    c*=.799+.27*noise(uv*4.77)+.086*grit+.058*r*(1.-smoothstep(.002,.006,fwidth(uv.y)));
    if(m==188.){
       float glint=cos(roomP.y*3.7+roomP.x*3.4);
       c*=.973+.108*glint;
    }
  }else if(m==145.||m==140.){
    vec3 f=woodGrain(uv*vec2(1.19,.486));
    c*=.446+.571*dot(f,vec3(.416,.397,.187));
    spec=.176;
  }else if(m==142.){
    vec2 p=uv*14.4;
    float pattern=sin(p.x)*sin(p.y);
    c*=.977+.183*pattern+.094*grit;
    spec=.164;
  }else if(m==174.){
    vec2 p=roomP.xy;
    float r=cos(p.x*138.);
    float roll=cos(p.x*14.+p.y*9.646);
    c*=.73+.146*r+.291*roll;
    c+=vec3(.12,.072,.027)*smoothstep(.57,.791,sin(p.y*11.+r));
    light=.381;
    spec=.371;
  }else if(m==150.){
    vec2 g=uv*2.442;
    vec2 tile=mat2(1.,1.,-1.,1.)*g;
    vec2 p=abs(fract(tile)-.5);
    float b=max(p.x,p.y);
    float dotSize=smoothstep(.361,.41,min(p.x,p.y));
    float tone=hash(floor(tile));
    if(mod(floor(tile.x)+floor(tile.y),2.)<1.)c*=.857;
    c=mix(c,vec3(.143,.262,.228),dotSize);
    c*=.866+.192*tone-.283*smoothstep(.481,.499,b);
    c*=.938+.093*noise(g*4.);
    spec=.283;
  }else if(m==153.){
    float d=noise(uv+noise(uv*1.256)*.589+.13*noise(uv*7.76));
    c*=.869+.211*d-.21*(1.-smoothstep(.001,.094,abs(d-.491)));
    spec=.215;
  }else if(m==225.){
    c=plaque((vec2(83.,79.)+(q-.5)*109.)/vec2(544.,160.),jamb.y);
    light=.312;
    spec=.124;
  }else if(m==122.){
    vec3 e=vec3(.0);
    c=printFace(finishId.rgb,q,jamb.y,spec,e);
    light=.239;
  }else if(m==204.){
    c=plaque(q,jamb.y);
    light=.443;
    spec=.097;
  }else if(m==206.){
    c=letterPress(q,id);
    light=.262;
    spec=.143;
  }else if(m==205.){
    float n=id==47.?gates.w:id==46.?jamb.z:id;
    c=suiteLevel(q,n);
    light=hall?.137:.451;
    spec=.137;
  }else if(m==213.){
    c=tramPrint(q);
    spec=.163;
  }else if(m==169.||m==170.||m==211.){
    light=m==169.?1.128:m==211.?.751:1.672;
    c*=vec3(1.,.931,.723)*(.973+.057*grit);
    spec=.081;
  }else if(m==165.)spec=.369;
  else c*=.952+.142*grit;
  vec2 gap=min(q,strip.xy-q);
  vec2 bevel=clamp(1.-gap/.006,.0,1.);
  if(strip.w==2.){
    float a=1.-smoothstep(.003,.016,length(fwidth(q)));
    vec2 weight=bevel*sign(q-strip.xy*.5)*a;
    vec3 dx=dFdx(roomP),dy=dFdy(roomP);
    vec2 x=dFdx(q),y=dFdy(q);
    vec3 g=cross(dy,N),b=cross(N,dx);
    vec3 s=x.x*g+y.x*b,t=x.y*g+y.y*b;
    vec3 tangent=(s*weight.x+t*weight.y)*inversesqrt(max(1.e-24,max(dot(s,s),dot(t,t))));
    N=normalize(N+tangent*.667);
    c*=1.-.126*a*max(bevel.x,bevel.y);
  }
  vec3 nd=vec3(N.x*field.x-N.z*field.y,N.y,N.x*field.y+N.z*field.x);
  vec3 reflected=reflect(I,N);
  vec3 env=reflect(ray,nd);
  float fresnel=pow(1.-max(.0,-dot(N,I)),4.);
  float ao=.719+.281*smoothstep(-.031,.453,roomP.y);
  float dist=length(vPos);
  vec3 pos=roomP,src;
  float ambient=.116;
  if(outdoor){
    src=vec3(sign(pos.x)*1.563,1.826,-.543);
    ambient=.113+.19*day;
    if(abs(pos.x)<1.061)ambient*=.854;
  }else if(hall){
    float z=floor(clamp((pos.z-.145)/2.082,.0,3.))*2.082+1.186;
    src=vec3(.0,2.683,z);
    ambient=.147+.124*smoothstep(1.,2.411,pos.y);
    ao*=1.-.051*abs(pos.x);
  }else{
    src=vec3(.0,2.391,.0);
    ambient=.231+.19*smoothstep(.0,2.41,pos.y);
    ao*=1.-.089*abs(pos.x*pos.z);
  }
  vec3 beam=src-pos;
  float d=length(beam);
  vec3 aim=beam/max(.001,d);
  float diffuse=max(.0,dot(N,aim));
  float attn=(hall?1.231:car?1.538:.917)/(.801+d*d);
  vec3 warmth=vec3(1.,.671,.376);
  vec3 irradiance=vec3(.9,.669,.466)*ambient;
  irradiance+=warmth*attn*(.113+.886*diffuse);
  if(outdoor){
    float lightOfDay=day*(1.-.62*storm);
    irradiance+=vec3(.339,.371,.4)*lightOfDay*max(.21,.71+.31*N.y);
    irradiance+=vec3(.913,.846,.661)*max(.0,dot(nd,sun))*direct(vPos)*lightOfDay;
  }else if(hall){
    irradiance+=vec3(.261,.286,.324)*gates.x*day*(1.-smoothstep(.0,4.236,pos.z));
    float width=min(abs(pos.z-1.186),abs(pos.z-7.433));
    irradiance+=warmth*.331/(.83+width*width+(pos.y-1.741)*(pos.y-1.741));
  }else{
    irradiance*=.587+.413*switches.x;
  }
  vec3 base=c*ao*sqrt(max(vec3(.0),irradiance));
  float shaft=pow(max(.0,dot(aim,reflected)),(3.728+spec*31.)/(1.+2./(.678+d)));
  float s=pow(max(.0,reflected.y),3.)*.555;
  vec3 reflection=warmth*(shaft*attn*1.892+s+.19);
  reflection+=outdoor?air(env)*.567*(.077+day):warmth*.112;
  reflection+=.433*vec3(1.,.844,.612)*smoothstep(.927,.985,cos(14.622*reflected.x+7.131*reflected.z));
  base+=spec*reflection*mix(vec3(.628+.276*fresnel),c*1.497,metal);
  base+=light*c*vec3(1.,.937,.821);
  finish(atmos(base,vPos),1.);
}
`

const { lift, cabinDepth } = housePlan
function install(g, material, kind, index, base) {
  const o = mesh(g, material, 0.0169)
  o.userData.kind = 'guild-' + kind
  o.userData.always = true
  o.visible = true
  const p = new Vector4(index, 0, 0, 1)
  function address(r) {
    p.y = r.trade
    p.z = r.floor
    p.w = (lift - cabinDepth * 0.5 - r.gate) / corridorLength
    const pos = index === 2 ? { x: r.cab[0], z: r.cab[1] } : r.porch
    o.position.set(pos.x, r.bottom, pos.z)
    o.rotation.y = r.yaw
  }
  if (base) address(base)
  o.onBeforeRender = (renderer, scene, camera, g, m) => {
    U.jamb.value.copy(p)
    m.uniformsNeedUpdate = true
  }
  o.userData.address = address
  return o
}
export function porches(list) {
  uni('gates', new Vector4())
  uni('jamb', new Vector4())
  const material = shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(.0);}' })
  const door = vestibule(0)
  for (let r of list) {
    const o = install(door, material, 'portal', 0, r)
    // Both the exterior gate and the powered one use this assembly.
    o.userData.bays = (eye, fast, planes, sphere) => {
      const x = o.position.x - eye.x,
        y = o.position.y + 1.76 - eye.y,
        z = o.position.z - eye.z
      const d = x * x + y * y + z * z
      o.layers.mask = 0
      if (d > (fast ? 70 * 70 : 134 * 134)) return
      sphere.center.set(x * 0.996, y + (x * x) / 30000, z)
      sphere.radius = 3.086
      if (planes.intersectsSphere(sphere)) o.layers.enable(0)
      if (!fast && d < 106 * 106) {
        o.layers.enable(1)
        if (U.hasDetail.value) o.layers.enable(2)
      }
    }
  }
  let car = null,
    hall = null,
    address = null
  function pair() {
    if (car) return
    car = install(vestibule(2), material, 'cabin', 2)
    hall = install(vestibule(1), material, 'passage', 1)
    hall.layers.enable(1)
    car.layers.enable(1)
    car.visible = hall.visible = false
  }
  function show(r, k) {
    if (!r) {
      if (hall) car.visible = hall.visible = false
      U.gates.value.set(0, 0, 0, 0)
      return
    }
    if (!car) pair()
    if (address !== r) {
      hall.userData.address(r)
      car.userData.address(r)
      address = r
    }
    hall.visible = k.t < r.rise + 0.527
    car.visible = true
    car.position.y = k.height
    U.gates.value.set(
      k.lobby,
      k.front,
      k.back,
      Math.round((r.floor * (k.height - r.bottom)) / (r.top - r.bottom)),
    )
  }
  show.prepare = pair
  show.material = material
  return show
}
