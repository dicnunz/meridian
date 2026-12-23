import * as T from 'three'
import { paneInputs, rainGlass } from './valley/rainGlass.js'
import { paneOptics } from './valley/caustic.js'
import { clearCoat } from './chrome.js'
import { mesh, shader, U } from './render.js'
import { Batch } from './batch.js'

// Transparent panes sit just inside their metal stops. Local texture
// coordinates are in metres so streaks stay anchored as a car rises.
let sheets, common
function glazing() {
  if (!sheets) {
    sheets = shader(
      `
    attribute vec4 windowBox;
    varying vec4 sash;
    varying vec2 st;
    void main(){
      st=uv;
      sash=windowBox;
      project((modelMatrix*vec4(position,1.)).xyz);
    }
    `,
      `
    ${paneOptics}
    ${clearCoat}
    varying vec4 sash;
    varying vec2 st;
    vec4 beaded(vec4 coat,vec3 n,vec3 view,float dist){
      vec2 axis=vec2(st)*.793+vec2(sash.z,sash.w);
      vec2 dx=dFdx(axis),dy=dFdy(axis);
      vec2 ax=dFdx(sash.xy),ay=dFdy(sash.xy);
      vec3 x=dFdx(vPos),y=dFdy(vPos);
      float size=max(length(dx),length(dy));
      vec2 edge=min(sash.xy,1.-sash.xy);
      float fade=(1.-smoothstep(3.22,7.2,dist))*smoothstep(.002,.018,min(edge.x,edge.y));
      if(size>.021||fade<.01)return coat;
      vec3 pore=readCap(axis,size);
      float glass=paneLevel.x*fade*smoothstep(.005,.112,pore.z);
      if(glass<.001)return coat;
      float align=sign(dx.x*dy.y-dx.y*dy.x);
      vec3 T=normalize(x*dy.y-y*dx.y)*align;
      vec3 B=normalize(y*dx.x-x*dy.x)*align;
      vec3 gradient=T*pore.x+B*pore.y;
      vec3 normal=faceforward(n,view,n);
      vec3 image;
      vec3 toward=throughBead(view,normal,gradient,true,image);
      vec3 street=coat.rgb;
      float total=1.-step(.016,dot(toward,toward));
      if(total<.1&&paneLevel.z>.0){
         vec3 under=underPane(projectDeflection(view,toward)*.423,sash.xy,ax,ay);
         street=mix(under,coat.rgb,coat.a);
      }
      vec3 world=lightProbe(normalize(view+gradient*2.61),1.9);
      float rim=smoothstep(.241,1.167,length(gradient));
      vec3 c=mix(street*(.978-.286*rim),world,.061+.39*rim+.432*total);
      c+=lightProbe(image,2.971)*(.059+.167*max(0.,pore.y));
      return beadLayer(coat,c,glass);
    }
    void main(){
      float dist=length(vPos);
      vec3 view=vPos/max(dist,.0001);
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 r=reflect(view,n);
      float angle=abs(dot(n,view));
      float fresnel=pow(1.-angle,4.);
      float ray=max(0.,dot(r,sun));
      vec3 cool=mix(vec3(.081,.16,.19),vec3(.72,.826,.873),smoothstep(-.39,.48,r.y));
      vec3 tint=cool*(.26+.74*day);
      float haze=.055+.329*fresnel;
      float glint=pow(ray,243.)*day*(1.-storm);
      float marks=.39+.61*noise(st*vec2(1.9,13.4));
      float band=1.-smoothstep(.0,.057,abs(st.y-.657));
      float transverse=1.-smoothstep(.163,.211,abs(fract(4.*st.x)-.5));
      tint+=vec3(.97,.874,.716)*glint*.69;
      haze+=marks*.044+band*transverse*.154+glint*.379;
      // Returning sunlight is drawn from the same landscape panoramas
      // that appear in the metalwork of the cars at the kerb.
      if(dist<26.){
         vec2 waviness=vec2(noise(st*vec2(56.,8.)),noise(st.yx*vec2(18.,4.)))-.5;
         vec3 warped=normalize(r+.017*vec3(waviness.x,waviness.y,waviness.x));
         tint=mix(tint,lightProbe(warped,1.81+marks*.93),(.59+.31*fresnel)*(1.-smoothstep(14.,26.,dist)));
      }
      float fade=1.-smoothstep(24.,39.,dist);
      finish(tint,clamp(haze*fade,0.,.715));
      if(!mirroring&&!casting&&paneLevel.x>.0&&dist<7.2)gl_FragColor=beaded(gl_FragColor,n,view,dist);
    }`,
      { transparent: true, depthWrite: false, forceSinglePass: true },
    )
    const u=Object.assign(Object.create(U),paneInputs())
    sheets.uniforms=sheets.economy.uniforms=u
    common=districtGlass(u)
  }
  return sheets
}
// The survey may group several elevated windows into one city cell.
// Each piece gets an independent offset in the millimetre chart, while
// all the pieces in one view share a single background and water solve.
function districtGlass(u) {
  const rain=rainGlass(u,(navigator.deviceMemory||8)<4?2:0,17319)
  const eye=new T.Vector3(),inv=new T.Quaternion(),p=new T.Vector3()
  let frame=-1,range=8,hasCopy=false
  return function mount(sheet){
    const g=sheet.geometry,positions=g.getAttribute('position')
    const n=positions.count
    const tag=new Float32Array(n*4),boxes=[]
    const src=g.getAttribute('uv')
    for(let i=0;i<n;i+=4){
      const b=new T.Box3()
      for(let j=0;j<4;j++)b.expandByPoint(p.fromBufferAttribute(positions,i+j))
      b.getCenter(p)
      const seed=Math.sin(p.x*18.717+p.z*31.71+p.y*7.19+i*.4927)*1913.663
      const first=seed-Math.floor(seed),second=seed*83.19-Math.floor(seed*83.19)
      boxes.push(b)
      const width=Math.max(.0001,src.getX(i+1)),height=Math.max(.0001,src.getY(i+2))
      for(let j=0;j<4;j++){
        const k=i+j
        tag[k*4]=src.getX(k)/width;tag[k*4+1]=src.getY(k)/height
        tag[k*4+2]=first;tag[k*4+3]=second
      }
    }
    g.setAttribute('windowBox',new T.BufferAttribute(tag,4))
    sheet.onBeforeRender=(renderer,scene,cam,geom,mat)=>{
      if(U.mirroring.value||U.casting.value||mat.uniforms!==u)return
      const wet=U.rainLevel.value*(1-U.snowfall.value)
      if(!wet&&!u.rainFilm.value)return
      if(frame!==renderer.info.render.frame){
        range=8;frame=renderer.info.render.frame;hasCopy=false
      }
      if(hasCopy)return
      eye.copy(U.eye.value).sub(sheet.position).applyQuaternion(inv.copy(sheet.quaternion).invert())
      let d=8
      for(const b of boxes)d=Math.min(d,b.distanceToPoint(eye))
      if(range<8&&d>=range)return
      range=d
      rain.show(renderer,cam,mat,d,U.clock.value,wet)
      hasCopy=d<4.4
    }
  }
}
export function glass(B) {
  const sheet = mesh(B.build(), glazing(), 6)
  sheet.userData.kind = 'glazing'
  common(sheet)
  return sheet
}
export function panes(d) {
  const B = new Batch()
  B.origin(d.a, d.floor, d.b)
  for (let q of [-1, 1])
    for (let s of [-1, 1]) {
      const left = q * 1.608,
        right = q * (d.width - 0.762)
      const z = s * d.depth
      const top = d.clear - 0.302
      B.quad(
        [left, 0.496, z],
        [right, 0.496, z],
        [right, top, z],
        [left, top, z],
        0xffffff,
        0,
        Math.abs(right - left),
        top - 0.496,
      )
    }
  return glass(B)
}
