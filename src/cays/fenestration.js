// Windows share a single generated rectangle at the far levels.
// Close up, follow a sight line through a bay to the nearest of the
// floor, ceiling, rear wall and reveals. Lamps and shelves have their
// own depth. All the glass in a room shares a seed and a light switch.
export const sash = `
uniform sampler2D windowStock;
float band(float x,float r,float edge){
 return 1.-smoothstep(r-edge*.511,r+edge*.511,abs(x));
}
float frameBox(vec2 xy,vec2 h,float feather){
 vec2 q=abs(xy)-h;
 return 1.-smoothstep(-feather*.54,feather*.54,max(q.x,q.y));
}
vec3 lodge(vec2 loc,vec2 uv,vec3 dir,float k,float seed,float d,float night,
           float smoothing,float shop,vec3 pigment,out vec3 insideLight){
 float f=hash(floor(uv)+vec2(seed*.553,71.37));
 float occ=step(.462,hash(vec2(seed*73.18,f*73.06)));
 float open=mix(occ,.42+.58*occ,shop);
 float yellow=hash(vec2(seed+1.12,f));
 vec3 bulb=mix(vec3(1.,.681,.327),vec3(.924,.772,.541),f);
 if(yellow>.92)bulb=vec3(.582,.766,.951);
 vec3 room=mix(vec3(.35,.286,.194),vec3(.187,.286,.32),yellow);
 float light=.25;
 if(d<180.){
   // Project the ray into a room in half-window units.
   float deep=mix(3.547,5.43,shop);
   float l=1.397+.643*shop;
   float h=1.283+.412*shop;
   vec2 v=dir.xy/max(.074,dir.z);
   vec2 farWalls=(vec2(l,h)-loc*sign(v))/max(abs(v),vec2(.001));
   float t=min(deep,min(farWalls.x,farWalls.y));
   vec2 p=loc+v*t;
   vec2 e=abs(p);
   float ceiling=step(h-.02,p.y);
   float boards=step(h-.02,-p.y);
   float back=step(deep-.011,t);
   float side=step(l-.017,e.x);
   float grain=noise(vec2(p.x*2.6+seed,p.y*3.4));
   float roll=1.-smoothstep(.118,.653,min(l-e.x,h-e.y));
   float corner=1.-smoothstep(.0,.443,abs(deep-t));
   light=.158+.23*t/deep+.492*ceiling+.118*boards+.145*grain;
   light*=1.-.193*min(1.,roll+corner);
   room=mix(room,vec3(.348,.188,.099),boards);
   room=mix(room,vec3(.531,.456,.348),ceiling);
   float beam=band(p.x,.073,smoothing)*ceiling;
   room*=1.-.56*beam;
   if(back>.5){
    float art=frameBox(p-vec2(f*.751-.31,.23),vec2(.533,.361),smoothing);
    float mat=frameBox(p-vec2(f*.751-.31,.23),vec2(.447,.282),smoothing);
    room=mix(room,vec3(.081,.046,.034),art);
    room=mix(room,vec3(.336,.543,.543)*(.49+grain),mat);
    float bench=frameBox(p-vec2(-.219,-1.),vec2(1.126,.461),smoothing);
    room=mix(room,pigment*.39,bench);
   }
   float width=.176+shop*.288;
   float u=loc.x+v.x*1.849+(f-.5)*1.287;
   float y=loc.y+v.y*1.849-.53;
   float pendant=band(u,width-.33*y,smoothing)*band(y,.118,smoothing)*step(1.851,t);
   float cord=band(u,.017,smoothing)*step(.11,y)*step(1.85,t);
   light*=1.-cord*.57;
   light+=pendant*2.048;
   room=mix(room,bulb*.8,pendant);
   // Silhouettes on one or two nearer planes. Shop bays use a full
   // display of bottles. Linen and half-drawn blinds in the apartments.
   if(shop>.5){
    float zf=.983;
    vec2 q=loc+v*zf;
    vec2 grid=q*vec2(4.+floor(f*5.),2.753);
    vec2 s=fract(grid)-.5;
    float rag=hash(floor(grid)+f);
    float shelf=band(s.y,-.011+.072,smoothing*3.)*step(q.y,.325);
    float bottle=(frameBox(s-vec2(.0,.19),vec2(.234,.244-rag*.095),smoothing*3.)+
    frameBox(s-vec2(.0,.39),vec2(.10,.12),smoothing*3.))*step(q.y,.31)*step(.214,rag);
    float inFront=step(zf,t);
    light*=1.-.71*shelf*inFront;
    room=mix(room,vec3(.431,.246,.143)+vec3(.31,.281,.345)*cos(rag*vec3(11.,7.,13.)),min(1.,bottle)*inFront*.746);
   }else{
    vec2 q=loc+v*.226;
    float width=(.93-.4*f)+.165*sin(q.y*2.466);
    float folds=.381+.321*sin(q.x*48.47);
    float area=smoothstep(width-.049,width+.013,abs(q.x))*step(.217,t);
    room=mix(room,vec3(.766,.649,.537)*(.68+folds),area*.713);
    float blind=smoothstep(1.66-yellow,1.735-yellow,q.y);
    room=mix(room,vec3(.42,.398,.327)*(.91+.23*cos(q.y*67.)),blind);
    light*=1.-.45*area-.279*blind;
   }
   float halo=exp(-1.749*dot(vec2(u,y),vec2(u,y)));
   light+=.311*halo*step(1.69,t);
 }
 float warm=night*(.922+.189*yellow)*open;
 room*=.218+.114*open;
 insideLight=bulb*(light*1.85+.057+shop*.151)*warm*(.632+room*5.04);
 vec3 result=room*(light+.689);
 if(shop>.5&&d<142.){
    vec2 glass=loc+dir.xy*(.251/max(.09,dir.z));
    vec2 silhouette=glass*vec2(.417,.461)+.5;
    float border=1.-smoothstep(.928,1.176,max(abs(glass.x),abs(glass.y)));
    float code=mod(seed,64.);
    vec2 origin=vec2(mod(code,8.),7.-floor(code/8.));
    vec2 stock=(origin+clamp(silhouette,.012,.986))*.125;
    vec4 a=textureLod(windowStock,stock,clamp(log2(98.*smoothing),.0,4.47));
    float density=border*(1.-smoothstep(64.,136.,d));
    vec3 shelves=a.rgb*vec3(.972,.886,.816);
    result=result*(1.-a.a*density)+shelves*density;
    insideLight=insideLight*(1.-a.a*density*.918)+1.02*shelves*density*night;
    insideLight+=shelves*density*.253;
 }
 return result;
}
vec3 casement(vec2 uv,vec3 paint,vec3 dir,vec3 env,float k,float d,float seed,float night,
              out vec3 shine,out float gloss){
 vec2 delta=clamp(fwidth(uv),vec2(.0006),vec2(1.414));
 float edge=max(delta.x,delta.y);
 vec2 a=fract(uv)-.5;
 float f=hash(floor(uv)+vec2(seed,.392));
 bool shop=k>=40.;
 bool palace=k==28.||k==29.;
 bool loft=k==26.||k==30.;
 float base=k==24.||k==22.?.214:.239;
 if(k==27.||k==20.)base=.201;
 if(loft)base=.318;
 if(palace)base=k==29.?.446:.372;
 vec2 span=shop?vec2(.439,.407):vec2(base,loft?.301:k==29.?.439:palace?.392:.281);
 a.y+=shop?.023:.019;
 float threshold=(k==21.||k==24.||k==27.)?.137:.0;
 vec2 q=a/span;
 bool arch=k==40.||k==42.||k==44.||k==46.||threshold>.0;
 vec2 size=abs(a)-span;
 if(arch&&a.y>span.y-span.x*.81){
    float y=(a.y-span.y)/.81+span.x;
    float circle=length(vec2(a.x,y))-span.x;
    size=vec2(circle,min(circle,size.y));
 }
 float boundary=max(size.x,size.y);
 float clear=1.-smoothstep(-.614*edge,.578*edge,boundary);
 float trim=1.-smoothstep(.036-.49*edge,.048+.49*edge,boundary);
 float above=smoothstep(.4,.5,abs(a.y));
 vec3 chalk=vec3(.937,.857,.691);
 if(k==26.||k==30.) chalk=vec3(.496,.407,.307);
 if(palace)chalk=k==29.?vec3(.283,.369,.419):vec3(.806,.701,.532);
 vec3 wall=paint;
 if(!shop){
   float ledge=smoothstep(.392,.465,a.y)*(1.-smoothstep(.457,.471,a.y));
   if(k==25.||k==28.)wall=mix(wall,chalk,.76*ledge);
   float dust=1.-smoothstep(.016,.286,boundary);
   wall*=1.-.26*dust-.081*above;
   if(loft){
     vec2 bricks=uv*vec2(9.473,26.);
     bricks.x+=.5*mod(floor(bricks.y),2.);
     vec2 s=abs(fract(bricks)-.5);
     float seam=smoothstep(.39,.494,max(s.x,s.y));
     float contact=1.-smoothstep(.005,.033,edge);
     wall*=1.+(.175*(hash(floor(bricks))-.513)-seam*.244)*contact;
   }
 }
 if(shop)chalk=mix(chalk,paint,.734);
 vec3 pigment=mix(wall,chalk,trim);
 vec3 metal=loft?vec3(.166,.21,.208):k==21.||k==20.?vec3(.843,.779,.651):vec3(.234,.251,.236);
 if(shop)metal=mix(metal,paint,.68);
 float weight=palace?.008:.014;
 float edgeGap=band(boundary+.007,weight,edge);
 float bar=band(a.x,weight*.75,delta.x);
 float crossbar=band(a.y-(arch?.112:.043),weight*.8,delta.y);
 if(arch){
   crossbar=max(crossbar,band(a.y-(span.y-span.x*.81),weight,delta.y));
   if(a.y>span.y-span.x*.81&&edge<.037){
    float fan=atan((a.y-span.y)/.81+span.x,a.x)*5.;
    bar=max(bar,band(sin(fan),.117,edge*7.33));
   }
 }
 if(loft||k==20.||k==21.){
    crossbar=max(crossbar,band(abs(a.y)-.151,weight*.56,delta.y));
    bar=max(bar,band(abs(a.x)-span.x*.497,weight*.493,delta.x));
 }
 float lattice=min(1.,max(max(bar,crossbar),edgeGap));
 float fall=1.-smoothstep(.03,.147,edge);
 float grid=mix(.14,lattice,fall);
 float glass=clear*(1.-grid);
 vec3 roomLight=vec3(.0),room=vec3(.0);
 if(clear>.001){
  room=lodge(q,uv,dir,k,seed,d,night,min(.191,edge*3.),shop?1.:.0,paint,roomLight);
 }
 // A reflection and a pale, double-thickness quartz edge still read on
 // the shadow side. Slightly different angles break up whole storeys.
 float slope=clamp(1.-dir.z,.0,1.);
 float ref=.202+.506*pow(slope,3.);
 float variance=.617+.44*f+.079*cos(a.y*3.14159+f);
 vec3 cold=env*variance*(1.21+f*.392);
 if(palace){
    cold*=k==29.?vec3(.627,.895,1.02):vec3(.975,.923,.863);
    ref+=k==29.?.271:.063;
    roomLight*=k==29.?.741:.92;
 }
 vec3 back=mix(room,cold,min(.831,ref+(shop?.096:.162)));
 back*=.652+.348*smoothstep(-.01,.063,-boundary);
 vec3 part=mix(metal,back,1.-grid);
 vec3 rgb=mix(pigment,part,clear);
 shine=roomLight*glass;
 float tooFar=smoothstep(.314,1.183,edge);
 shine=mix(shine,night*vec3(.127,.084,.051)*(shop?1.61:1.),tooFar);
 rgb=mix(rgb,mix(wall,env*.344,shop?.668:.302),tooFar);
 gloss=glass*(1.-tooFar);
 return rgb;
}
`
