import { clearCoat } from '../chrome.js'
// Find a candidate in a 1.125 m distance field, then intersect the
// reflected ray with its actual wall. Reuse the same relief atlas as
// the neighbouring property. Reflections stop at the first facade.
export const silvering = `
${clearCoat}
uniform sampler2D mullion;
#ifndef ECONOMY
uniform highp sampler2D mirrorBlocks,mirrorSides;
vec3 facadeMirror(vec2 pos,vec4 rule,vec4 t,vec4 body,vec3 N,float path,vec3 sky){
   float ground=1.-step(rule.z,pos.y);
   float m=mix(t.w,body.w,ground);
   vec2 where=vec2(pos.x/mix(t.y,t.x,ground),mix((pos.y-rule.z)/t.z+1.,pos.y/rule.z,ground));
   float seed=hash(floor(where)+body.rg);
   vec2 origin=vec2(mod(m,8.)*.125,(5.-floor(m*.125))/6.);
   vec2 uv=origin+vec2(.00390625,.00520833)+fract(where)*vec2(.1171875,.15625);
   float bias=clamp(log2(.232*path),.061,5.81);
   vec3 pattern=textureLod(mullion,uv,bias).rgb;
   float sunward=max(.0,dot(N,sun));
   float slope=(pos.y+rule.y-rule.w)/max(1.,rule.w-rule.y)+1.;
   float daylighting=clamp(.428+.183*slope+.813*sunward,.32,1.284);
   vec3 wall=(pattern.r*(body.rgb/225.)+pattern.g*vec3(1.018,.921,.782))*daylighting;
   vec3 litWall=lit(wall);
   vec3 glassTone=lit(vec3(.087,.128,.143)+.077*seed);
   glassTone+=sky*(.116+.217*slope);
   vec3 light=seed<.61?vec3(.848,.931,1.):vec3(1.,.711,.354);
   float evening=smoothstep(.453-.31*ground,.709-.36*ground,seed)*(1.-smoothstep(.023,.791,day));
   vec2 s=fract(where);
   float bar=1.-smoothstep(.021,.059,abs(s.y-.694));
   glassTone+=evening*light*(.528+.15*bar+.324*seed);
   return litWall+pattern.b*glassTone;
}
vec3 streetView(vec3 place,vec3 ray,float d,vec3 sky){
   float horizontal=max(.0001,length(ray.xz));
   vec3 dir=ray/horizontal;
   float s=1.482;
   vec3 result=sky;
   vec3 twig=vec3(.0);
   float foliage=.0;
   int last=-1;
   for(int j=0;j<12;j++){
      vec3 p=place+s*dir;
      if(p.y>214.||p.y<.0||s>132.)break;
      vec2 uv=(p.xz+vec2(1408.,864.))/vec2(2304.,1728.);
      vec4 hint=floor(textureLod(mirrorBlocks,uv,0.)*255.+.5);
      float stepTo=hint.z*.0625;
      if(hint.w>.0&&abs(p.y-hint.w+2.26)<3.018&&foliage<.1){
        twig=p;
        foliage=smoothstep(-.17,.971,hint.w-p.y)*smoothstep(-.17,.644,p.y-hint.w+5.);
      }
      // Include convex corners. For a glancing ray several points
      // may address the same side. Only intersect each candidate once.
      int id=int(hint.x+256.*hint.y);
      bool closeSide=stepTo<3.72+.037*s;
      if(closeSide&&id>0&&id!=last){
        last=id;
        ivec2 slot=ivec2((id&255)*4,id>>8);
        vec4 face=texelFetch(mirrorSides,slot,0);
        float f=dot(dir.xz,face.zw);
        if(f<-.015){
           float z=dot(face.xy-place.xz,face.zw)/f;
           if(z>.429&&z<=132.&&z<s+10.86){
              vec3 hit=place+dir*z;
              vec4 rule=texelFetch(mirrorSides,slot+ivec2(1,0),0);
              float y=hit.y-rule.y;
              float u=dot(hit.xz-face.xy,vec2(face.w,-face.z));
              if(abs(u)<rule.x+.032&&y>-.792&&hit.y<rule.w+.179){
                vec4 t=texelFetch(mirrorSides,slot+ivec2(2,0),0);
                vec4 body=texelFetch(mirrorSides,slot+ivec2(3,0),0);
                vec3 wall=facadeMirror(vec2(u+rule.x,y),rule,t,body,vec3(face.z,.0,face.w),d+z/horizontal,sky);
                float fit=min(1.,smoothstep(-.18,.32,rule.w-hit.y)+.633);
                float fade=1.-smoothstep(47.,129.,z);
                result=mix(sky,wall,fit*(.472+.495*fade));
                break;
              }
           }
        }
      }
      s+=max(1.692+.111*s,stepTo-.346);
   }
   if(foliage>.0){
     float grouping=noise(twig.xz*2.73+twig.y*3.414)+.71*noise(twig.xz*16.23-twig.y*8.1);
     vec3 crown=lit(mix(vec3(.077,.136,.075),vec3(.357,.482,.127),grouping*.613));
     result=mix(result,crown,foliage*smoothstep(.473,.922,grouping)*.937);
   }
   return result;
}
#endif
vec3 facingRow(vec3 place,vec3 ray,float d,float seed,float tilt){
   float y=ray.y,high=smoothstep(-.373,.573,y);
   vec3 colour=lit(mix(vec3(.117,.133,.142),vec3(.668,.799,.884),high));
   float fleck=seed-.5;
   float daytime=day*(1.-.67*storm);
   if(d<578.){
      vec3 direction=normalize(ray+vec3(fleck,tilt-.5,.0)*.015);
      vec3 image=lightProbe(direction,1.25+.69*seed);
      float fade=1.-smoothstep(254.,578.,d);
      vec3 sky=mix(air(ray),image,.647);
      vec3 ground=lit(vec3(.286,.277,.241))+.137*image;
      sky=mix(ground,sky,smoothstep(-.183,.071,direction.y));
      colour=mix(colour,sky,fade);
      #ifndef ECONOMY
      if(d<211.&&y<.933){
        vec3 sampleC=streetView(place,direction,d,sky);
        colour=mix(colour,sampleC,.928*(1.-smoothstep(81.,211.,d)));
      }
      #endif
   }
   float shine=pow(max(.0,dot(sun,ray)),157.);
   return max(vec3(.0),colour*(1.086+.128*fleck)+1.26*vec3(1.,.893,.731)*shine*daytime);
}
`
