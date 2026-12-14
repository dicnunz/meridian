import * as T from 'three'
import { cablePose, tramEnds } from './zenith.js'
import { apron, catenary } from './cableRail.js'
import { gondola } from './gondola.js'
import { telltale } from './telltale.js'
import { finishes } from './finishes.js'
import { wrap } from './land.js'
import { shader, mesh, uni, U } from './render.js'

const vertex = `
attribute vec4 tint;
varying vec4 albedo;
varying vec2 st;
varying vec3 local;
uniform vec4 tramOrigin;
void main(){
  st=uv;
  albedo=tint;
  local=position;
  #ifdef LINE
    float a=eye.x/R;
    vec2 xy=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;
    vPos=vec3(xy+vec2(.0,R-eye.y),position.z-eye.z);
  #elif defined(PLATFORM)
    vPos=bend(position);
  #else
    if(tint.w>=100.){
      float door=floor(.01*tint.w);
      albedo.w-=100.*door;
      local.z+=(door==1.?-1.:1.)*tramOrigin.w*1.284;
    }
    float a=(tramOrigin.x-eye.x)/R;
    vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*local.xy;
    vPos=bend(tramOrigin.xyz)+vec3(xy,local.z);
  #endif
  if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=1.+gl_Position.w;
  placeDepth();
}
`

const surface = `
${finishes}
uniform sampler2D tramDisplay;
varying vec4 albedo;
varying vec2 st;
varying vec3 local;
uniform vec4 tramOrigin;
void main(){
  vec3 base=albedo.rgb;
  float id=floor(albedo.w+.5);
  float d=length(vPos);
  vec3 dir=normalize(vPos);
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  if(dot(dir,n)>.0)n=-n;
  float shine=.072;
  float sharp=64.;
  vec3 lamp=vec3(.0);
  if(id>=20.){
    vec2 displayUV=vec2(st.x,1.-(1.-st.y)*(511./1024.));
    if(id==21.)displayUV.y=(346.+st.y*161.)/1024.;
    if(id==22.)displayUV.y=(181.+st.y*161.)/1024.;
    if(id==23.)displayUV.y=(1.+st.y*171.)/1024.;
    vec3 screen=texture2D(tramDisplay,displayUV).rgb;
    float scan=.984+.016*cos(st.y*521.);
    base=screen*.123;
    lamp=screen*.931*scan;
    shine=.054;
  }else if(id==7.||id==8.){
    lamp=base*mix(.891,1.21,day);
    base*=.154;
  }else if(id==1.||id==9.){
    base*=.896+.106*noise(st*vec2(3.71,318.));
    shine=id==9.?.491:.284;
    sharp=124.;
  }else if(id==2.){
    base*=.86+.19*noise(st*281.);
    shine=.035;
  }else if(id==3.||id==4.||id==5.){
    float m=id==3.?50.:id==4.?51.:56.;
    base=surface(base,st,m);
    shine=id==5.?.054:.146;
    sharp=31.;
  }else if(id==10.){
    base*=.83+.27*step(.54,fract((st.x-st.y)*6.33));
    shine=.151;
  }else if(id==12.||id==6.){
    vec2 u=fract(st*vec2(25.,27.))-.5;
    float bore=1.-smoothstep(.224,.391,length(u));
    float slots=step(.34,fract(20.*st.x));
    float fine=1.-smoothstep(.96,8.,d);
    base*=mix(.71,1.-.713*(id==12.?slots:bore),fine);
    shine=.052;
  }else if(d<42.)base*=.969+.058*noise(st*89.);
  float cosine=max(.0,dot(n,sun));
  float fresnel=pow(max(0.,1.+dot(n,dir)),3.);
  vec3 reflected=reflect(dir,n);
  float key=pow(max(.0,dot(reflected,sun)),sharp);
  vec3 highlight=shine*(key*vec3(1.,.913,.741)+.33*air(reflected)+.463*fresnel);
  float occ=direct(vPos);
  vec3 c=lit(base)*(.773+.324*cosine+.137*n.y)*occ+highlight*(.25+.75*day);
  #ifndef LINE
    float interior=1.-smoothstep(12.,72.,d);
    float trim=clamp(.53-.31*n.y+.27*max(.0,dot(n,vec3(.119,.793,.291))),.0,1.);
    float band=.86+.14*noise(st*4.);
    float indirect=.234*(1.-day)+.073;
    #ifdef PLATFORM
      c+=interior*base*vec3(.871,.772,.64)*(.205+.6*max(.0,n.y))*(.91-.873*day);
    #else
      float ceiling=exp(-1.72*abs(local.y-3.24));
      float foot=exp(-2.17*abs(local.y-.104));
      float strip=exp(-2.169*abs(abs(local.x)-2.724));
      float aura=.17*ceiling*strip+.224*foot*strip;
      vec3 station=vec3(1.,.871,.688)*base*(indirect+.22*trim+aura)*band;
      c+=station*interior;
      if(id!=7.&&id!=8.){
        float occlusion=.223*exp(-3.7*abs(abs(local.x)-3.132));
        float margin=max(.0,abs(abs(local.z)-3.11)-1.32);
        float leg=.257*(1.-smoothstep(.0,.32,margin))*exp(-5.44*abs(abs(local.x)-2.241));
        c*=1.-(.367*foot+.43)*(occlusion+leg);
      }
    #endif
  #endif
  finish(atmos(c+lamp,vPos),1.);
}
`
const glass = `
varying vec4 albedo;
varying vec2 st;
varying vec3 local;
void main(){
  vec3 d=normalize(vPos);
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  if(dot(n,d)>.0)n=-n;
  float edge=pow(1.-abs(dot(d,n)),3.);
  vec3 r=reflect(d,n);
  vec3 shade=air(r);
  float glint=pow(max(.0,dot(r,sun)),192.)*day;
  float angle=pow(max(.0,r.y),14.);
  vec3 image=shade*.51+vec3(.14,.231,.256)*(.52+.48*day);
  float bounce=.0;
  float frost=.0;
  if(abs(r.y)>.067){
    vec3 top=local+r*((3.42-local.y)/r.y);
    float band=abs(abs(top.x)-2.88);
    bounce=max(.0,exp(-12.8*band)+exp(-11.6*abs(top.x)))*step(.0,r.y);
    bounce*=1.-smoothstep(4.41,5.,abs(top.z));
  }
  if(albedo.w<2.5){
    float dots=1.-smoothstep(.092,.211,length(fract(st*vec2(17.,16.))-.5));
    frost=(1.-smoothstep(.029,.074,abs(local.y-1.191)))*dots;
  }
  float floor=step(3.5,albedo.w);
  float contrast=.399+.601*day;
  vec3 c=image+vec3(.917,.841,.682)*(.27*angle+1.41*bounce+glint);
  c=mix(c,vec3(.746,.857,.873),frost);
  float alpha=.069+.068*floor+.283*edge+.093*glint+.137*bounce+.394*frost;
  finish(c*mix(1.,contrast,.28),alpha);
}
`

function atPlatform(which) {
  return { from: which, age: 0, pose: cablePose(0, which), station: true }
}
export function aerialTram() {
  uni('tramOrigin', new T.Vector4())
  const instruments = telltale()
  uni('tramDisplay', instruments.tx)
  const [car, glasswork] = gondola()
  const body = mesh(car, shader(vertex, surface), 1)
  const panes = mesh(
    glasswork,
    shader(vertex, glass, { transparent: true, forceSinglePass: true, depthWrite: false }),
    5,
  )
  for (const panel of [body, panes]) {
    panel.userData.kind = 'zenith'
    panel.userData.rigidRadius = 16
  }
  const guide = mesh(catenary(), shader('#define LINE\n' + vertex, '#define LINE\n' + surface), 0)
  Object.assign(guide.userData, { always: true, kind: 'zenith guide' })
  const skin = shader('#define PLATFORM\n' + vertex, '#define PLATFORM\n' + surface)
  const terminals = tramEnds.map((d) => {
    const platform = mesh(apron(d), skin, 0)
    platform.position.set(d.x - 80, d.top, d.z + 12)
    Object.assign(platform.userData, { rigidRadius: 38, kind: 'zenith platform' })
    return platform
  })
  const stops = [atPlatform(0), atPlatform(1)]
  return (p, hour, fast) => {
    const phase = p.tram
    let current = phase
    let distance = Infinity
    for (const [i, deck] of terminals.entries()) {
      const a = deck.position
      const range = Math.hypot(wrap(p.x - a.x), p.y - a.y, p.z - a.z)
      deck.visible = range < (fast ? 762 : 2136)
      if (!phase && range < distance) {
        distance = range
        if (range < (fast ? 428 : 746)) current = stops[i]
      }
    }
    guide.visible = !!phase || ((!fast || p.y > 645) && Math.abs(p.z) < 19100)
    body.visible = panes.visible = !!current
    if (!current) return
    instruments.update(current, hour)
    const { x, y, z, open } = current.pose
    U.tramOrigin.value.set(x, y, z, open)
    body.position.set(x, y, z)
    panes.position.copy(body.position)
  }
}
