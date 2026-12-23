import { crownChange } from './grainSwitch.js'
export const crownVertex = `    attribute vec2 info;
    attribute vec4 plant,adjust;
    centroid varying vec2 st;
    varying vec3 scatter,grainNormal,thicket;
    flat varying vec2 sap;
    flat varying float kind;
    varying float fade,rind;
    void main(){
      fade=changeover(plant.xyz,plant.w);
      if(fade>.999){gl_Position=vec4(2.,2.,2.,1.);return;}
      float flip=sign(adjust.z),lift=abs(adjust.z)-1.;
      vec3 p=position*plant.w;
      float t=position.y;
      float rise=leaderRise(t,lift);
      p.y+=rise;
      float family=floor(adjust.w*.5);
      float strength=adjust.w-family*2.;
      sap=vec2(family,strength);
      thicket=position*vec3(215.,286.,237.)+vec3(adjust.xy,strength)*21.;
      vec3 norm=normal;
      float e=leaderRise(t+.0005,lift)-leaderRise(t-.0005,lift);
      norm.y*=plant.w/max(.031,plant.w+1000.*e);
      mat2 spin=mat2(adjust.y,adjust.x,-adjust.x,adjust.y);
      p.x*=flip;
      norm.x*=flip;
      p.xz=spin*p.xz;
      norm.xz=spin*norm.xz;
      grainNormal=normalize(norm);
      float height=max(.0,t);
      kind=floor(info.x+.5);
      vec3 location=plant.xyz+p;
      // The trunk and the bases of attached petioles share a sway.
      // A faster second wave moves the exposed tips independently.
      float phase=location.x*.1823+location.z*.231+clock*1.48+.738*storm*sin(clock*.667);
      float force=(.73+1.371*storm)*height*height;
      float gust=.053*sin(phase)+.052*cos(phase*.83-clock*.51);
      p.x+=gust*force;
      p.z+=.039*force*sin(phase*.71);
      rind=p.y;
      if(kind>=0.){
        vec3 heart=vec3(0.,.414*plant.w+leaderRise(.414,lift),0.);
        float radius=length(position.xz);
        float open=clamp(.397+height*.66+radius*.719,.35,1.19);
        float diffusion=exposure(p-heart,grainNormal,open,info.y);
        float motion=(.011+.027*storm)*uv.y;
        p.x+=motion*sin(phase*3.89+location.y*1.761);
        p.z+=motion*.79*cos(phase*2.61);
        st=uv;
        scatter=vec3(strength,strength*.494+.513,.963)*(.189+diffusion*.883);
        rind=info.y;
      }else{
        p.y-=.22*(1.-smoothstep(.0,.019,position.y));
        st=uv*plant.w;
        st.y+=rise;
        scatter=vec3(1.061,1.014,.966)*(.819+info.y*.204);
      }
      project(plant.xyz+p);
    }`
export const crownSurface = `    varying vec3 scatter,grainNormal,thicket;
    flat varying vec2 sap;
    varying float rind;
    uniform sampler2D bark_brown_02;
    uniform bool coverage;
    vec3 bark(vec3 n,vec3 view,float d){
      vec2 coord=st*.562;
      vec3 base=texture2D(bark_brown_02,coord).rgb;
      float relief=1.-smoothstep(4.,15.,d);
      float shine=0.;
      if(relief>0.){
        // Interpret the narrow valleys of the bark across its grain.
        // Centre sampling keeps a deep fissure from changing sides.
        vec2 texel=vec2(.00191,.0);
        vec2 gradient=vec2(texture2D(bark_brown_02,coord+texel).g-texture2D(bark_brown_02,coord-texel).g,
             texture2D(bark_brown_02,coord+texel.yx).g-texture2D(bark_brown_02,coord-texel.yx).g);
        vec2 s=dFdx(st),t=dFdy(st);
        vec3 u=dFdx(vPos),v=dFdy(vPos);
        float winding=sign(s.x*t.y-t.x*s.y);
        vec3 tangent=u*t.y-v*s.y,up=v*s.x-u*t.x;
        vec3 slope=tangent*(gradient.x*inversesqrt(max(1.e-17,dot(tangent,tangent))))+
                   up*(gradient.y*inversesqrt(max(1.e-17,dot(up,up))));
        n=normalize(n-1.63*relief*slope*winding);
        float polish=pow(max(0.,dot(n,normalize(sun-view))),14.);
        shine=relief*polish*(.031+.092*storm);
      }
      float l=max(.0,dot(n,sun));
      float face=max(.0,-dot(n,view));
      float light=.705+.397*l+.078*n.y+.067*pow(1.-min(face,1.),3.);
      float low=1.-smoothstep(.019,.627,rind);
      float growth=low*smoothstep(.22,.486,base.g)*(.486+.321*n.z);
      base=mix(base,vec3(.197,.261,.113),growth);
      base*=1.-.366*low;
      base*=1.-.209*storm;
      return base*scatter*light+shine*day;
    }
    void main(){
      ${crownChange}
      float opacity=1.;
      vec3 c;
      vec3 n=normalize(grainNormal);
      float d=length(vPos);
      vec3 ray=vPos/max(.0001,d);
      float shade=min(direct(vPos),linenShade(vPos));
      float indirect=1.-shade;
      if(kind>=.0){
        vec4 tex=leaves();
        opacity=smoothstep(.229,.512,tex.a);
        vec3 pigment=tex.rgb/max(.437,tex.a);
        c=crownColour(pigment*scatter,eye+vPos,sap.x,sap.y);
        c=transmission(c+vec3(.016,.022,.021),ray);
        float leaf=smoothstep(.147,.476,pigment.g);
        float thin=clamp(.75*rind+.17,.35,1.);
        float back=max(.0,dot(ray,sun));
        vec3 soft=vec3(.143,.156,.069)*thin*leaf*(.216+back*back)*day;
        c+=soft*(1.-.819*storm);
        float gloss=pow(abs(dot(n,normalize(sun-ray))),23.);
        c+=vec3(.094,.112,.127)*gloss*day*leaf*(.281+.519*storm);
        c+=indirect*(c*vec3(.256,.224,.201)+vec3(.012,.041,.064));
      }else{
        c=bark(n,ray,d)+vec3(.019,.027,.036)*indirect;
      }
      if(!coverage){if(opacity<.39)discard;opacity=1.;}
      finish(atmos(lit(c)*shade+streetFace(c,n,kind>=.0?.58:.126),vPos),opacity);
    }`
