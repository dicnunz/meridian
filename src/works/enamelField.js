// Radiance measured along rays from eight rows through the pump floor,
// upper air and west shop. Each direction is stored twice. The warm
// reflected lamplight is independent of the cool daylight. No screen
// history is used, so a pan cannot uncover an uninitialised reflection.
export const enamelField=`
#if !defined(SIDING) && !defined(POLISHED)
uniform sampler2D angularField;
const vec2 anchor[8]=vec2[](
 vec2(-8.427,2.219),vec2(-2.809,3.095),vec2(2.809,2.511),vec2(8.427,2.657),
 vec2(-3.879,8.372),vec2(3.879,7.204),vec2(-16.862,2.258),vec2(-13.384,1.820));
vec3 directionAt(int row,float column,vec3 target,float mip,float intensity){
   vec3 v=target-vec3(anchor[row],(column-3.5)*6.15);
   vec3 u=v/max(.000001,dot(abs(v),vec3(1.)));
   vec2 d=u.xz;
   if(u.y<.0)d=(1.-abs(d.yx))*mix(vec2(-1.),vec2(1.),step(vec2(.0),d));
   // Sixteen guard texels either side, folded over the octahedron's
   // four seams. Flip the Y address for a browser-decoded image.
   vec2 tile=vec2(column+.5,float(row)+.5)+d*(80./192.);
   vec2 coord=vec2(tile.x*.125,1.-tile.y*.0625);
   vec3 sky=textureLod(angularField,coord,mip).rgb;
   vec3 hot=textureLod(angularField,coord-vec2(.0,.5),mip).rgb;
   vec3 a=sky*sky,b=hot*hot;
   vec3 sunMass=mix(vec3(.016,.033,.089),vec3(.946,.991,1.013),day)
              *(1.-.442*storm)*mix(vec3(1.),vec3(1.084,.921,.744),gold);
   return .227*(sunMass*a/max(vec3(.072),1.-a)+intensity*b/max(vec3(.058),1.-b));
}
vec3 metalReflection(vec3 p,vec3 R,float rough,float value,vec3 fallback){
   if(value<.01||rough>.621||worksMirror)return fallback;
   bool annexe=p.x< -10.812&&p.y<4.17;
   bool upper=!annexe&&p.y>5.416;
   vec2 chart=annexe?vec2(6.,1.):upper?vec2(4.,1.):vec2(.0,3.);
   float cell=annexe?(p.x+16.862)/3.478:upper?.5+p.x/7.758:1.5+p.x/5.618;
   vec2 local=clamp(vec2(cell,3.5+p.z/6.15),vec2(.0),vec2(chart.y,7.)-.0001);
   vec2 tile=floor(local),f=local-tile;
   int row=int(chart.x+tile.x);
   vec3 mid=annexe?vec3(-14.169,1.96,.0):vec3(.0,7.3,.0);
   vec3 box=annexe?vec3(3.36,1.967,24.91):vec3(10.66,7.342,25.044);
   vec3 wall=(box-(p-mid)*sign(R))/max(vec3(.00001),abs(R));
   float near=min(wall.x,min(wall.y,wall.z));
   vec3 target=p+R*max(.27,near);
   // Avoid singularities when projecting from a point just inside
   // the wall by blending in a small part of the uncorrected ray.
   target+=R*(.21+rough*.67);
   float s=float(textureSize(angularField,0).x)*(1./1536.);
   float mip=max(.0,log2(s*min(13.164,.689+34.48*rough*rough)));
   float intensity=mix(1.,annexe?.617:.298,day);
   vec3 c=vec3(.0);
   for(int j=0;j<4;j++){
     int k=j/2;
     vec2 w=mix(1.-f,f,vec2(float(k),float(j-2*k)));
     c+=directionAt(row+k,tile.y+float(j-2*k),target,mip,intensity)*w.x*w.y;
   }
   float fade=(1.-smoothstep(.392,.62,rough))*value;
   if(!annexe)fade*=.58+.42*smoothstep(.0,.831,abs(p.y-5.416));
   return mix(fallback,c,fade);
}
#endif
`
