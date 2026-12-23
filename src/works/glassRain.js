import {paneOptics} from '../valley/caustic.js'
import {enamelField} from './enamelField.js'
export const glazing=`
${paneOptics}
${enamelField}
vec3 pieceLight(vec3 c){
  c=max(vec3(.0),c)*worksState.x*(1.+.553*day*inPorch(worksEye));
  #ifdef TEST_PLANT
     return testPrint(c);
  #else
     return sqrt(c);
  #endif
}
vec4 waterLens(vec4 base,vec3 p,vec3 N,vec3 I,float d,float phase,float shelter,
               vec2 coord,float margin,vec3 coating,float dirt){
   vec2 ax=dFdx(coord),ay=dFdy(coord);
   vec3 X=normalize(cross(vec3(.0,1.,.0),N)+vec3(.0000001,.0,.0));
   vec3 Y=cross(N,X);
   vec2 st=vec2(dot(p,X),dot(p,Y));
   vec2 seed=fract(phase*vec2(.75487766,.56984029));
   float scale=.75612+.167*seed.y;
   vec2 uv=st*scale+seed;
   float size=max(length(dFdx(uv)),length(dFdy(uv)));
   if(paneLevel.x<=.0||d>7.3||abs(N.y)>.96||margin<=.005||size>.022)return base;
   vec3 profile=readCap(uv,size);
   float specular=profile.z;
   float spall=1.-smoothstep(.0037,.021,size);
   float fade=paneLevel.x*spall*smoothstep(.005,.041,margin)*(1.-smoothstep(3.1,7.3,d));
   float cover=smoothstep(.004,.119,specular)*fade;
   if(cover<.0007)return base;
   // Adhesion leaves the drop a little steeper on its downhill face.
   vec3 grad=(X*profile.x+Y*profile.y)*(.944+.146*max(.0,profile.y));
   vec3 normal=faceforward(N,I,N);
   vec3 from;
   bool interior=shelter>.5;
   vec3 toward=throughBead(I,normal,grad,interior,from);
   float total=1.-step(.05,dot(toward,toward));
   float tilt=smoothstep(.19,1.121,length(grad));
   // A drop can return the inside of the room to someone on either
   // side of a window. Read from the same directional light survey as
   // the bearings and the brass. The other hemisphere looks out to sky.
   vec3 room=metalReflection(p,from,.123,.98,vec3(.046,.033,.028));
   vec3 sky=skyWorks(from);
   float sense=dot(from,normal);
   float field=interior?sense:-sense;
   vec3 ret=mix(sky,room,smoothstep(-.26,.26,field));
   float light=pow(max(.0,dot(sun,from)),164.);
   ret+=tintedSun()*light*(3.+33.*day)*(1.-.938*storm)*(1.-smoothstep(-.35,.12,field));
   vec3 sheen=pieceLight(ret);
   float rim=pow5w(1.-clamp(abs(dot(I,normalize(normal-grad))),.0,1.));
   vec3 tap=base.rgb;
   if(paneLevel.z>.0&&total<.5){
      vec2 bend=projectDeflection(I,toward)*.682;
      vec3 under=underPane(bend,coord,ax,ay);
      tap=mix(under,base.rgb,min(.79,base.a*(.667+.241*dirt)));
   }
   float tight=smoothstep(.029,.38,specular);
   float glint=clamp(.045+.321*rim+.163*tilt+total*.761,.032,.95);
   // The bright half of each miniature image is upside down. Surface
   // reflection grows at the perimeter and at total internal reflection.
   float reverse=dot(Y,grad);
   vec3 lightPool=pieceLight(skyWorks(normalize(I+grad*2.7)));
   vec3 pass=tap*(1.-.37*tilt-.18*total)*(.946+.078*tight);
   pass=mix(pass,lightPool*coating,.086+.197*tilt);
   pass=mix(pass,sheen,glint)+sheen*max(.0,reverse)*(.052+.167*tilt);
   pass+=vec3(1.,.822,.647)*max(.0,light)*(.544+.631*tight)*(1.-.963*storm)*day;
   if(paneLevel.z<=.0)cover*=.524;
   return beadLayer(base,pass,cover);
}
`
