import { roan } from '../valley/fauna/roan.js'
import { bones } from './points.js'
// Glints, eyelids, nose leather and the direction of the undercoat
// follow the same deformed rest pose. Keep the fur field in metres.
export const vertex = `
attribute float undercoat;varying float dimCoat;
attribute vec4 tint;
attribute float joint;
attribute vec4 secondary;
uniform mat4 joints[${bones}];
uniform vec4 variation;
varying vec3 surface,local;
varying vec4 enamel;
void main(){
      dimCoat=undercoat;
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
       float cy=enamel.g*.047-.0235;
       float cx=(enamel.r-.5)*.061;
       float lower=.076*cx*sign(position.x)-.001416*(1.-min(1.,43.61*abs(cx)));
       float travel=blink*enamel.b;
       q.y+=(lower-cy)*travel;
       q.xz+=vec2(sign(position.x)*.548,.84)*travel*max(.0,.00287-.00179*abs(cx)*57.);
       // Keep the pigment attached to each lid as it travels across
       // the eye. Only the iris silhouette closes to the seam.
    }
    if(tint.w==12.)q.x*=1.+.0167*sin(clock*5.95+variation.x*32.);
    vec3 axis=normal;
    if(key==5){
       // The strip starts flat. Only the part past the lower lip
       // rolls down. Keep its normal aligned with the rolled surface.
       float extension=length(rig[2].xyz);
       float forward=.497+(q.z-.497)*extension;
       float reach=max(0.,forward-.569);
       float turn=1.-exp(-reach*51.);
       q.y-=.811*reach*turn;
       q.z-=.24*reach*turn/extension;
       q.y+=.0027*smoothstep(.566,.578,forward)+.0031*sin(12.*clock)*smoothstep(.578,.611,forward);
       axis.z+=axis.y*turn*1.14;
    }
    surface=mat3(modelMatrix)*mat3(frame)*axis;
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
    if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
    depth=gl_Position.w+1.;
    placeDepth();
}`
export const fragment = `
varying float dimCoat;
uniform vec4 variation;
varying vec4 enamel;
varying vec3 surface,local;
${roan}

float markAt(vec3 v){
   return 1.-smoothstep(.49,1.,dot(v,v));
}
vec3 vest(float k){
    if(k<.34)return vec3(.428,.126,.087);
    if(k<.7)return vec3(.142,.227,.194);
    return vec3(.117,.181,.266);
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
      vec3 flame=vec3(.727,.492,.294),base=vec3(.568,.322,.186);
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
         float spot=1.-smoothstep(.06,1.39,length(vec3((x-.046)*53.,(y-.727+.262*(x-.047)+hair*.022)*77.,(z-.458)*41.)));
         float hocks=(1.-smoothstep(.19,.254,seam))*(1.-foot);
         c=mix(c,vec3(.745,.419,.221),max(spot*(.557+hair*.571),hocks*.69));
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
      float star=markAt(vec3((x-.05)*52.,(y-.728+.043*hair)*89.,(z-.457)*31.));
      float hood=smoothstep(.536,.771,y)*smoothstep(.297,.386,z)*(1.-smoothstep(.461,.554,z))*(1.-smoothstep(.674,.765,y)*.15);
      float mask=markAt(vec3((x-.043)*23.,(y-.703+.016*hair-.196*(x-.047))*29.,(z-.448)*28.));
      float coat=max(mane*back,face*stripeNose*.678);
      coat=max(coat,max(.952*mask,hood*(.755+.537*hair)));
      if(part==2.)coat=.621+.379*smoothstep(.716,.859,y);
      if(part==3.)coat=.423+.481*smoothstep(.287,.417,seam);
      vec3 orange=frost?milk:vec3(.742,.473,.242);
      vec3 dark=frost?vec3(.303,.339,.362):ink;
      c=mix(orange,dark,max(coat,frost?0.:muzzle));
      float paleMask=max(1.-smoothstep(.291,.442,seam),moon);
      c=mix(c,frost?milk:pale,.51*paleMask*(1.-muzzle));
      c=mix(c,frost?milk:orange,.651*star);
      if(frost)c=mix(c,milk,max(muzzle,moon));
   }
   // Lids are inset under the brow. The bridge and eyes face forwards.
   float socket=(y-.708+.016*hair);
   float orbit=markAt(vec3((x-.046)*37.,socket*54.,(p.z-.469)*39.));
   float arch=markAt(vec3((x-.047)*38.,(socket-.017+.18*(x-.047))*85.,(p.z-.461)*44.));
   float cheekbone=markAt(vec3((x-.056)*33.,(socket+.018-.31*(x-.062))*67.,(p.z-.462)*35.));
   c=mix(c,pale,(.179*arch+.132*cheekbone)*(variation.y<.5?.89:variation.y<1.5?.194:.641));
   float beak=markAt(vec3(x*23.,(y-.674)*26.,(z-.581)*30.));
   float seamMouth=markAt(vec3(0.,(y-.63-.046*(z-.54))*82.,(z-.535)*14.));
   c=mix(c,vec3(.117,.096,.078),max(orbit*.527,max(.451*seamMouth,.74*beak)));
   return c*(.872+.211*tone+.342*wisp);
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
      float clump=roan(p*24.+seed*21.);
      float tone=.548*patches(p*4.84+seed*2.)+.452*clump;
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
         float crown=smoothstep(.583,.682,p.y)*smoothstep(.319,.431,p.z);
         vec2 comb=a;
         float thick=mix(noise(b),noise(a),where);
         // Hair grows back from the bridge, fans around the eyes and
         // turns downward at the sides. Keep it in the rest pose as
         // the whole muzzle moves.
         if(crown>.002) {
            float sweep=.45*smoothstep(.02,.081,side)+.41*(1.-smoothstep(.674,.726,p.y));
            comb=vec2(p.y-.78*p.z,side+(p.y-.698)*sweep-.371*p.z);
            comb.y+=.008*clump+.0017*sin(p.x*211.+23.*p.z);
            comb*=vec2(138.,683.);
            thick=mix(thick,noise(comb),crown*.71);
         }
         float fine=roan(p*vec3(649.,719.,179.)+clump*.491);
         hair=detail*((thick-.5)*.497+(fine-.5)*.612);
         #ifndef ECONOMY
         if(d<3.288){
            vec2 hairs=mix(down,across,where)*vec2(83.,966.)+.073*clump;
            float flyaway=noise(hairs);
            if(crown>.002)flyaway=mix(flyaway,noise(comb*vec2(2.87,1.71)+vec2(0.,.56*thick)),crown*.74);
            float fade=1.-smoothstep(.554,3.188,d);
            hair+=fade*(flyaway-.5)*.541;
         }
         #endif
      }
      c=canis(part,p,tone,hair);
      if(part==21.){
        float lip=smoothstep(.74,.95,enamel.r+.132*hair);
        c=mix(c,vec3(.146,.105,.086),lip);
        c*=.86+.16*tone;
        vec2 points=(p.yz+vec2(.004*sin(171.*p.z),.0016*tone))*vec2(132.,103.);
        vec2 spot=fract(points)-.5;
        float follicles=(1.-smoothstep(.049,.217,length(spot)))*(1.-lip)*smoothstep(.502,.549,p.z);
        c*=1.-.324*follicles;
      }else if(part==18.){
        float rim=.607+.006*(1.-smoothstep(.414,.514,p.z))-.004*smoothstep(.542,.577,p.z);
        float inside=smoothstep(rim-.003,rim+.001,p.y+hair*.002);
        c=mix(c,vec3(.137,.091,.084)*(.81+.22*tone+.29*hair),inside);
      }
      if(strand)c*=.912+.126*enamel.r+.119*enamel.g;
      // Darken the throat, armpits and insides of the legs.
      float inner=1.-smoothstep(.044,.083,side);
      float leg=1.-smoothstep(.314,.413,p.y);
      float bib=markAt(vec3(.37*p.x/.086,(p.z-.358)*15.,(p.y-.558)*17.));
      float mask=markAt(vec3((side-.069)*52.,(p.z-.401)*16.,(p.y-.672)*19.));
      ambient-=.281*inner*leg+.216*bib+.185*mask;
      shine=.038+.092*edge;
      glow+=max(.0,dot(-view,sun))*.063*edge*vec3(1.,.72,.428);
   }else if(part==22.){
      c*=.72+.24*noise(p.zy*264.);
      shine=.129;hard=66.;gloss=.012;
   }else if(part==19.||part==20.){
      c*=.781+.25*noise(p.xz*131.);
   }else if(part==5.||part==6.||part==7.){
      float side=sign(local.x);
      vec2 st=(enamel.xy-.5)*vec2(.061,.047);
      if(part==6.){
        vec2 look=st+vec2(side*.00126-.00068*sin(2.886*clock+seed*57.),.00041*sin(3.86*clock));
        float r=length(look);
        float size=.00561+.00074*(1.-day);
        float angle=atan(look.y,look.x+.000001);
        float ray=sin(angle*52.76+.326*sin(angle*73.)+r*328.);
        vec3 iris=vec3(.361,.199,.088)*(.873+.266*ray+.229*roan(vec3(look*1055.,seed)));
        if(variation.y>1.5&&seed>.743)iris=vec3(.368,.511,.539)*(.816+.361*ray);
        c=mix(vec3(.017,.014,.013),iris,smoothstep(size-.00043,size+.00031,r));
        c=mix(c,vec3(.043,.026,.023),smoothstep(.00821,.01037,r));
        c=mix(c,vec3(.153,.098,.062),smoothstep(.011,.016,r));
        c*=.763-.352*smoothstep(.0006,.0069,look.y);
        vec3 rayEye=reflect(-view,n);
        float glint=smoothstep(-.041,.248,rayEye.y)*(1.-smoothstep(.433,.93,rayEye.y));
        glow+=air(rayEye)*(.087+.153*glint);
        glow+=vec3(.367,.384,.41)*pow(max(.0,dot(rayEye,normalize(vec3(.63,.88,.66)))),82.);
        shine=.673;hard=241.;
      }else if(part==5.){
        float fleck=roan(p*vec3(594.,918.,681.))-.5;
        float r=length(st*vec2(1.,1.528))+.00124*fleck;
        vec3 base=canis(1.,p,roan(p*19.+seed),fleck);
        c=mix(vec3(.109,.069,.057),base,smoothstep(.0125,.0187,r));
        c*=.934+.291*fleck;
        gloss=.021;
      }else c=vec3(.119,.074,.066);
   }else if(part==9.||part==13.){
      c*=vec3(.676,.729,.804);
      shine=.378;hard=82.;gloss=.083;
   }else if(part==10.){
      float blush=noise(vec2(p.x*163.,p.y*51.));
      float edgeFur=noise(vec2(p.y*104.,p.x*523.));
      c*=.76+.176*blush+.41*edgeFur;
      c=mix(vec3(.201,.157,.124),c,smoothstep(.735,.789,p.y));
   }else if(part==11.){
      c=vest(fract(seed+.18));
      float cord=abs(fract((p.x+.657*p.z+.311*p.y)*121.)-.5);
      c*=.694+.359*cord+.236*roan(p*596.);
   }else if(part==12.){
      float skin=roan(p*811.);
      float ridge=1.-smoothstep(.00029,.00136,abs(p.x));
      float hole=1.-smoothstep(.378,.613,enamel.r);
      c=vec3(.145,.117,.113)*(.781+.291*skin+.217*roan(p*199.))*(1.-.49*ridge);
      c=mix(c,vec3(.028,.019,.019),hole);
      shine=(.118+.264*skin)*(1.-hole);hard=92.;gloss=(.086+.016*skin)*(1.-hole);
   }else if(part==15.){
      float groove=1.-smoothstep(.0004,.0032,abs(p.x+.00041*sin(p.z*167.)));
      float fine=noise(p.xz*617.);
      float velvet=noise(p.xz*168.);
      c*=.947-.233*groove+.094*velvet+.096*fine;
      c*=mix(vec3(.77,.62,.57),vec3(1.),smoothstep(.526,.614,p.z));
      shine=.188+.23*fine;hard=141.;gloss=.029;
   }
   if(gloss>.001)glow+=air(reflect(-view,n))*gloss;
   float spec=pow(clamp(dot(n,normalize(sun+view)),.0,1.),hard);
   float shadow=direct(vPos);
   float occ=.766+.234*smoothstep(.0,.173,p.y);
   vec3 lamp=vec3(1.,.91,.79)*spec*shine;
   vec3 shade=mix(vec3(.473,.488,.512),vec3(.796,.808,.814),.5+.5*n.y);
   vec3 body=c*shade*ambient*occ+c*key*vec3(.618,.561,.49)+lamp+(.054+.113*key)*edge;
   float seamSoft=(part==21.||part==1.)?smoothstep(.428,.47,p.z)*smoothstep(.636,.645,p.y)*(1.-smoothstep(.657,.68,p.y))*smoothstep(.016,.038,abs(p.x)):0.;
   float cover=sqrt(dimCoat);
   if(strand)cover=max(.663,cover);
   body*=mix(vec3(.417,.384,.361),vec3(1.019),max(.951*seamSoft,cover));
   vec3 colour=lit(body)*shadow+glow*(.39+.61*day);
   if(day<.83)colour+=(.116+.771*c)*passingLights(vPos);
   finish(atmos(colour,vPos),1.);
}`
