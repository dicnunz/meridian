import { PlaneGeometry, FrontSide } from 'three'
import { shader, uni } from '../render.js'
import { form } from './members.js'
import { livery } from './macadam.js'
import { paintPanel } from './panels.js'
import { typesetPanels } from './highwayType.js'
import { installSigns } from './signalSites.js'

function emitBoards(zone, sink) {
  if (!zone.signs) return
  for (let q of zone.signs) {
    const { dx, dz } = q.p
    const { locate } = form(sink, q.p)
    for (let board of q.panels) {
      const { u, y, v, w, h, index, bright, layers, colour } = board
      const p = locate(u, y, v)
      const data = sink.reserve(1)
      let k = sink.at
      data[k++] = p.x
      data[k++] = p.y
      data[k++] = p.z
      data[k++] = index
      data[k++] = dx
      data[k++] = dz
      data[k++] = w
      data[k++] = h
      data[k++] = (colour >> 16) / 255
      data[k++] = ((colour >> 8) & 255) / 255
      data[k++] = (colour & 255) / 255
      data[k++] = board.noEdge ? 2 : board.style === 'speed' ? 1 : 0
      data[k++] = layers.length
      data[k++] = bright ? (w > 5.9 ? 3 : 2) : 0
      data[k++] = board.style === 'bend' ? 1 : 0
      data[k++] = 0
    }
  }
}

const common = `
centroid varying vec3 planeNorm;
centroid varying vec4 lettering;
centroid varying vec4 field;
centroid varying vec4 signLocal;
`
const vertex =
  common +
  livery +
  `
attribute vec4 signPost,boardFace,groundInk,printing;
void main(){
   vec3 core=signPost.xyz;
   core.x-=C*floor((core.x-eye.x)/C+.5);
   vec2 dir=boardFace.xy;
   vec2 coord=position.xy*boardFace.zw;
   vec3 p=core+vec3(-dir.y*coord.x,coord.y,dir.x*coord.x);
   planeNorm=turnNormal(vec3(-dir.x,0.,-dir.y),(p.x-eye.x)/R);
   project(p);
   signLocal=vec4(coord,boardFace.zw);
   field=groundInk;
   lettering=vec4(signPost.w,printing.xyz);
}
`
const surface =
  common +
  `
uniform highp sampler2D wayType;
uniform highp sampler2D wayLayout;
float fineDist(vec2 a,float r){
   vec2 q=a+vec2(r);
   return length(max(q,.0))+min(.0,max(q.x,q.y))-r;
}
void main(){
   vec2 coord=signLocal.xy;
   vec2 size=signLocal.zw;
   vec2 dx=dFdx(coord),dy=dFdy(coord);
   vec2 aa=abs(dx)+abs(dy);
   vec3 n=normalize(planeNorm);
   float d=max(.01,length(vPos));
   vec3 ray=vPos/d;
   float view=max(.0,-dot(n,ray));
   float px=max(.0005,max(aa.y,aa.x));
   int id=int(lettering.x+.5),pieces=int(lettering.y+.5);
   vec3 c=field.xyz;
   // Test lettering bounds and clamp the filter footprint of each
   // word to its own gutter. White is the retroreflective substrate.
   ivec2 top=ivec2((id%4)*36,id/4);
   vec2 pixels=vec2(textureSize(wayType,0));
   for(int k=0;k<12;k++){
      if(k>=pieces)break;
      ivec2 pos=top+ivec2(k*3,0);
      vec4 rect=texelFetch(wayLayout,pos,0);
      vec2 offset=coord-rect.xy;
      vec2 edge=abs(offset)-rect.zw*.5;
      if(any(greaterThan(edge,aa*.411)))continue;
      vec4 mapping=texelFetch(wayLayout,pos+ivec2(1,0),0);
      vec4 pigment=texelFetch(wayLayout,pos+ivec2(2,0),0);
      float alpha;
      if(abs(mapping.z)<.00001){
         float sdf=fineDist(edge,pigment.w);
         alpha=1.-smoothstep(-px*.48,px*.48,sdf);
      }else{
         vec2 grad=mapping.zw/rect.zw;
         vec2 uv=mapping.xy+mapping.zw*.5+grad*offset;
         vec2 foot=(abs(dx)+abs(dy))*abs(grad)*pixels;
         float limit=6.8/max(6.8,max(foot.x,foot.y));
         grad*=limit;
         vec2 a=clamp(edge/max(aa,vec2(.0001))+.5,0.,1.);
         vec2 ul=mapping.xy+mapping.zw*.5;
         vec2 cap=abs(mapping.zw)*.5+3./pixels;
         alpha=textureGrad(wayType,clamp(uv,ul-cap,ul+cap),grad*dx,grad*dy).r;
         alpha*=1.-max(a.x,a.y);
      }
      c=mix(c,pigment.rgb,alpha);
   }
   vec2 wall=size*.5-abs(coord);
   float radius=min(.081,min(size.x,size.y)*.037);
   float edge=-fineDist(-wall,radius*1.321);
   if(field.w<1.5){
      vec3 line=field.w>.5?vec3(.052,.102,.107):vec3(.943,.942,.861);
      float ring=1.-smoothstep(radius*.236-px*.47,radius*.236+px*.47,abs(edge-radius*.872));
      c=mix(c,line,ring);
   }
   c=mix(vec3(.564,.606,.601),c,smoothstep(-px*.48,px*.48,edge-.011));
   if(d<98.){
      float stain=noise(coord*vec2(6.731,.696));
      float sparkle=noise(coord*187.45);
      float close=1.-smoothstep(6.,89.,d);
      vec2 bolt=wall-min(size*.169,vec2(.144,.132));
      float pin=smoothstep(.012-px*.44,.012+px*.44,length(bolt));
      float mark=smoothstep(.019-px*.45,.019+px*.45,length(bolt+vec2(.0,.004)));
      c*=.913+.121*stain+.096*close*(sparkle-.5);
      c*=.682+.318*mark;
      c=mix(vec3(.581,.595,.56),c,pin);
   }
   float g=clamp(dot(n,sun),0.,1.);
   float spec=pow(max(.0,dot(reflect(ray,n),sun)),29.);
   float shade=d>240.?1.:direct(vPos+n*.037);
   float scatter=.826+.469*g;
   float reflected=pow(view,4.)*(1.-smoothstep(89.,258.,d));
   float polish=spec*shade*day*.094;
   vec3 col=lit(c*scatter*(.497+.503*shade))+polish;
   float night=1.-smoothstep(.02,.901,day);
   float bulb=0.;
   if(lettering.z>1.5){
       vec2 p=coord/size+.5;
       float rel=fract(p.x*lettering.z)-.5;
       float spread=rel/(.313+.611*p.y);
       float flood=exp(-spread*spread);
       bulb=.351+.238*flood+.326*(1.-p.y)*flood;
   }
   float activeCar=(1.-lampPower.w)*max(lampPower.x,lampPower.y);
   float follow=reflected*(.244+.336*activeCar);
   col+=night*c*(.069+max(follow,bulb)+.063*reflected)*vec3(.99,.974,.897);
   finish(atmos(col,vPos),1.);
}
`
export function signs(group, net) {
  const survey = installSigns(net)
  const faces = []
  for (let q of survey.frames) for (let p of q.panels) faces.push(paintPanel(p))
  const { map, layout, count, em } = typesetPanels(faces)
  survey.type = { count, em, pages: faces.length }
  uni('wayType', map)
  uni('wayLayout', layout)
  const mat = shader(vertex, surface, { side: FrontSide })
  group.add('directions', ['signPost', 'boardFace', 'groundInk', 'printing'], mat, [
    [new PlaneGeometry(1, 1), 1130, 659, 0, 0, emitBoards, 384],
  ])
}
