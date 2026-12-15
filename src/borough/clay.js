import { handover } from '../bell/veil.js'
import { lux } from './gleam.js'
import { streetProjection } from './bitumen.js'
import { cityGlass } from './windowLight.js'
const io = `
centroid varying vec4 metre;
centroid varying vec3 plot;
flat varying vec4 brick,glaze;
flat varying vec2 repeatSize;
flat varying float salon;
`
export const elevationVertex =
  streetProjection +
  io +
  `
attribute vec4 paint,returns,pitch;
uniform vec4 openShop;
uniform float guildWindow;
void main(){
   plot=position;
   if(paint.w>66.5/255.){
      // A pane must never block direct sun falling on the loft floor.
      if((casting&&paint.w<67.5/255.)||abs(returns.w*255.-guildWindow)<.5){
         gl_Position=vec4(2.,2.,2.,1.);
         return;
      }
   }
   if(!casting){
      brick=vec4(paint.rgb,floor(paint.w*255.+.5));
      glaze=returns;
      repeatSize=pitch.xy/256.;
      float w=pitch.w;
      vec2 st=uv;
      if(w<.0){
         w=-1.-w;
         vec2 diff=plot.xz-openShop.xy;
         if(abs(dot(diff,diff)-openShop.z)<.0011&&openShop.w>plot.y){
            st.y+=(openShop.w-plot.y)/repeatSize.y;
            plot.y=openShop.w;
         }
      }
      salon=mod(w,16.);
      metre=vec4(st,plot.y-pitch.z/128.,(w-salon)/16384.);
   }
   vec3 delta=(modelMatrix[3].xyz-eye)+plot;
   streetscape(delta);
}
`
export const elevationSurface =
  io +
  lux +
  cityGlass +
  `
uniform sampler2D mouldings,grey_roof_01,asphalt_02;
vec2 orderUV(vec2 at,vec2 base){
   return base+vec2(.03125,.03125)*vec2(.125,.166666667)+fract(at)*vec2(.1171875,.15625);
}
#ifndef ECONOMY
uniform sampler2D lintel;
float fetchProfile(vec2 q,vec2 chart,float lod){
   return (textureLod(lintel,orderUV(q,chart),lod).r-.5)*.47619;
}
// Face the shallow recess with a regular sequence, then bisect before
// intersecting the final segment. A single two-tap offset jumps across
// mullions on the far side of an arch as a walker passes below it.
float elevationHit(vec2 at,vec2 chart,vec2 offset,float lod,float d){
   float s=dot(offset,offset)*.32;
   float weight=(1.-smoothstep(8.,17.,d))*smoothstep(.00021,.00147,s);
   float best=.0;
   if(weight<1.){
      float a=fetchProfile(at,chart,lod);
      float b=fetchProfile(at-offset*a,chart,lod);
      best=mix(a,b,.41);
   }
   if(weight>.0){
      float t=.221,above=.221;
      float gap=.211;
      float other=.0;
      for(int i=1;i<=12;i++){
         t=.221-float(i)*.0345;
         other=fetchProfile(at-offset*t,chart,lod)-t;
         if(other>=.0)break;
         above=t;
         gap=-other;
      }
      for(int i=0;i<2;i++){
         float trial=(above+t)*.5;
         float v=fetchProfile(at-offset*trial,chart,lod)-trial;
         if(v>=.0){ t=trial;other=v; }
         else{above=trial;gap=-v;}
      }
      float r=clamp(gap/max(.00001,gap+other),0.,1.);
      best=mix(best,mix(above,t,r),weight);
   }
   return best;
}
#endif
vec3 courses(float m,vec2 at,float range,vec3 albedo,inout float spec){

   if(m==50.||m==55.||m==53.){
      float u=at.x*(m==50.?2.17:m==55.?6.18:.873);
      float x=.5-abs(fract(u)-.5);
      float seam=(1.-smoothstep(.013,.041,x))*(1.-smoothstep(.226,.746,fwidth(u)));
      albedo*=.951+.136*hash(vec2(floor(u),glaze.w))-.328*seam;
      albedo+=.096*seam;
      spec=m==55.?.023:.302;
   }else if(m==51.){
      albedo*=texture2D(grey_roof_01,at*.278).r*2.454;
      spec=.134;
   }else if(m==52.||m==57.){
      vec2 e=.5-abs(fract(at*.227)-.5);
      float seam=1.-smoothstep(.001,.012,min(e.x,e.y));
      float scuff=texture2D(asphalt_02,at*.129).g;
      vec2 rollWidth=at*vec2(.938,.159);
      rollWidth.y+=.5*mod(floor(rollWidth.x),2.);
      vec2 edge=.5-abs(fract(rollWidth)-.5);
      float seal=1.-smoothstep(.003,.023,min(edge.x,edge.y*5.81));
      float wear=noise(at*.346+glaze.w*33.31);
      float grime=(1.-smoothstep(56.,189.,range));
      float value=.932+.073*hash(floor(at*.227))-.26*seam-.143*seal*grime-.128*wear;
      float grey=dot(albedo,vec3(.28,.62,.1));
      albedo=mix(albedo,vec3(grey),.369)*value*(.464+1.443*scuff);
   }else if(m==48.||m==49.){
      vec2 t=at*vec2(.891,2.6);
      t.x+=.5*mod(floor(t.y),2.);
      vec2 e=.5-abs(fract(t)-.5);
      float v=min(e.x*1.11,e.y*.394);
      float near=1.-smoothstep(36.,123.,range);
      float seam=1.-smoothstep(.001,.017,v);
      albedo*=.891+.128*hash(floor(t))-.315*seam*near;
      albedo+=.042*near*exp(-121.*abs(v-.024));
   }
   return albedo;
}
void main(){
  float d=length(vPos);
  vec3 N=normalize(cross(dFdx(vPos),dFdy(vPos)));
  vec3 I=vPos/max(.0001,d);
  if(dot(N,I)>.0)N=-N;
  vec2 at=metre.xy;
  float above=metre.z,visibleSky=clamp(metre.w,.0,1.);
  float m=brick.w;
  float facing=clamp(-dot(N,I),.0,1.);
  vec3 surface=N;
  float spec=.016;
  float inner=.0;
  vec3 base=brick.rgb;
  vec2 dU=dFdx(at),dV=dFdy(at);
  vec3 right=normalize(vec3(N.z,.0,-N.x)+vec3(.000001,.0,.0));
  float dark=1.-smoothstep(.086,.771,day);
  float wet=smoothstep(.311,.917,storm);
  vec2 key=vec2(glaze.w,fract(glaze.w*71.37))*521.;
  vec2 panelD=at;
  if(m==60.||m==64.||m==65.){
     float duct=m==60.?1.:.0;
     float bronze=m==64.?1.:.0;
     vec2 pitch=at*mix(vec2(.931,1.738),vec2(.572,6.26),duct);
     vec2 space=.5-abs(fract(pitch)-.5);
     vec2 projection=min(vec2(1.),fwidth(pitch));
     float wire=1.-smoothstep(.027,.062+projection.x,space.x);
     float bar=1.-smoothstep(.019,.064+projection.y,space.y);
     wire=mix(wire,.147,smoothstep(.217,.711,projection.x));
     bar=mix(bar,.139,smoothstep(.187,.775,projection.y));
     if(duct>.5){
        base*=.634+.577*bar+.337*wire-.163*(fract(pitch.y)-.5)*(1.-projection.y);
        spec=.162;
     }else if(bronze>.5){
        base*=.946-.487*wire+.047*bar-.138*noise(pitch*vec2(.732,.114));
        spec=.474;
     }else{
        float around=max(bar*.867,wire);
        base*=.181+around;
        inner=(1.-around)*.719;
        panelD=at*vec2(.612,.398);
     }
  }else if(m==61.||m==62.){
     float red=m==61.?1.:.0;
     float signal=fract(clock*.561+glaze.w);
     float pulse=smoothstep(.612,.949,signal)*(1.-smoothstep(.949,1.,signal));
     vec3 ray=mix(vec3(1.),vec3(1.,.39,.283),red);
     float on=mix(.381+.661*dark,.342+1.237*pulse,red);
     float power=(.417*day+on*.782+dark*.744)*(.913+.274*facing);
     finish(atmos(ray*base*power,vPos),1.);
     return;
  }else if(m==63.){
     float fleck=noise(plot.xz*1.347+plot.y*.413)-.5;
     base*=.942+.128*fleck;
     spec=.293;
  }else if(m==67.){
     vec2 gap=.5-abs(fract(at)-.5);
     vec2 halfSize=clamp(fwidth(at)*.5,vec2(.001),vec2(.164));
     vec2 clear=smoothstep(vec2(.024,.011)-halfSize,vec2(.036,.015)+halfSize,gap);
     inner=clear.x*clear.y;
     base*=1.-inner;
     spec=.113;
  }else if(m==68.){
     float depth=abs(at.x-.5);
     base*=.641+.325*step(.373,depth)+step(.974,at.y)*.127;
     spec=.21;
  }else if(m==66.){
     vec2 p=plot.xz*4.677+plot.y*3.266;
     base*=.834+.276*noise(p)+.135*noise(3.618*p);
     spec=.043;
  }else if(m<48.){
     vec2 chart=vec2(mod(m,8.)*.125,(5.-floor(m*.125))*.166666667);
     vec2 cell=orderUV(at,chart);
     vec2 dx=dU*vec2(.1171875,.15625),dy=dV*vec2(.1171875,.15625);
     float pixel=max(length(dx),length(dy));
     float cap=min(1.,.01172/max(.00001,pixel));
     dx*=cap;dy*=cap;
     vec2 relief=vec2(.0);
     #ifndef ECONOMY
     if(d<177.){
        if(d<31.){
           vec2 slope=vec2(dot(I,right),I.y)/repeatSize;
           float closeUp=1.-smoothstep(16.,31.,d);
           vec2 offset=clamp(slope*closeUp/max(.471,facing),vec2(-.318),vec2(.318));
           float pitch=max(length(dU),length(dV));
           float bias=clamp(log2(max(1.,pitch*328.)),0.,3.781);
           float depth=elevationHit(at,chart,offset,bias,d);
           panelD=at-depth*offset;
           cell=orderUV(panelD,chart);
        }
        vec3 data=textureGrad(mouldings,cell,dx,dy).rgb;
        relief=(data.rg*2.-1.)*(1.-smoothstep(71.,177.,d));
        surface=normalize(N*sqrt(max(.123,1.-dot(relief,relief)))+right*relief.x+vec3(.0,relief.y,.0));
     }
     #endif
     vec3 weights=textureGrad(mullion,cell,dx,dy).rgb;
     inner=weights.b;
     // The close shop doors have their own moving rails and handles.
     // Clear the painted copies from the pane behind the new leaves.
     if(salon>.0&&salon<13.&&d<81.&&(m==33.||m==35.||m==37.||m==39.||m==40.||m==44.||m==45.||m==47.)){
       vec2 place=vec2((fract(at.x)-.5)*repeatSize.x,above);
       float clear=step(.191,place.y)*step(place.y,2.274)*(1.-smoothstep(51.,81.,d));
       float centre=1.-smoothstep(.35,.42,abs(place.x));
       if(m==39.)centre=1.-smoothstep(.527,.58,abs(place.x));
       inner=mix(inner,1.,clear*centre);
       weights.rg*=1.-clear*centre;
     }
     base=(weights.r*brick.rgb+weights.g*glaze.rgb)*1.30208;
     spec=.028+.089*weights.g;
     if(d>847.){
       float fade=smoothstep(847.,2251.,d);
       base=mix(base,brick.rgb*.782,fade);
       inner=mix(inner,.207,fade);
     }
  }else if(m==54.||m==56.){
     vec2 led=at*vec2(1.25,1.03);
     vec2 border=.5-abs(fract(led)-.5);
     float aperture=smoothstep(.009,.077,min(border.x,border.y));
     panelD=led;
     inner=.838*aperture;
     base*=1.-inner;
     spec=.114;
  }else if(d<413.)base=courses(m,at,d,base,spec);
  if(m>=50.&&m<=52.&&d<413.&&N.y>.321){
      float contact=districtLight(plot.xz).g;
      base*=1.-.479*contact*(1.-smoothstep(258.,413.,d));
  }
  if(d<128.){
    vec2 p=m<48.?at*repeatSize:at;
    vec2 site=p+key;
    float a=texture2D(asphalt_02,site*vec2(.318,.321)).g-.348;
    float chalk=texture2D(asphalt_02,site*vec2(1.129,1.49)).r-.364;
    float tear=noise(p*vec2(5.371,.361)+key);
    float near=1.-smoothstep(61.,128.,d);
    float dirt=exp(-1.121*max(.0,above+.194*tear));
    float waterline=1.-smoothstep(.038,.316,abs(above-.012-.044*a));
    float tint=.561*a+.241*chalk+.131*(tear-.49)-(.298*dirt+.317*waterline)*(1.-.821*chalk);
    base*=1.+tint*near;
  }
  float nl=max(.0,dot(surface,sun));
  float incident=clamp(dot(N,sun)*5.,.0,1.);
  float shade=streetShade(plot,N,d);
  float ao=clamp(.63+.37*visibleSky+.125*N.y,.297,1.);
  float e=.401*ao+.115*visibleSky+.104*N.y;
  // Diffuse bounce remains under a deep eave. Only the directional
  // term disappears with the sun. Keep silhouettes legible at dusk.
  float directWeight=clamp((shade-.506)/.494,.0,1.);
  float gain=e*(.922+.078*directWeight)+.751*nl*incident*directWeight;
  vec3 scale=mix(vec3(.917,.951,1.023),vec3(1.,.969,.917),smoothstep(-.146,.741,dot(N,sun)));
  vec3 face=lit(base*scale)*gain;
  float shine=pow(clamp(dot(reflect(I,surface),sun),.0,1.),min(133.,39.+spec*293.));
  face+=shine*(spec+wet*.167)*day*incident*shade*shade*(1.-storm*.746);
  if((m==63.||m==64.)&&d<733.){
     vec3 reflected=reflect(I,surface);
     float edge=pow(1.-facing,2.11);
     vec3 colour=air(reflected)*(.192+.541*edge)*spec;
     if(m==64.)colour*=vec3(1.125,.861,.317);
     face+=colour*(.386+.644*smoothstep(-.113,.883,reflected.y))*mix(.599,1.,shade);
  }
  if(d<588.&&above<19.){
     vec4 field=districtLight(plot.xz);
     face+=lampColour(field,base,1.143*exp(-.144*max(.0,above)));
     face+=passingLights(vPos)*base*.741;
  }
  if(inner>.014){
     float shop=step(.5,salon)*step(salon,12.5);
     float bright=(m==12.||m==15.||m==25.||m==26.||m==43.)?1.:.0;
     if(d<587.){
        face+=inner*roomLight(plot,panelD,key,repeatSize,I,N,right,d,visibleSky,shop,bright,shade,m);
     }else{
        float lights=step(.641,hash(floor(panelD)+key))*(1.-smoothstep(689.,2366.,d));
        face+=inner*(lit(vec3(.263,.318,.343)*(.716+.267*nl))+.382*dark*(.274+lights)*vec3(1.,.776,.46));
     }
  }
  finish(atmos(max(vec3(.001),face),vPos),1.);
}
`

export const exchangeSurface =
  io +
  lux +
  handover +
  `
uniform vec3 gardenOrigin;
void main(){
  if(conservatory(eye-gardenOrigin)>=.0)discard;
  vec3 N=normalize(cross(dFdx(vPos),dFdy(vPos)));
  float d=length(vPos);
  vec3 I=vPos/max(.001,d);
  float m=brick.w;
  vec2 at=metre.xy;
  float facing=abs(dot(N,I));
  float dark=1.-smoothstep(.086,.771,day);
  if(m==58.||m==59.){
     vec3 refl=reflect(I,N);
     float light=max(.0,dot(refl,sun));
     vec2 p=at;
     if(m==59.)p=vec2(atan(at.x,at.y)*7.64,length(at)*.391);
     vec2 width=.5-abs(fract(p)-.5);
     vec2 size=min(vec2(.25),fwidth(p));
     float structure=1.-smoothstep(.013,.047+size.x,width.x)*smoothstep(.024,.091+size.y,width.y);
     float metal=mix(structure,.172,smoothstep(.213,.671,max(size.x,size.y)));
     float mullion=1.-smoothstep(.017,.061+size.x*2.,.5-abs(fract(p.x*4.)-.5));
     metal=max(metal,.593*mullion*(1.-smoothstep(.091,.307,size.x)));
     float shade=skylineShade(plot,N,d);
     vec3 teal=lit(vec3(.338,.367,.351)*(1.01+.31*max(.0,N.y)))*shade;
     vec3 glass=mix(teal,air(refl)*vec3(.891,.928,.948),.36+.232*(1.-facing));
     glass+=vec3(1.,.938,.721)*pow(light,102.)*.861*day*(1.-storm);
     glass+=vec3(.786,.449,.173)*(.331+.298*hash(floor(p)))*dark;
     vec3 bars=lit(glaze.rgb)*.723+vec3(.276,.167,.074)*dark;
     finish(atmos(mix(glass,bars,metal),vPos),1.);
     return;
  }

  float shade=skylineShade(plot,N,d);
  vec3 c=brick.rgb;
  if(m<48.){
     vec2 q=fract(at)-.5;
     float tall=step(m,42.);
     float top=max(.0,q.y*(1.+tall*.14)+.033);
     float edge=length(vec2(q.x,max(.0,top)*tall));
     float gate=(1.-smoothstep(.407,.442,edge))*smoothstep(-.479,-.451,q.y);
     vec2 grid=.5-abs(fract(at*vec2(6.,4.))-.5);
     float rib=1.-smoothstep(.018,.073,min(grid.x,grid.y));
     vec3 outside=mix(c,vec3(.738,.674,.589),.266);
     vec3 inside=mix(vec3(.264,.347,.326),vec3(.139,.168,.152),rib);
     c=mix(outside,inside,gate);
     c=lit(c*(.914+.481*max(.0,dot(N,sun))))*mix(.714,1.,shade);
     c+=vec3(.774,.441,.189)*(.692-.447*rib)*gate*dark;
  }else c=lit(c*(.736+.566*max(.0,dot(N,sun))))*shade;
  finish(atmos(c,vPos),1.);
}
`
