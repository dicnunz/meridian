import { opposite } from '../downtown/opposite.js'
import {capKernel} from '../valley/caustic.js'
import {rainGlass,paneInputs} from '../valley/rainGlass.js'

// Common to transparent glass, painted metal, chrome and the bonnet as
// seen from the driver's eye. The data is in body coordinates, upstream
// of deformation, so wet patches turn with a door or stay on a dent.
export function enamelWeather(u){
 const source=paneInputs()
 const painter=rainGlass(source,(navigator.deviceMemory||8)<4?2:1,172133)
 u.coatCaps=source.rainFilm
 u.coatGauge=source.paneLevel
 return (p,t,rain,fast)=>{
    if(rain||source.rainFilm.value)painter.reflect(t,rain,p.y>2700?10:fast?2.1:.8)
 }
}
// In motion, the six faces of the last local probe can be several
// metres behind. Sample the same measured fronts, passing traffic and
// brake lamps as the shop windows. This also works outside the tiled
// districts where only cars and the existing panorama are available.
export const coachwork = `
#ifndef PLATOON
#define COACHWORK
${opposite}
#undef COACHWORK
vec3 reflectedTraffic(vec3 source,vec3 ray,vec3 fallback,float d,float strength){
   if(casting||mirroring||d>17.34||ray.y<-.594)return fallback;
   float useChart=strength*(.181+.819*smoothstep(-.59,-.03,ray.y));
   #ifndef ECONOMY
     float nearProbe=(1.-smoothstep(3.12,7.81,length(vPos-around.xyz)))*around.w;
     useChart*=1.-.896*nearProbe;
   #endif
   if(useChart<.022)return fallback;
   vec3 nearby=streetImage(ray,d,fallback,source.xz);
   return mix(fallback,nearby,useChart);
}
#endif
`
export const carReturn=`
uniform highp samplerCube streetCube;
uniform vec4 around;
uniform highp sampler2D coatCaps;
uniform vec4 coatGauge;
${capKernel.replaceAll('rainFilm','coatCaps').replace('paneLevel','coatGauge').replace('readCap','resinCap')}
vec3 movingImage(vec3 reflection,vec3 probe,float rough,bool glass){
        vec3 paint=lightProbe(probe,rough);
        #ifndef ECONOMY
        if(around.w>.0){
          // A box projection keeps lines reflected in adjacent panes
          // continuous as they turn away from the viewer.
          vec3 delta=vPos-around.xyz;
          float influence=1.-smoothstep(3.12,7.81,length(delta));
          if(influence>.0){
            vec3 bound=vec3(13.,reflection.y>.0?26.:1.41,16.);
            vec3 t=(bound-sign(reflection)*delta)/max(vec3(.001),abs(reflection));
            float range=max(.01,min(t.x,min(t.y,t.z)));
            vec3 sampleRay=delta+range*reflection;
            vec3 live=textureLod(streetCube,sampleRay,max(0.,rough-.39)).rgb;
            paint=mix(paint,live,around.w*influence*(glass?.973:.926));
          }
        }
        #endif
        return paint;
}
// Choose the two best conditioned coordinates on the stamping. Use the
// true screen derivatives to turn the cap normal back to camera space.
// Spreading the sheen over one pixel avoids hot flickering points when
// the paint is receding quickly.
vec4 lacquerDrops(vec3 rest,vec3 I,vec3 n,float d,float index,float visibility){
   vec3 da=dFdx(rest),db=dFdy(rest);
   vec3 a=dFdx(vPos),b=dFdy(vPos);
   vec3 weights=abs(cross(da,db));
   bool roof=weights.y>max(weights.x,weights.z);
   bool flank=weights.x>weights.z;
   vec2 s=roof?vec2(rest.x,-rest.z):flank?rest.zy:rest.xy;
   vec2 ax=roof?vec2(da.x,-da.z):flank?da.zy:da.xy;
   vec2 ay=roof?vec2(db.x,-db.z):flank?db.zy:db.xy;
   float rate=roof?.8472:.8116;
   float footprint=rate*max(length(ax),length(ay));
   if(footprint>.019||d>8.||n.y< -.417||coatGauge.x<=.0)return vec4(.0);
   vec2 delta=fract(vec2(.61723,.151917)*index);
   if(flank&&rest.x<.0&&!roof)delta+=vec2(.2641,.1729);
   vec3 drop=resinCap(s*rate+delta,footprint);
   float cover=smoothstep(.004,.095,drop.z)*(1.-smoothstep(.003,.016,footprint));
   if(cover<.001)return vec4(.0);
   float orient=sign(ax.x*ay.y-ax.y*ay.x);
   vec3 T=normalize(a*ay.y-b*ax.y);
   vec3 B=normalize(b*ax.x-a*ay.x);
   vec3 normal=normalize(n-.841*orient*(T*drop.x+B*drop.y));
   vec3 reflected=reflect(I,normal);
   float edge=clamp(1.-abs(dot(normal,I)),.0,1.);
   float fres=edge*edge*edge;
   vec3 tint=movingImage(reflected,reflected,1.722,true);
   float glint=pow(max(.0,dot(sun,reflected)),211.);
   float hit=visibility*glint*day*(1.-.944*storm);
   float weight=(.437+.263*fres+.131*min(1.,length(drop.xy)))*cover*coatGauge.x;
   vec3 c=tint*(.752+.477*fres)+vec3(2.29,1.95,1.28)*hit;
   return vec4(c,weight);
}
`
