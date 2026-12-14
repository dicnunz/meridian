import * as T from 'three'
import { personCount } from './concourse.js'
import { launchHall } from './launchHall.js'
import { lightCoordinates } from './hallUV.js'
import { south, lock } from './south.js'
import { terminalSigns } from './terminalSigns.js'
import { skyLift } from './skyLift.js'
import { U, uni, shader, mesh, trimBatch } from './render.js'
import { info } from './decks.js'

function material() {
  const vs = `
    attribute vec4 tint;
    attribute vec2 baked;
    varying vec4 hue;
    varying vec2 st, lm;
    varying vec3 place;
    uniform float southWeight;
    void main(){
      place=position;
      st=uv;
      lm=baked;
      hue=tint;
      if(tint.a==24.)place.y+=southWeight;
      float h=${south.top}.+place.y,r=R-h;
      float a=(${south.x}-eye.x)/R+place.x/r;
      float s=sin(.5*a);
      vPos=vec3(r*sin(a),h-eye.y+2.*r*s*s,(${south.z}.-eye.z)+place.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      depth=1.+gl_Position.w;
      placeDepth();
    }
  `
  const fs = `
    varying vec4 hue;
    varying vec2 st, lm;
    varying vec3 place;
    uniform sampler2D hangar,flightBoards,asphalt_02,oak_wood_planks;
    uniform bool deckMirror;
    uniform sampler2D mirrorMap;
    uniform vec2 pixels;
    uniform vec4 terminalFeet[${personCount}];
    uniform int terminalGuests;

    // Conservative filtering on the hairline seams and vent slots. A row
    // of perforations should become a dark band, not flicker at a distance.
    float seam(float x,float w){
      float aa=clamp(fwidth(x)*.61,.00011,.502);
      float edge=abs(fract(x+.5)-.5);
      return mix(1.-smoothstep(w-aa,w+aa,edge),2.*w,smoothstep(.114,.498,aa));
    }
    float slat(vec2 p,vec2 w){
      return max(seam(p.x,w.x),seam(p.y,w.y));
    }
    float stripe(float f,float w){
      float aa=clamp(fwidth(f)*.53,.0008,.51);
      return 1.-smoothstep(w-aa,w+aa,abs(f));
    }
    vec3 roomLight(vec3 r,float smoothness){
      // The luminaires under the vault and the open wall are also
      // visible at oblique angles in the polished steel and canopy.
      vec3 p=place;
      float t=(18.21-p.y)/max(.07,r.y);
      vec2 q=p.xz+t*r.xz;
      vec2 a=abs(fract((q-vec2(6.072,-22.162))/vec2(12.18,9.075)+.5)-.5)*vec2(12.18,9.075);
      float inside=(1.-smoothstep(48.,56.,abs(q.x)))*(1.-smoothstep(26.,31.,abs(q.y-3.)));
      float width=.124+smoothness*1.3;
      float longPanel=1.-smoothstep(.176,.335+width,a.x);
      float shortPanel=(1.-smoothstep(.137,.566+width,a.y))*(1.-smoothstep(1.1,2.33+width,a.x));
      vec3 glow=(longPanel*vec3(.576,.876,1.12)+shortPanel*vec3(1.34,.974,.617))*inside*smoothstep(.016,.19,r.y);
      float w=(-24.-p.z)/min(-.01,r.z);
      vec2 v=p.xy+r.xy*w;
      float window=(1.-smoothstep(42.,50.,abs(v.x)))*(1.-smoothstep(7.,11.,abs(v.y-8.5)))*smoothstep(.14,.4,-r.z);
      float frame=1.-.704*stripe(v.y-6.,.144+width*.1)-.591*seam(v.x/4.059,.024+.022*width);
      vec3 outside=mix(vec3(.016,.026,.05),vec3(.65,.81,.971),day)*(1.-.4*storm);
      return vec3(.081,.108,.147)+.072*r.y+glow+outside*window*max(.02,frame);
    }

    void main(){
      if(mirroring&&deckMirror==false&&eye.y>4495.&&place.y<.008)discard;
      float m=floor(.5+hue.a);
      vec3 ray=normalize(vPos);
      float d=length(vPos);
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      if(dot(n,vPos)>0.)n=-n;
      vec3 a=abs(n);
      vec2 surface=a.y>a.x&&a.y>a.z?place.xz:(a.x>a.z?place.zy:place.xy);
      float facing=clamp(-dot(n,ray),0.,1.);
      float edge=pow(1.-facing,4.);
      vec3 c=hue.rgb;
      float ambient=.09+.91*day*(1.-.491*storm);
      bool baked=lm.x>0.;
      vec3 light=vec3(1.);
      if(baked){
        vec3 I=texture2D(hangar,lm).rgb;
        I=I*I/.6328125;
        vec3 natural=mix(vec3(.826,.986,1.212),vec3(1.32,.889,.638),gold)*ambient;
        natural+=stormPulse.w*vec3(.365,.45,.639);
        light=sqrt(vec3(.016,.021,.026)+I.x*natural+I.y*vec3(.873,.997,1.174)+I.z*vec3(1.389,.941,.513));
      }
      if(m>31.){
        vec2 t=vec2(st.x,(39.-m+clamp(st.y,.021,.979))/8.);
        c=texture2D(flightBoards,t).rgb*(m==36.?.914:1.146);
        if(m==39.&&d<7.)c*=1.-.076*seam(st.y*66.,.21);
        if(m==36.)c*=.724+day*.193;
        finish(mix(c,atmos(c,vPos),smoothstep(99.,264.,d)),1.);
        return;
      }
      if(m==6.||m==7.||m==23.){
        float pulse=m!=23.?1.:.354+1.35*pow(.5+.5*sin(clock*4.9-place.y*.0013),7.);
        c*=mix(vec3(1.791,1.377,1.051),vec3(1.372,1.621,1.871),step(6.5,m))*pulse;
        if(m==23.)c.gb*=.271;
        finish(mix(c,atmos(c,vPos),smoothstep(197.,2800.,d)),1.);
        return;
      }
      if(d>230.){
        c=baked?c*light:lit(c);
        finish(atmos(c,vPos),1.);
        return;
      }
      float grain=texture2D(asphalt_02,surface*.531).g;
      float sm=.4,spec=.016;
      vec3 add=vec3(0.);
      float finishFloor=0.,feet=1.;
      if(m==1.&&place.y>-.091&&a.y>.75){
        vec2 t=place.xz;
        vec2 p=(t+vec2(.8,2.11))/vec2(1.6,2.66);
        float line=slat(p,vec2(.00271,.0018));
        float ridge=slat(p-.003,vec2(.002,.0016));
        float scuff=noise(t*.543)+grain*.48;
        float stain=texture2D(asphalt_02,t.yx*.078).r;
        c*=.689+.192*grain+.123*stain+.079*scuff+.09*hash(floor(p));
        c*=1.-line*.612+ridge*.246;
        float x=abs(t.x),v=t.y;
        float walk=(1.-smoothstep(1.74,1.78,x))*step(v,2.8);
        c=mix(c,c*vec3(.397,.636,.713),walk);
        float trim=stripe(x-1.653,.04)*step(v,2.8);
        float aisle=min(abs(x-10.969),abs(x-42.164));
        float gate=max(stripe(v-3.918,.089)*step(x,11.07),stripe(x-10.914,.091)*step(3.83,v)*step(v,25.016));
        float arrow=stripe(fract((v+x*.727+1.)/6.)-.5,.0154)*step(x,.624)*step(v,2.72);
        float inlay=stripe(x-1.426,.027)*step(v,2.91);
        float width=stripe(x-11.234,.021)*step(3.31,v);
        float clear=stripe(v-3.62,.021)*step(x,11.3);
        float paint=clamp(max(max(trim,gate),width+clear),0.,1.);
        c=mix(c,vec3(1.,.527,.141),paint*mix(.578,1.,smoothstep(.04,.321,grain)));
        c=mix(c,vec3(.9,.91,.796),clamp(arrow+inlay,0.,1.));
        float lamp=stripe(x-1.614,.027)*step(v,2.7)*seam((v+1.9)/3.,.081);
        float warn=stripe(v-3.92,.042)*seam(t.x*.512,.113)*step(x,11.);
        add+=vec3(1.11,.671,.31)*(lamp+warn);
        for(int i=0;i<${personCount};i++){
          if(i>=terminalGuests)break;
          vec4 foot=terminalFeet[i];
          vec2 a=place.xz-foot.xy;
          if(dot(a,a)>3.1)continue;
          float side=abs(dot(a,vec2(foot.z,-foot.w)));
          float forward=dot(a,foot.wz);
          float close=length(vec2(side-.09,forward*.628));
          feet*=1.-.423*(1.-smoothstep(.024,.206,close))-.339*(1.-smoothstep(.0,1.104,length(a)));
        }
        finishFloor=(.218+.416*edge)*(.761+.462*stain)*(1.-.53*line);
        sm=.276;
      }else if(m==2.){
        float marks=slat(st/vec2(1.767,.996),vec2(.003,.004));
        float down=seam(st.y*2.008,.004);
        c*=.922+.191*grain-.34*marks-.126*down;
        spec=.056+.141*edge;
      }else if(m==4.){
        vec2 p=vec2(st.x,st.y);
        if(st.y>2.4)p=st.yx;
        c=texture2D(oak_wood_planks,p*vec2(.48,.297)).rgb*vec3(1.19,1.026,.879);
        spec=.081+.154*edge;
      }else if(m==5.||m==24.){
        float brush=noise(vec2(st.x*5.87,st.y*216.))-.5;
        c*=.842+.134*brush+.233*grain;
        sm=.181;
        spec=.256+.329*edge+.082*brush;
      }else if(m==8.){
        c*=.49;
        sm=.031;
        spec=.388+.563*edge;
      }else if(m==9.){
        c*=.743+.531*grain+.106*noise(st*97.);
        c+=edge*vec3(.114,.11,.092);
        spec=.038+.191*edge;
      }else if(m==10.){
        vec2 offset=place.xy-vec2(0.,${lock.y});
        float r=length(offset);
        float split=abs(offset.x+.566*clamp(offset.y,-1.,1.));
        c*=1.-.43*seam(r/1.67,.026)+.246*seam(r/1.67+.034,.015);
        c=mix(c,vec3(.095,.121,.145),stripe(split,.147));
        c=mix(c,vec3(.982,.441,.181),stripe(r-6.72,.147));
        add+=vec3(1.14,.494,.112)*stripe(r-5.12,.033);
        spec=.08;
      }else if(m==12.){
        c=mix(vec3(.123,.138,.14),vec3(1.,.655,.121),seam(dot(place,vec3(1.31,-1.392,1.264)),.243));
      }else if(m==13.||m==16.){
        c*=.746+.669*grain;
        spec=.038;
      }else if(m==15.){
        c*=1.03+.169*grain-.133*st.x+.049*seam(st.y*4.+st.x,.108);
        spec=.073+.087*edge;
      }else if(m==17.||m==18.){
        vec2 p=st*vec2(7.8,7.18);
        float f=seam(p.x,.113);
        if(m==18.)f=max(f,seam(p.y,.115));
        c*=.891+.263*grain-.51*f;
        spec=.064;
      }else if(m==19.){
        c*=.491;
        add+=vec3(.092,.38,.571)*(.816+.057*sin(clock)+grain*.09);
        spec=.129;
      }else if(m==20.){
        vec2 uv=place.zx;
        if(a.y<.624)uv=place.zy;
        vec2 t=(uv+.93)/vec2(1.33,.916);
        float seam0=slat(t,vec2(.0036,.005));
        float seam1=slat(t+.007,vec2(.0027,.004));
        float rivet=seam(t.x+.018,.006)*seam(t.y*5.,.037);
        float panelTone=hash(floor(t));
        c*=.859+.094*panelTone+.199*grain-.436*seam0+.153*seam1-.461*rivet;
        spec=.119+.286*edge;
        sm=.099;
      }
      vec3 reflected=reflect(ray,n);
      if(!baked){
        c=lit(c)+spec*air(reflected)*.268;
      }else{
        c*=light;
        c+=spec*roomLight(reflected,sm)*(.162+light);
        if(torch.w>0.){
          vec3 at=vPos-torch.xyz;
          float cone=smoothstep(.845,.994,dot(normalize(at),torchRay));
          c+=hue.rgb*cone*torch.w*.31/(1.+.018*dot(at,at));
        }
      }
      if(finishFloor>.0){
        vec2 u=gl_FragCoord.xy/pixels;
        u.y=1.-u.y;
        float rim=smoothstep(.0,.043,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));
        vec3 gloss=roomLight(reflected,.647)*.69;
        if(deckMirror){
          float scratch=grain-.385;
          u+=vec2(scratch,noise(place.xz*8.14)-.485)*.0081;
          vec2 w=vec2(.0037,.0061)*(.293+.737*facing);
          vec3 mir=texture2D(mirrorMap,clamp(u,.002,.998)).rgb*.4;
          mir+=texture2D(mirrorMap,clamp(u+w,.002,.998)).rgb*.15;
          mir+=texture2D(mirrorMap,clamp(u-w,.002,.998)).rgb*.15;
          w.x=-w.x;
          mir+=texture2D(mirrorMap,clamp(u+w,.002,.998)).rgb*.15;
          mir+=texture2D(mirrorMap,clamp(u-w,.002,.998)).rgb*.15;
          gloss=mix(gloss,mir,rim);
        }
        c=mix(c,gloss,finishFloor);
      }
      c=(c+add)*feet;
      finish(mix(c,atmos(c,vPos),smoothstep(119.,229.,d)),1.);
    }
  `
  return shader(vs, fs)
}

export function southTerminal() {
  uni(
    'terminalFeet',
    Array.from({ length: personCount }, () => new T.Vector4()),
  )
  uni('terminalGuests', 0)
  let mat, model, tower
  function install(b, lightmap = false) {
    const g = b.build()
    const data = lightmap ? lightCoordinates(b) : new Float32Array(g.attributes.position.count * 2)
    g.setAttribute('baked', new T.BufferAttribute(data, 2))
    const part = mesh(g, mat, 1)
    if (lightmap) trimBatch(part, 3.291, 0.135, south)
    part.userData.always = true
    part.userData.kind = lightmap ? 'terminal' : 'southLift'
    return part
  }
  return (p, clock, fast) => {
    const x = (p.x - south.x) * (1 - Math.min(p.y, south.top) / 15000)
    const z = p.z - south.z
    const d = Math.hypot(x, z)
    const wide = d < 14500 && p.y < 12210
    const near = Math.hypot(d, p.y - south.top) < (fast ? 1680 : 2650)
    if (wide && !tower) {
      terminalSigns()
      uni('southWeight', 0)
      mat = material()
      tower = install(skyLift())
    }
    if (near && !model) model = install(launchHall(), true)
    if (model) model.visible = near
    if (tower) {
      tower.visible = wide
      const y = p.deck === south && p.lift ? p.y - 1.72 : south.top
      U.southWeight.value = info(south).bottom - y
    }
  }
}
