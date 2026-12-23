import {rates} from './crank.js'
import {boardShader} from './feeder.js'
// Render the moving pointers at coverage-resolved width instead of
// relying on subpixel geometry. The scale and indices are engraved on
// the stationary plate underneath. Radius = 1 at the edge of the dial.
export const needles=`
uniform float civicHour;
${boardShader}
bool switchDial(vec2 pixel){
 return pixel.y>3104.&&pixel.y<3360.&&pixel.x>1024.&&pixel.x<1792.;
}
float armWeight(vec2 q,float a,float lo,float hi,float w,float px){
 vec2 d=vec2(sin(a),cos(a));
 float u=dot(q,d);
 float weight=w*mix(1.,.368,smoothstep(.06,hi,u));
 vec2 r=q-d*clamp(u,lo,hi);
 return (1.-smoothstep(weight-px,weight+px,length(r)))*lim(weight/(.55*px+.00001));
}
void printChart(inout vec3 base,inout vec3 surface,inout float rough,mat3 frame,
 vec2 coords,vec2 dx,vec2 dy,vec3 p,float stain){
 vec2 pixel=vec2(coords.x,1.-coords.y)*4096.;
 base=textureGrad(foundryType,coords,dx,dy).rgb;
 bool timepiece=pixel.y>2336.&&pixel.y<3360.&&pixel.x>=2048.&&pixel.x<3072.&&length(pixel-vec2(2560.,2848.))<513.;
 bool meter=pixel.y>2336.&&pixel.y<2848.&&pixel.x<2048.&&length(vec2(mod(pixel.x,512.)-256.,pixel.y-2592.))<257.;
 bool board=switchDial(pixel);
 bool paper=pixel.y>=1216.&&pixel.y<=2336.;
 bool brass=(pixel.x>=3072.&&pixel.y>2336.&&pixel.y<2848.)||(pixel.y>448.&&pixel.y<1216.&&pixel.x<2048.);
 float edge=0.;
 float scale=timepiece?512.:board?128.:256.;
 float px=clamp(3072.*max(length(dx),length(dy))/scale,.00035,.7);
 vec2 local=vec2(p.x+p.y*.213+p.z*.762,p.y-.328*p.x+p.z*.228);
 float spot=crease(local*42.)*.59+crease(local*118.)*.31+crease(local*284.)*.1;
 float fog=.62*stain+.21*spot+.17*crease(local*3.161);
 float scratch=crease(local*vec2(132.,7.624));
 float shell=smoothstep(.708,.82,.651*spot+.349*scratch);
 rough=paper?.751:brass?.386:.315;
 if(meter||timepiece||board){
   float id=floor(pixel.x/512.);
   vec2 center=timepiece?vec2(2560.,2848.):vec2((id+.5)*512.,2592.);
   int kind=clamp(int(floor((pixel.x-1024.)/256.)),0,2);
   if(board)center=vec2(1152.+256.*float(kind),3232.);
   vec2 q=(pixel-center)*vec2(1.,-1.)/scale;
   float r=length(q);
   float hand=0.,silhouette=0.,shaft=.0;
   vec3 pigment=vec3(.135,.102,.062);
   vec2 ghost=q-vec2(.017,-.022);
   if(timepiece){
     float minute=civicHour*TAU_SITE;
     float hour=minute/12.;
     hand=max(armWeight(q,minute,-.137,.804,.024,px),armWeight(q,hour,-.129,.564,.046,px));
     silhouette=max(armWeight(ghost,minute,-.137,.804,.024,px),armWeight(ghost,hour,-.129,.564,.046,px));
     shaft=.048;
   }else if(board){
     float a=radians(256.*instrumentReading(p,kind)-128.);
     hand=armWeight(q,a,-.136,.833,.0238,px);
     silhouette=armWeight(ghost,a,-.136,.833,.026,px);
     pigment=kind==1?vec3(1.,.817,.401):vec3(.716,.138,.056);
     shaft=.082;
   }else{
     int idx=clamp(int(floor((p.z+19.2)/9.6)),0,3);
     float rate=vec4(${rates.map(x=>x.toFixed(5)).join(',')})[idx];
     float phi=crankState[idx].x;
     float working=step(.01,rate);
     float steam=working*(1.-steamCut[idx]),flow=working*(1.-streamCut[idx]);
     float value=id<1.?steam*(.582+rate*.116+.015*sin(2.*phi)+.0024*sin(6.*phi)):
        id<2.?.137+flow*(.581+.043*rate+.017*sin(.061*clock)):
        id<3.?(rate/K_PI+.0013*working*sin(4.*phi))*(1.-governorLoss[idx]):
        .731+.024*sin(.251*clock+.137*p.z);
     float a=radians(274.*value-137.);
     hand=armWeight(q,a,-.193,.794,.0271,px);
     silhouette=armWeight(ghost,a,-.193,.794,.0301,px);
     pigment=id>2.?vec3(1.,.794,.381):vec3(.704,.108,.037);
     shaft=.069;
   }
   base=mix(base*(1.-.424*silhouette),pigment,hand);
   base=mix(base,vec3(.16,.135,.108),1.-smoothstep(shaft-px,shaft+px,r));
   base=mix(base,vec3(.91,.731,.449),1.-smoothstep(.58*shaft-px,.58*shaft+px,r));
   // Thin polished crystal, convex towards the room.
   surface=normalize(frame*vec3(q*.092,1.));
   rough=.178;
   edge=smoothstep(.681,.996,r)*.344;
   shell*=.177;
 }
 base*=clamp(1.232-.632*fog-edge,.44,1.039);
 base=mix(base,brass?vec3(.133,.271,.219):vec3(.327,.241,.162),shell*(paper?.126:.53));
 rough=clamp(rough+.113*shell+.174*(spot-.5),.119,.897);
}
`

// The artwork on a round dial is triangulated like a fan, so averaging
// the binary shadow field separately per triangle would create spokes
// of darkness. Under the crystal, evaluate the finite strip light in
// the exact frame of the physical lamp instead.
export const instrumentResponse=`
void crystalLight(vec3 p,vec3 N,vec3 V,vec2 uv,inout vec3 bounce,inout vec3 lobe){
 vec2 px=vec2(uv.x,1.-uv.y)*4096.;
 bool wall=px.x>=2048.&&px.x<3072.&&px.y>2336.&&px.y<3360.&&length(px-vec2(2560.,2848.))<513.;
 bool dial=px.x<2048.&&px.y>2336.&&px.y<2848.&&length(vec2(mod(px.x,512.)-256.,px.y-2592.))<257.;
 if(wall){
    bounce=mix(vec3(.158,.113,.068),vec3(.197,.199,.179),day);
    return;
 }
 if(switchDial(px)){
   // In each shallow curved crystal the shop pendants are at their
   // surveyed locations. Only the west windows supply the cool glint.
   vec3 r=reflect(-V,N);
   vec3 light=vec3(-13.46,3.189,round((p.z+21.49)/6.142)*6.142-21.49);
   vec3 to=light-p;
   float d2=dot(to,to);
   bounce=vec3(.058,.047,.044)+vec3(.094,.108,.111)*day
      +vec3(.237,.171,.086)*max(0.,dot(to,N))/(d2*sqrt(d2));
   float h=max(.0,dot(to,r));
   vec3 delta=to-r*h;
   lobe+=vec3(.466,.318,.152)*exp(-dot(delta,delta)*19.);
   if(r.x<-.13&&day>.0){
     vec3 w=p+(-17.616-p.x)/r.x*r;
     vec3 panes=vec3(1.716,1.463,1.694)-abs(w.z+vec3(16.086,10.372,5.061));
     float frameEdge=min(max(max(panes.x,panes.y),panes.z),.995-abs(w.y-2.268));
     float panesLit=smoothstep(-.143,.147,frameEdge);
     float doorLit=smoothstep(.0,.276,min(1.091-abs(w.z+21.6),3.01-w.y))*step(.0,w.y);
     float glint=panesLit*(.67+.33*smoothstep(.0,.164,abs(mod(w.y-1.264+.25,.5)-.25)));
     lobe+=vec3(.026,.039,.052)*day*(glint+doorLit)*(.59+.41*-r.x);
   }
   return;
 }
 if(!dial)return;
 float z=9.6*clamp(floor((p.z+19.2)/9.6),0.,3.)-14.4;
 vec3 bulb=vec3(clamp(p.x,-3.504,-1.744),2.415,z+3.566);
 vec3 D=bulb-p;
 float d2=dot(D,D);
 vec3 L=D*inversesqrt(d2);
 float angular=clamp(dot(L,N),.0,1.);
 float radiant=.187*angular/(d2+.016);
 vec3 lamp=vec3(1.,.781,.534);
 bounce=vec3(.071,.074,.079)*(.32+.68*day)+lamp*radiant;
 vec3 R=reflect(-V,N);
 vec3 centreline=p+R*(D.z/max(.02,R.z));
 float u=length(centreline-vec3(clamp(centreline.x,-3.494,-1.753),2.415,bulb.z));
 lobe+=lamp*exp(-u*u*216.)*.266;
}
`
