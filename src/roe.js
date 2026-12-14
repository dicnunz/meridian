import * as T from 'three'
import { deerManager } from './deerLife.js'
import { poseDeer } from './deerGait.js'
import { deerModel } from './doe.js'
import { articular, deerType } from './deerBones.js'
import { jointObject } from './residents.js'
import { U, uni, shader } from './render.js'

function coat() {
  const vertex = `
    attribute vec4 tint;
    attribute float joint;
    attribute vec2 secondary,tertiary;
    uniform mat4 joints[${articular}];
    uniform vec4 variation;
    varying vec4 paint;
    varying vec3 surface,fur;
    void main(){
      mat4 part=joints[int(joint+.01)];
      mat4 alternate=joints[int(secondary.x+.01)];
      mat4 bind=part*(1.-secondary.y-tertiary.y)+alternate*secondary.y;
      if(tertiary.y>0.)bind+=joints[int(tertiary.x+.01)]*tertiary.y;
      surface=mat3(modelMatrix)*mat3(bind)*normal;
      fur=position;
      paint=tint;
      vec3 q=position;
      if(tint.w==8.||tint.w==10.||(tint.w==4.&&position.y>1.26)){
        float blink=smoothstep(.985,.99943,cos(1.71*clock+variation.x*87.));
        q.y=mix(q.y,1.299,.973*blink);
      }
      q=(bind*vec4(q,1.)).xyz;
      // Correct the loss of volume from linear skinning at large angles.
      // Both rotations share their pivot at the poll or at the withers.
      if(tint.w==15.&&secondary.y>0.&&secondary.y<1.&&(joint==1.||joint==2.)){
        vec3 pivot=joint==1.?vec3(0.,.791,.344):vec3(0.,1.312,.621);
        vec3 limb=position-pivot;
        vec3 delta=mat3(bind)*limb;
        float gain=clamp(length(limb)/max(.001,length(delta))-1.,0.,.652);
        q+=delta*(gain*.713*(1.-tertiary.y));
      }
      vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*q;
      float a=rel.x/R,hs=sin(a*.5),r=R-rel.y-eye.y;
      vPos=vec3(r*sin(a),rel.y+2.*r*hs*hs,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
    }`
  const fragment = `
    uniform vec4 variation;
    varying vec4 paint;
    varying vec3 surface,fur;
    // Rows of irregular, broad cream spots grow smaller around the flanks.
    float rosette(vec2 p){
      float row=floor(p.y);
      p.x+=.45*row;
      vec2 cell=floor(p),q=fract(p)-.5;
      q+=(vec2(hash(cell+13.9),hash(cell-61.))-.5)*.414;
      float size=hash(cell+2.79);
      return (1.-smoothstep(.126*size+.058,.167*size+.147,length(q)))*smoothstep(.04,.26,size);
    }
    void main(){
      vec3 n=normalize(surface),view=normalize(-vPos);
      if(dot(n,view)<0.)n=-n;
      float d=length(vPos);
      float near=1.-smoothstep(2.13,14.,d);
      float fine=1.-smoothstep(.92,4.91,d);
      float part=floor(paint.w+.5);
      float seed=variation.x;
      vec3 c=paint.rgb;
      float glint=.046;
      vec2 uv=fur.zy+fur.x*vec2(.24,.63);
      float base=noise(uv*7.616+seed*21.);
      vec2 comb=mat2(.968,.251,-.251,.968)*fur.zy+fur.x*vec2(.734,-.533);
      float hair=near*(noise(comb*vec2(126.,468.))-.49)+
          fine*.7*(noise(comb*vec2(373.,1109.))-.521);
      float y=fur.y+hair*.015+base*.018-.009;
      float z=fur.z+.023*(base-.517)+hair*.012;
      float x=abs(fur.x);
      vec3 cream=vec3(.927,.864,.735);
      if(part<=3.||part==6.||part==11.||part==13.||part==15.){
        float white=0.;
        float depthColour=1.;
        vec3 summer=vec3(.721,.424,.218),winter=vec3(.49,.351,.259);
        vec3 russet=mix(summer,winter,.071+.794*seed);
        if(variation.y>1.5)russet=mix(summer,vec3(.764,.468,.259),seed);
        if(variation.y<.5)russet=mix(russet,winter,.344);
        c=russet;
        if(part==15.){
          float head=smoothstep(1.1,1.29,y+.24*(z-.54)) * smoothstep(.42,.603,z)
            + (1.-smoothstep(1.21,1.29,y))*smoothstep(.632,.821,z);
          head=min(1.,head);
          float brisket=1.-smoothstep(.542,.64,y-.027*cos(7.98*z)+.092*smoothstep(.121,.161,x));
          float inner=1.-smoothstep(.038,.119,x);
          float underside=1.-smoothstep(.634,.716,y);
          float rump=1.-smoothstep(.077,.18,length(vec2((y-.731)*.934,x)));
          float leg=1.-smoothstep(.386,.604,y);
          float bib=smoothstep(.454,.517,z-.553*(y-.812)+.013*hair)*(1.-smoothstep(.614,.69,z));
          white=max(max((1.-leg)*brisket,inner*underside),rump*(1.-smoothstep(-.586,-.514,z)));
          white=max(white,bib*smoothstep(.877,1.094,y)*(1.-smoothstep(1.198,1.276,y)));
          white=max(white,smoothstep(.857,.919,z)*(1.-smoothstep(1.137,1.17,y))*.784);
          white=max(white,(1.-smoothstep(1.12,1.152,y))*smoothstep(.686,.792,z)*.286);
          vec2 orbit=(vec2(z,y)-vec2(.719,1.296))*vec2(15.72,25.11);
          float rim=1.-smoothstep(.68,1.427,length(orbit)+.142*hair);
          white=max(white,clamp((1.32-orbit.y)*.47,.17,.69)*rim*smoothstep(.042,.081,x));
          float brow=1.-smoothstep(.012,.09,x);
          float ridge=smoothstep(.701,.862,z)*smoothstep(1.087,1.219,y);
          depthColour*=1.-head*(.074+.201*ridge+.218*brow+.041*(.5-base));
          depthColour*=1.-.141*smoothstep(.294,.457,z)*(1.-head);
          depthColour*=1.-.349*leg;
          float stripe=1.-smoothstep(.006,.079,x+.017*hair);
          depthColour*=1.-.331*stripe*smoothstep(.836,.976,y)*(1.-head);
          depthColour*=1.-.147*smoothstep(.147,.216,x)*(1.-smoothstep(.732,.797,y));
          if(variation.y>1.5){
            vec2 flank=vec2(z,y+.12*cos(3.673*z)-.234*x)*vec2(13.73,17.04);
            float spots=rosette(flank+seed*11.33);
            white=max(white,spots*smoothstep(.635,.794,y)*(1.-stripe*.758)*(1.-smoothstep(.395,.492,z)));
          }
        }else if(part==6.){
          float back=z+.607-(y-.938)*.638;
          white=max(smoothstep(-.012,.014,back),1.-smoothstep(.709,.786,y));
          depthColour*=.662;
        }else if(part==11.)depthColour*=.832*(1.-.316*smoothstep(1.494,1.576,y));
        else if(part==13.){
          white=(1.-smoothstep(.071,.131,x))*smoothstep(.116,.537,y);
          depthColour*=.627+.384*smoothstep(.106,.555,y);
        }
        c=mix(c*depthColour,cream,white);
        c*=.905+.176*base+.293*hair;
      }else if(part==8.){
        c*=.69;
        c+=.132*air(reflect(-view,n))+.064*max(0.,n.y);
        glint=.86;
      }else if(part==5.){
        c*=.756+.43*noise(fur.xy*287.);
        glint=.267;
      }else if(part==9.){
        float grain=noise(fur.xx*vec2(21.9,227.81)+fur.yz*vec2(41.,151.));
        float tip=smoothstep(1.726,1.881,y);
        c=mix(c,cream,.716*tip);
        c*=.767+grain*.329+.147*base;
        glint=.119;
      }else if(part==7.||part==12.){
        c*=.941+.129*base+.223*hair;
        if(part==7.&&z>.716&&y<1.243)c=mix(c,vec3(.524,.358,.234),.659*(1.-smoothstep(.731,.865,z)));
      }
      float key=max(0.,dot(n,sun));
      float rim=pow(max(0.,1.-dot(n,view)),3.622);
      float highlight=pow(max(0.,dot(n,normalize(view+sun))),part==8.?116.:42.);
      float occlusion=.669+.31*smoothstep(.016,.538,fur.y);
      float sky=.613+.169*n.y+.557*key;
      vec3 light=c*sky*occlusion+vec3(1.,.908,.813)*(glint*highlight+.073*rim);
      if(part==10.)light=vec3(.924,.929,.965);
      finish(atmos(lit(light)*direct(vPos)+passingLights(vPos)*.157,vPos),1.);
    }`
  return shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
}

export function woodlandDeer() {
  const manage = deerManager(),
    mat = coat(),
    pool = []
  const geometry = [[], [], []]
  const pads = Array.from({ length: 4 }, () => new T.Vector4())
  uni('fawns', pads)
  uni('deerCount', 0)
  let count = 0
  const footprints = []
  const nearby = {}
  function draw(a, d, h, p, t, fast) {
    const level = fast ? (d < 14 ? 1 : 0) : d < 22 ? 2 : d < 68 ? 1 : 0
    const g = (geometry[a.type][level] ??= deerModel(a.type, level))
    let obj = pool[count]
    if (!obj) {
      obj = pool[count] = jointObject(g, mat, 'deer')
      obj.userData.joints = Array.from({ length: articular }, () => new T.Matrix4())
      obj.userData.rigidRadius = 2.64
    }
    obj.geometry = g
    obj.visible = true
    obj.position.set(a.x, a.y, a.z)
    obj.rotation.y = a.yaw
    obj.scale.setScalar(a.size)
    const data = obj.userData
    data.variation.set(a.seed, a.type, a.alarm, a.speed)
    data.animal = deerType(a.type)
    data.glade = h.q.i
    data.feed = poseDeer(data.joints, a, t)
    count++
    if (d < nearby.distance) {
      nearby.distance = d
      nearby.x = a.x - p.x
      nearby.z = a.z - p.z
      nearby.type = a.type
      nearby.phase = a.phase
      nearby.speed = a.speed
      nearby.size = a.size
      nearby.seed = a.seed
      nearby.alarm = a.alarm
      nearby.signal = h.signal
      nearby.number = h.q.i
      nearby.last = h.previous
    }
    if (d < 26 && footprints.length < pads.length) {
      pads[footprints.length].set(a.x, a.z, Math.sin(a.yaw) / a.size, Math.cos(a.yaw) / a.size)
      footprints.push(a)
    }
  }
  return (p, t, fast) => {
    count = 0
    footprints.length = 0
    nearby.distance = 43
    manage(p, t, fast ? 87 : 162, (a, d, h) => draw(a, d, h, p, t, fast))
    U.deerCount.value = footprints.length
    for (let i = count; i < pool.length; i++) pool[i].visible = false
    p.deer = nearby.distance < 43 ? nearby : null
  }
}
