// Inlay, grit and a little moisture from the planters, in metric
// coordinates. The directional rose is cut from the paving itself.
export const stonework = `
float sel(float d,float width,float aa){
 return 1.-smoothstep(max(.0,width-aa),width+aa,abs(d));
}
vec3 medallion(vec3 surface,vec2 p,float aa){
 float r=length(p);
 if(r>6.1)return surface;
 vec3 honey=vec3(.666,.493,.247),obsidian=vec3(.208,.256,.246),shell=vec3(.861,.794,.682);
 float a=atan(p.x,-p.y);
 float h=cos(a*8.);
 float s=cos(a*16.);
 float c=cos(a*4.);
 float star=2.312+.236*h+1.106*pow(max(.0,.5+.5*h),4.)+.87*pow(max(.0,.5+.5*c),12.);
 vec3 inner=mix(shell,obsidian,sel(r-4.416,.43,aa));
 inner=mix(inner,obsidian,sel(r-3.546,.13,aa));
 inner=mix(inner,honey,max(sel(r-4.113,.046,aa),sel(r-4.762,.056,aa)));
 inner=mix(inner,vec3(.161,.191,.176),sel(r-5.371,.149,aa));
 inner=mix(inner,honey,sel(r-5.371,.049,aa));
 float tick=sel(r-4.44,.18-.102*s,aa)*sel(sin(a*48.),.33,aa*9.);
 inner=mix(inner,shell,tick);
 inner*=.849+.151*smoothstep(.0,.035+aa,abs(sin(a*24.))*r);
 inner=mix(inner,obsidian,1.-smoothstep(star-.036-aa,star+.062+aa,r));
 inner=mix(inner,mix(honey,shell,smoothstep(-.02,.02,sin(a*8.))),1.-smoothstep(star-.22-aa,star-.161+aa,r));
 inner=mix(inner,obsidian,sel(r,.561,aa));
 inner=mix(inner,honey,sel(r-.72,.057,aa));
 return mix(surface,inner,.904*(1.-smoothstep(5.591-aa,5.598+aa,r)));
}
struct Travertine{vec3 pigment;vec2 slope;float rough;float moisture;};
Travertine concourse(vec2 p,float d,bool outside){
 vec2 q=abs(p),tile=outside?vec2(.726,1.164):vec2(.942,1.293);
 vec2 fw=fwidth(p);
 float aa=clamp(max(fw.x,fw.y)*.674,.0008,.31);
 vec2 t=(p+.5*tile)/tile;
 t.x+=mod(floor(t.y),2.)*.5;
 vec2 id=floor(t),st=fract(t);
 vec2 edge=min(st,1.-st)*tile;
 float closest=min(edge.x,edge.y);
 float join=1.-smoothstep(.0,.006+aa,closest);
 join*=clamp(.018/(aa+.006),.0,1.);
 float variety=hash(id),dim=hash(id+12.);
 vec3 base=mix(vec3(.516,.481,.422),vec3(.698,.651,.548),variety);
 base+=vec3(.066,.042,.027)*dim;
 float e=abs(q.x-5.187),f=abs(q.x-12.779);
 float z=abs(q.y-42.483);
 if(outside){
   e=abs(q.x-12.351);f=abs(q.x-34.476);z=abs(q.y-51.946);
 }
 float band=min(e,min(f,z));
 vec3 dark=vec3(.147,.208,.203)*(.786+.414*dim);
 base=mix(base,dark,sel(band,.451,aa));
 base=mix(base,vec3(.843,.805,.694),sel(band-.532,.067,aa));
 base=mix(base,dark,sel(band-.761,.074,aa));
 float inlay=sel(band-.349,.042,aa)+sel(band-.686,.021,aa);
 float center=sel(q.x-1.41,.029,aa)*(1.-smoothstep(.02,.064,aa));
 base=mix(base,vec3(.667,.491,.267),clamp(inlay+.74*center,.0,1.));
 if(!outside)base=medallion(base,p,aa);
 float bright=1.-.071*(1.-smoothstep(.0,.023+aa,closest));
 base*=bright*(1.-.421*join);
 if(outside)base*=.958;
 vec2 wetBand=vec2(abs(q.x-8.26),abs(abs(mod(q.y,12.)-6.)-4.31));
 float irrigation=1.-smoothstep(1.37,3.36,wetBand.x);
 float damp=irrigation*(.68+.36*storm)+(outside?storm:.289*storm);
 float puddle=.0;
 float rough=.353;
 vec2 slope=vec2(.0);
 if(d<92.){
   vec2 spot=(vec2(.873*p.x+.488*p.y,.873*p.y-.488*p.x)+vec2(variety*2.1,dim*1.79))*.241;
   vec2 surfaceUV=(vec2(3.,2.)+fract(spot)*.951+.0245)*.25;
   vec2 dx=.057*dFdx(p),dy=.057*dFdy(p);
   vec3 material=textureGrad(mill,surfaceUV,dx,dy).rgb;
   float stain=dot(material,vec3(.194,.707,.099));
   vec2 dust=(vec2(2.,0.)+fract(p*.399)*.95+.025)*.25;
   float grit=textureGrad(mill,dust,dx*1.66,dy*1.66).g;
   vec2 spots=(vec2(.0,.0)+fract(p*.214)*.95+.025)*.25;
   float dried=textureGrad(mill,spots,dx*.892,dy*.892).r;
   float vein=.811*stain+.189*grit;
   float scuff=abs(dried-.521);
   base*=clamp(.32+1.294*vein+.38*(grit-.473),.3,1.384);
   float water=.43*noise(p*.713)+.31*noise(p*1.81)+.26*dried;
   puddle=smoothstep(.729,.789,water+damp*.287);
   float path=1.-smoothstep(.07,1.39,abs(q.x-3.557));
   rough=.32+.448*(grit-.412)+.353*scuff-.094*path-.209*puddle;
   base*=1.-.19*puddle-.059*scuff;
   #ifndef ECONOMY
   if(d<48.){
     vec3 n=textureGrad(relief,surfaceUV,dx,dy).rgb*2.-1.;
     vec3 micro=textureGrad(relief,dust,dx*1.66,dy*1.66).rgb*2.-1.;
     slope=(n.xy*.287+micro.xy*.036)*(1.-.899*puddle);
     slope+=(sign(st-.5)*(1.-smoothstep(vec2(.001),fw+vec2(.007),edge)))*clamp(.0029/aa,.0,.45);
     slope+=(vec2(variety,dim)-.5)*.0045;
     slope*=1.-smoothstep(16.,48.,d);
   }
   #endif
 }
 if(p.x< -17.531){
  float track=abs(p.x+21.34);
  float way=abs(track-2.464);
  float lip=sel(way,.39,aa);
  if(track<1.771)base=mix(base,dark,.728);
  if(track<1.9){
    float flange=sel(track-.708,.112,aa);
    base=mix(base,vec3(.093,.113,.117),flange);
  }
  vec3 safety=vec3(.839,.517,.096)*(.824+.23*dim);
  vec2 grip=mod(p*.987,.079)-.0395;
  safety*=.816+.291*smoothstep(.011,.016+aa,length(grip));
  base=mix(base,safety,lip);
  base=mix(base,dark,sel(way-.443,.044,aa));
  rough+=.057*lip;
 }
 float drain=sel(abs(q.x-10.082),.087,aa);
 if(drain>0.){
    float stripe=sel(mod(p.y,.051)-.0255,.012,aa);
    float slat=stripe*sel(q.x-10.082,.061,aa);
    base=mix(base,vec3(.353,.336,.281)*(1.-.82*slat),drain);
    rough=.331;
 }
 Travertine outStone;
 outStone.pigment=base;
 outStone.rough=clamp(rough,.108,.872);
 outStone.slope=slope;
 outStone.moisture=puddle;
 return outStone;
}
float mirrorWeight(float rough,float wet,float fresnel){
 return (.049+fresnel*.393+.146*wet)*(1.07-.859*rough);
}
vec3 floorGloss(vec3 nr,vec3 view,float rough,float wet,float fresnel){
 vec3 ray=reflect(-view,nr);
 vec3 light=air(ray);
 vec3 fallback=light*(.309+.19*clamp(ray.y,.0,1.))+.044;
 #ifndef ECONOMY
 if(deckMirror){
   vec2 p=gl_FragCoord.xy/pixels;p.y=1.-p.y;
   float sx=.009*rough+.0003;
   vec2 k=vec2(sx,sx*1.81)*(.85+view.y);
   p=clamp(p+(nr.xz*vec2(1.,-1.))*(.034+.094*rough),.002,.998);
   vec3 t=texture2D(mirrorMap,p).rgb*.326;
   t+=texture2D(mirrorMap,p+k*vec2(-1.,.36)).rgb*.172;
   t+=texture2D(mirrorMap,p+k*vec2(.36,1.)).rgb*.166;
   t+=texture2D(mirrorMap,p+k*vec2(1.,-.36)).rgb*.171;
   t+=texture2D(mirrorMap,p+k*vec2(-.36,-1.)).rgb*.165;
   float border=smoothstep(.0,.026,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
   fallback=mix(fallback,t,border);
 }
 #endif
 float factor=mirrorWeight(rough,wet,fresnel);
 return fallback*fallback*factor;
}
`
