// One print atlas. The tile coordinates here are in paper space, with
// Y down. The rest of the workshop keeps the lower left as its origin.
export const loomShader = `
uniform sampler2D loom;
vec3 swatch(vec2 q,vec4 area){
   vec2 uv=area.xy+mix(vec2(1.76),area.zw-1.76,clamp(vec2(q.x,1.-q.y),0.,1.));
   return texture2D(loom,vec2(uv.x,2048.-uv.y)/2048.).rgb;
}
vec3 slipcover(vec2 q, float j){
  vec2 span=vec2(446.,446.)/2048.;
  vec2 start=vec2(1153.+448.*j,1601.)/2048.;
  return textureGrad(loom,start+span*fract(q),span*dFdx(q),span*dFdy(q)).rgb;
}
vec3 plaque(vec2 q,float j){
  return swatch(q,vec4(mod(j,3.)*544.,1024.+160.*floor(j/3.),544.,160.));
}
vec3 suiteLevel(vec2 q,float j){
  return swatch(q,vec4(1632.+83.*mod(j,5.),1024.+80.*floor(j/5.),83.,80.));
}
vec3 letterPress(vec2 q,float j){
  return swatch(q,vec4(768.+640.*mod(j,2.),1664.+192.*floor(j/2.),640.,192.));
}
vec3 albumArt(vec2 q,float j){
  return swatch(q,vec4(384.*mod(j,2.),1664.,384.,384.));
}
vec3 tramPrint(vec2 q){
  return swatch(q,vec4(1152.,448.,896.,576.));
}
`
export const interiorSurfaces = `
vec3 woolCarpet(vec2 uv){
  vec3 c=swatch(uv,vec4(.0,.0,1152.,1008.));
  float red=smoothstep(.19,.38,c.r-c.g);
  float blue=smoothstep(.059,.146,c.b-c.r);
  c=mix(c,c.r*guildTrim*1.739,.36*red*(1.-smoothstep(.47,.81,c.g)));
  c=mix(c,c.b*guildPaint*1.893,.557*blue);
  return c;
}
// Stagger pairs of planks into herringbone. Offset every cut so even
// the knots do not line up two boards in a row. Coordinates in metres.
void parquet(inout vec3 colour,inout vec3 normal,inout float gloss,
             bool steps,out vec2 sampleAt){
  vec2 p=point.xz*(steps?5.372:7.896);
  if(!steps)p=mat2(.7071,-.7071,.7071,.7071)*p;
  vec2 tile=floor(p);
  float index=mod(tile.x-tile.y,12.);
  vec2 coord;
  if(steps){
     coord=p.xy+vec2(.0,5.149*floor(p.x));
     coord.y=mod(coord.y,10.)*.6;
     coord.x=fract(coord.x);
  }else if(index<6.)coord=fract(p.yx)+vec2(.0,index);
  else coord=fract(p.xy)+vec2(.0,11.-index);
  vec2 base=steps?vec2(tile.x,floor((p.y+tile.x*5.149)*.1)):index<6.?tile-vec2(index,.0):tile-vec2(.0,11.-index);
  float stain=hash(base+32.);
  float key=hash(base-14.);
  vec2 cuts=min(coord,vec2(1.,6.)-coord);
  float seam=min(cuts.x,cuts.y);
  float roundOff=max(.007,.42*length(fwidth(p)));
  float groove=1.-smoothstep(.01-roundOff,.019+roundOff,seam);
  float rim=1.-smoothstep(.011,.043+roundOff,seam);
  colour*=vec3(1.003,.989,.94)*(.871+.214*stain+.064*key);
  colour*=1.-(.461*groove+.166*rim)*(1.-smoothstep(.039,.421,roundOff));
  vec2 sub=vec2(coord.x*.146,coord.y*.107);
  sampleAt=sub+vec2(key,stain);
  vec2 slope=sign(coord-vec2(.5,3.))*clamp(1.-cuts/.061,.0,1.);
  normal=surfaceBump(normal,slope*.331*(1.-smoothstep(.021,.281,roundOff)),coord);
  gloss=.424+.119*key-.089*rim;
}
// A torn edge to the mountain prints with a little dry-brush texture.
vec3 radialArt(vec2 uv,float id){
  vec2 q=uv-.5;
  float paper=noise(uv*vec2(188.,93.));
  vec2 p=vec2(q.x*2.14,q.y)+vec2(.38,-.13);
  float y=q.y+.004*(paper-.5);
  vec3 c=mix(guildLinen*1.192,vec3(.284,.468,.52),smoothstep(-.153,.587,y));
  c=mix(c,vec3(1.,.871,.522),1.-smoothstep(.161,.169,length(p)));
  for(int j=0;j<6;j++){
    float f=float(j);
    float h=.021+.127*cos(q.x*7.83+id+f*.939)+.051*sin(q.x*31.+f)-.065*f;
    h+=.086*noise(vec2(q.x*17.+f,f+.813))+.014*noise(vec2(q.x*95.,f));
    float z=.12*sin(f*1.17);
    vec3 pigment=mix(guildTrim,guildPaint,smoothstep(.0,4.,f));
    pigment=mix(pigment,guildLinen,.466-f*.046+z);
    c=mix(c,pigment*(1.-.059*f),1.-smoothstep(h,h+.005,y));
  }
  if(y<-.226&&y>-.349){
    float d=noise(vec2(q.x*2.417,y*111.73));
    c=mix(c,mix(guildLinen,vec3(.214,.491,.691),d),.799);
    c+=smoothstep(.57,.661,d)*.284;
  }
  return c*(.921+.168*paper);
}
float segment(vec2 p,vec2 a){
   vec2 margin=abs(p)-a;
   float d=length(max(margin,.0));
   return 1.-smoothstep(.0,.053+min(.16,fwidth(p.y)*.63),d);
}
float clockGlyph(vec2 p,int i){
   int bits=i==0?63:i==1?6:i==2?91:i==3?79:i==4?102:i==5?109:i==6?125:i==7?7:i==8?127:111;
   vec2 d=vec2(.122,.015),v=vec2(.017,.128);
   float a=.0;
   if((bits&1)!=0)a+=segment(p-vec2(.0,.342),d);
   if((bits&2)!=0)a+=segment(p-vec2(.159,.17),v);
   if((bits&4)!=0)a+=segment(p-vec2(.159,-.17),v);
   if((bits&8)!=0)a+=segment(p+vec2(.0,.342),d);
   if((bits&16)!=0)a+=segment(p+vec2(.159,.17),v);
   if((bits&32)!=0)a+=segment(p+vec2(.159,-.17),v);
   if((bits&64)!=0)a+=segment(p,d);
   return min(a,1.);
}
float kitchenTime(vec2 q){
  int h=int(mod(gardenHands.x*1.9098593+.00002,24.));
  int m=int(mod(gardenHands.y*9.5492966+.00002,60.));
  vec2 p=vec2(q.x-.5,q.y-.5)*vec2(2.4,1.);
  if(abs(p.x)<.12)return (1.-smoothstep(.047,.072,length(abs(p)-vec2(.0,.144))));
  bool left=p.x<.0;
  int value=left?h:m;
  p.x+=left?.613:-.613;
  int n=p.x<.0?value/10:value%10;
  return clockGlyph(p-vec2(p.x<.0?-.229:.229,.0),n);
}
`
