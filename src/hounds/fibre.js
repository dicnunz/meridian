import {bones} from './points.js'
// Glints, eyelids, nose leather and the direction of the undercoat
// follow the same deformed rest pose. Keep the fur field in metres.
export const vertex=`
attribute vec4 tint;
attribute float joint;
attribute vec4 secondary;
uniform mat4 joints[${bones}];
uniform vec4 variation;
varying vec3 surface,local;
varying vec4 enamel;
void main(){
    int key=int(joint+.01);
    mat4 rig=joints[key];
    float other=secondary.y/255.;
    float third=secondary.w/255.;
    mat4 frame=rig*(1.-other-third);
    if(other>.0001)frame+=joints[int(secondary.x+.01)]*other;
    if(third>.0001)frame+=joints[int(secondary.z+.01)]*third;
    vec3 q=position;
    local=position;
    enamel=vec4(tint.rgb/255.,tint.w);
    if(tint.w>=5.&&tint.w<8.5){
       float bell=cos(1.916*clock+71.*variation.x);
       float blink=max(variation.w,smoothstep(.977,.9998,bell));
       q.y=mix(q.y,.708,.942*blink);
    }
    surface=mat3(modelMatrix)*mat3(frame)*normal;
    q=(frame*vec4(q,1.)).xyz;
    if((tint.w==1.||tint.w==31.)&&other>.001&&other<.999&&(key==2||key==0)){
       vec3 pivot=key==2?vec3(0.,.48,.218):vec3(0.,.449,-.141);
       vec3 delta=position-pivot;
       vec3 placed=mat3(frame)*delta;
       float gain=clamp(length(delta)/max(.001,length(placed))-1.,0.,.57);
       q+=placed*gain*.718*(1.-third);
    }
    vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*q;
    float a=rel.x/R,hs=sin(a*.5),r=R-rel.y-eye.y;
    vPos=vec3(r*sin(a),rel.y+2.*r*hs*hs,rel.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
    depth=gl_Position.w+1.;
    placeDepth();
}`
export const fragment=`
uniform vec4 variation;
varying vec4 enamel;
varying vec3 surface,local;
float markAt(vec3 v){
   return 1.-smoothstep(.49,1.,dot(v,v));
}
vec3 vest(float k){
    if(k<.34)return vec3(.691,.162,.079);
    if(k<.7)return vec3(.054,.378,.402);
    return vec3(.111,.253,.518);
}
vec3 canis(float part,vec3 p,float tone,float wisp){
   vec3 milk=vec3(.948,.898,.79),ink=vec3(.124,.116,.116);
   vec3 pale=vec3(.797,.652,.479);
   float x=abs(p.x),y=p.y,z=p.z;
   float young=variation.x;
   float face=smoothstep(.375,.449,z)*smoothstep(.563,.639,y);
   float hair=clamp(.72*tone+.19*wisp-.369,-.66,.679);
   float seam=y-.031*hair;
   float belly=(1.-smoothstep(.277,.414,seam))*(1.-smoothstep(.068,.148,x));
   float socks=1.-smoothstep(.048,.216,y);
   float cheek=smoothstep(.412,.519,z);
   float lip=1.-smoothstep(.615,.672,seam);
   float snout=smoothstep(.449,.573,z);
   float throat=smoothstep(.255,.342,z-.31*(y-.392)+.041*hair);
   vec3 c;
   if(variation.y<.5){
      // Rich copper, dark liver and pale cream retrievers.
      vec3 flame=vec3(.794,.465,.206),base=vec3(.568,.322,.186);
      if(young<.36) {flame=vec3(.384,.244,.165);base=vec3(.221,.14,.117);}
      if(young>.707){flame=vec3(.871,.693,.473);base=vec3(.726,.536,.328);}
      float depth=clamp(.142+.872*tone+.279*max(.0,1.-y)-.73*snout,.047,.981);
      c=mix(base,flame,depth);
      float ruff=smoothstep(.515,.732,1.-x+hair*.32);
      float tuft=max(.47*max(belly,.611*socks),max(throat*lip*.624,snout*lip*.884));
      c=mix(c,milk,tuft*ruff*(young<.36?.33:.81));
      if(part==2.)c*=vec3(.824,.696,.62)*(.938+.244*tone);
      if(part==3.)c=mix(c,pale,.53*(1.-smoothstep(.271,.389,y)));
      if(part==18.)c=mix(c,milk,.338);
   }else if(variation.y<1.5){
      // Individual white stockings, saddle, collar and split blaze.
      float leg=smoothstep(.134,.253,z);
      float foot=1.-smoothstep(.112,.151,seam-.096*leg*p.x-.007*young);
      float chest=throat*lip;
      float scarf=markAt(vec3(.68*x/.134,(y-.523)*8.61,(z-.242)*10.04+.17*hair));
      float blaze=1.-smoothstep(.009,.026,abs(p.x+.009*sin(y*39.+young*41.))-.021*hair);
      float flash=blaze*smoothstep(.43,.479,z+y*.056);
      float mask=1.-smoothstep(.011,.054,z-.478-.264*(seam-.67));
      float white=max(foot,max(max(chest,scarf),max(belly*.94,max(flash,1.-mask))));
      if(part==3.)white=1.-smoothstep(-.698,-.652,z-.054*hair);
      if(part==2.)white=0.;
      if(part==18.)white=1.;
      vec3 dark=young<.31?vec3(.388,.204,.123):ink;
      if(young>.771)dark=mix(dark,vec3(.47,.513,.521),smoothstep(.367,.621,tone+.173*hair));
      c=mix(dark,milk,white);
      if(young>.45&&young<.777){
         float spot=markAt(vec3((x-.047)*62.,(y-.726)*88.,(z-.458)*46.));
         float hocks=(1.-smoothstep(.19,.254,seam))*(1.-foot);
         c=mix(c,vec3(.856,.459,.219),max(spot*.91,hocks*.76));
      }
   }else{
      // A dark upper mantle or a grey olivine saddle, pale cheek and chest.
      bool frost=young>.669;
      float stripe=seam+.078*smoothstep(.057,.142,x)-.089*throat;
      float back=smoothstep(.387,.502,stripe);
      float mane=1.-smoothstep(.267,.397,z);
      float muzzle=smoothstep(.474,.53,z+.069*hair);
      float moon=markAt(vec3((x-.059)*29.,(y-.678)*18.,(z-.451)*17.21));
      float stripeNose=1.-smoothstep(.014,.053,x+.009*hair);
      float star=markAt(vec3((x-.05)*61.,(y-.728)*91.,(z-.457)*32.));
      float coat=max(mane*back,face*stripeNose*.678);
      if(part==2.)coat=.621+.379*smoothstep(.716,.859,y);
      if(part==3.)coat=.423+.481*smoothstep(.287,.417,seam);
      vec3 orange=frost?milk:vec3(.742,.473,.242);
      vec3 dark=frost?vec3(.303,.339,.362):ink;
      c=mix(orange,dark,max(coat,frost?0.:muzzle));
      float paleMask=max(1.-smoothstep(.291,.442,seam),moon);
      c=mix(c,frost?milk:pale,.51*paleMask*(1.-muzzle));
      c=mix(c,frost?milk:orange,.916*star);
      if(frost)c=mix(c,milk,max(muzzle,moon));
   }
   // Lids are inset under the brow. The bridge and eyes face forwards.
   float orbit=markAt(vec3((x-.046)*33.,(p.y-.708)*50.,(p.z-.469)*39.));
   float beak=markAt(vec3(x*23.,(y-.674)*26.,(z-.581)*30.));
   float seamMouth=markAt(vec3(0.,(y-.63-.046*(z-.54))*82.,(z-.535)*14.));
   c=mix(c,vec3(.117,.096,.078),max(orbit*.618,max(.387*seamMouth,.641*beak)));
   return c*(.889+.183*tone+.385*wisp);
}
void main(){
   vec3 p=local;
   vec3 n=normalize(surface),view=normalize(-vPos);
   if(dot(n,view)<0.&&enamel.w>1.5&&enamel.w<30.)n=-n;
   float d=length(vPos),key=clamp(dot(n,sun),0.,1.);
   float seed=variation.x;
   float part=floor(enamel.w+.5);
   bool strand=part>30.;
   if(strand)part-=30.;
   float shine=.028,hard=32.;
   float gloss=0.;
   float edge=pow(clamp(1.-abs(dot(view,n)),.0,1.),3.62);
   vec3 c=enamel.rgb;
   vec3 glow=vec3(0.);
   float ambient=1.;
   if(part<4.5||part==18.||part==21.){
      float side=abs(p.x);
      vec2 uv=vec2(.653*p.x+p.z,.61*p.x+p.y);
      float clump=noise(uv*19.+seed*27.);
      float tone=.618*noise(uv*4.57+seed*2.)+.382*clump;
      float hair=0.;
      float detail=1.-smoothstep(1.94,9.2,d);
      if(detail>.001){
         float curl=.039*clump+.031*p.y;
         vec2 across=vec2(side+.526*p.z,p.y+.163*p.z);
         vec2 down=vec2(p.y+.464*p.z,.69*p.x+.933*p.z);
         float where=smoothstep(.237,.418,p.y);
         if(part==2.)where=.09;
         vec2 a=uv*vec2(83.,519.)+vec2(31.,183.)*(p.z*.1+curl);
         vec2 b=down*vec2(81.,563.)+vec2(93.,7.)*curl;
         float thick=mix(noise(b),noise(a),where);
         hair=detail*(thick-.5)*.639;
         #ifndef ECONOMY
         if(d<3.288){
            vec2 hairs=mix(down,across,where)*vec2(83.,966.)+.073*clump;
            hair+=(1.-smoothstep(.674,3.288,d))*(noise(hairs)-.5)*.56;
         }
         #endif
      }
      c=canis(part,p,tone,hair);
      if(part==21.){
        float lip=smoothstep(.74,.95,enamel.r+.132*hair);
        c=mix(c,vec3(.146,.105,.086),lip);
        c*=.86+.16*tone;
      }else if(part==18.){
        float inside=smoothstep(.593,.61,p.y)*smoothstep(.434,.506,p.z);
        c=mix(c,vec3(.184,.127,.119),inside);
      }
      if(strand)c*=.84+.17*enamel.r+.212*enamel.g;
      // Darken the throat, armpits and insides of the legs.
      float inner=1.-smoothstep(.044,.083,side);
      float leg=1.-smoothstep(.314,.413,p.y);
      float bib=markAt(vec3(.37*p.x/.086,(p.z-.358)*15.,(p.y-.558)*17.));
      float mask=markAt(vec3((side-.069)*52.,(p.z-.401)*16.,(p.y-.672)*19.));
      ambient-=.281*inner*leg+.216*bib+.185*mask;
      shine=.049+.093*edge;
      glow+=max(.0,dot(-view,sun))*.063*edge*vec3(1.,.72,.428);
   }else if(part==5.||part==19.||part==20.){
      c*=.781+.25*noise(p.xz*131.);
   }else if(part==6.||part==7.||part==8.){
      if(part==6.)c*=.938+.347*noise(p.xy*311.);
      shine=.874;hard=263.;gloss=.163;
      if(part==8.)glow+=vec3(.631,.783,.794);
   }else if(part==9.||part==13.){
      shine=.623;hard=72.;gloss=.254;
   }else if(part==11.){
      c=vest(fract(seed+.18));
      float cord=abs(fract((p.x+.657*p.z+.311*p.y)*121.)-.5);
      c*=.729+.539*cord;
   }else if(part==12.){
      c*=.753+.429*noise(p.xy*317.);
      shine=.297;hard=87.;gloss=.067;
   }else if(part==15.){
      float groove=1.-smoothstep(.001,.004,abs(p.x));
      c*=.993-.324*groove+.13*noise(p.xz*137.);
      shine=.171;hard=62.;gloss=.041;
   }
   if(gloss>.001)glow+=air(reflect(-view,n))*gloss;
   float spec=pow(clamp(dot(n,normalize(sun+view)),.0,1.),hard);
   float shadow=direct(vPos);
   float occ=.766+.234*smoothstep(.0,.173,p.y);
   vec3 lamp=vec3(1.,.91,.79)*spec*shine;
   vec3 shade=mix(vec3(.473,.488,.512),vec3(.796,.808,.814),.5+.5*n.y);
   vec3 body=c*shade*ambient*occ+c*key*vec3(.618,.561,.49)+lamp+(.054+.113*key)*edge;
   vec3 colour=lit(body)*shadow+glow*(.39+.61*day);
   if(day<.83)colour+=(.116+.771*c)*passingLights(vPos);
   finish(atmos(colour,vPos),1.);
}`
