import { lux } from '../gleam.js'
import { streetProjection } from '../bitumen.js'
const reach = `
centroid varying vec3 gardenPoint,softAxis,coords;
centroid varying vec4 pigment;
flat varying vec2 wash;
`
export const nurseryVertex =
  streetProjection +
  reach +
  `
attribute vec4 siting,stretch,detail,tint;
attribute vec3 roundNormal;
void main(){
  vec3 p=position*stretch.xyz;
  float sn=sin(siting.w),cs=cos(siting.w);
  mat2 turn=mat2(cs,-sn,sn,cs);
  p.xz=turn*p.xz;
  // Flex the outermost pinnae back under the eaves. Only the
  // last few centimetres curve in. The cane remains vertical.
  vec2 ab=p.xz+detail.xy;
  vec2 edge=vec2(3.471,15.064);
  vec2 interval=vec2(.339,.355);
  vec2 into=max(vec2(.0),abs(ab)-edge);
  vec2 excess=into*into/(interval+into);
  p.xz-=sign(ab)*excess;
  float crown=max(0.,p.y-2.417);
  p.y-=crown*crown/(crown+.633);
  vec3 q=p+siting.xyz;
  if(tint.w<24.||tint.w>28.){
    float t=clock*1.216+q.x*1.147+q.z*.616+1.361*p.y;
    float r=min(1.8,p.y*p.y*.769)*.012;
    q.x+=r*(sin(t)+.47*cos(t*1.44));
    q.z+=r*.61*cos(t-.721);
  }
  gardenPoint=q;
  if(!casting){
     vec3 n=roundNormal/stretch.xyz;
     n.xz=turn*n.xz;
     softAxis=n;
     coords=vec3(uv,position.y);
     pigment=tint;
     wash=detail.zw;
  }
  streetscape(modelMatrix[3].xyz-eye+q);
}
`
export const nurserySurface =
  reach +
  lux +
  `
float threadLine(float x){
   float w=abs(fwidth(x));
   return (1.-smoothstep(.018,.094+.51*w,abs(fract(x)-.5)))*(1.-smoothstep(.286,.86,w));
}
void main(){
   float d=max(.001,length(vPos));
   vec3 I=vPos/d;
   vec3 N=cross(dFdx(vPos),dFdy(vPos));
   if(dot(softAxis,softAxis)>.024)N=softAxis;
   N=normalize(N);
   if(dot(N,I)>.0)N=-N;
   vec2 g=coords.xy;
   float m=floor(pigment.w+.5);
   float v=g.y,u=2.*g.x-1.,w=abs(u);
   float close=1.-smoothstep(4.19,13.528,d);
   bool green=(m>=21.&&m<=24.)||m==26.||m==37.;
   bool bloom=(m>=29.&&m<=31.);
   vec3 base=pigment.rgb*vec3(.933+.147*wash.x,.933+.145*wash.y,.933+.14*wash.x);
   float shine=.1,transmit=.19;
   float scatter=0.;
   float ao=.631+.369*smoothstep(.0,.611,coords.z);
   vec2 speck=gardenPoint.xz*vec2(31.65,29.6)+gardenPoint.y*vec2(12.31,23.293);
   if(green){
      transmit=m==24.?.28:.462;
      shine=.318;
      float age=.773+.273*smoothstep(.0,.626,v);
      if(m==26.||m==37.){
          age=.862+.243*v;
          ao=.981;
          u=fract(g.x*24.)*2.-1.;
          w=abs(u);
          base+=vec3(.078,.096,.027)*close*(1.-smoothstep(.0,.061+fwidth(u),w));
      }
      base*=age*1.031;
      if(m==22.){
          // Holes in the lamina, with the older leaves split right out
          // to the edge. The cutout follows the veins on either flank.
          float vein=v*7.53-w*(.83-.286*w)+.114*sign(u);
          vec2 hole=vec2((w-.431-.137*cos(v*51.2))*9.8,(fract(vein)-.46)*3.713);
          float edge=.455+.083*sin(v*63.3);
          bool notch=abs(fract(vein+.093)-.5)<(w-edge)*.44;
          if(v>.111&&v<.937&&(dot(hole,hole)<.908||notch))discard;
      }
      if(close>.001){
         float branch=m==21.?36.4:8.13;
         float vein=v*branch-w*(m==21.?2.112:1.046)+w*w*.147+.14*sign(u);
         float thin=threadLine(vein);
         float spine=1.-smoothstep(.009,.052+fwidth(u),w);
         float tips=smoothstep(.913,.991,w);
         if(m==23.||m==24.){
            thin=threadLine(g.x*17.26+v*.416);
            spine*=.41;
            if(m==24.)base=mix(base,base*vec3(1.37,1.19,.63),.73*tips);
         }
         float fibre=threadLine(vein*6.819+w*.63);
         base*=1.+close*(.178*thin+.26*spine+.072*fibre+.087*tips-.058);
         base+=vec3(.077,.058,.007)*spine*close;
         float marbling=noise(vec2(g.x*12.,g.y*22.)+12.*wash);
         float grain=noise(speck*3.56);
         base*=1.+(.147*(marbling-.511)+.103*(grain-.471))*close;
         if(m!=24.)base*=1.-.33*smoothstep(.783,.94,marbling)*close;
         N=normalize(N+close*vec3(.019*grain-.059*spine,.017*thin,.029*thin-.04*fibre));
      }
      scatter=.055+.094*v;
   }else if(bloom){
      transmit=.65;shine=.184;scatter=.213;
      ao=.917+.061*smoothstep(.0,.131,coords.z);
      float edge=smoothstep(.8,1.,w);
      float rib=threadLine(g.x*6.681+sin(g.y*8.27+w)*.35);
      base*=.859+.294*v+.096*edge+close*.093*rib;
      if(m==31.){
         float core=(1.-smoothstep(.241,.788,v))*(1.-smoothstep(.116,.931,w));
         float freckle=noise(vec2(g.x*21.,g.y*16.)+11.76*wash);
         float dotting=smoothstep(.702,.869,freckle);
         base=mix(base,vec3(.604,.038,.212),core*(.46+close*dotting*.512));
         base=mix(base,vec3(1.026,.626,.086),1.-smoothstep(.016,.255,v));
      }
      if(m==30.)base=mix(base,base*vec3(.91,.691,.879),pow(w,3.)*.637);
      if(m==29.)base*=vec3(1.063,.79+.232*v,.689+.309*v);
   }else if(m==27.||m==28.){
      float lo=noise(speck*.271),fine=noise(speck*6.327);
      float stipple=.774+.293*lo+close*.163*(fine-.511);
      base*=stipple;
      if(m==27.){
        float ribs=g.x*23.;
        float masked=1.-smoothstep(.243,.692,fwidth(ribs));
        float crest=pow(.5+.5*cos(ribs*6.2831853),8.);
        base*=.791+.272*smoothstep(.13,.94,v);
        base*=.897+masked*.176*cos(6.2831853*ribs);
        float eyelet=pow(.5+.5*cos(6.2831853*v*12.),6.);
        base+=vec3(.167,.119,.047)*crest*(.6+eyelet)*masked;
      }
      shine=.234;
      transmit=.073;
      scatter=.034;
   }else if(m==34.){
      base*=.637+.311*noise(speck*vec2(.326,1.827))+.19*noise(speck*1.391);
   }else if(m==32.||m==35.||m==36.){
      transmit=.457;ao=.978;
   }
   float litSide=max(.0,dot(sun,N)),back=max(.0,-dot(sun,N));
   float cover=streetShade(gardenPoint,N,d);
   float shade=mix(.537+.463*cover,cover,day);
   float sky=.576+.141*N.y+.063*transmit;
   vec3 c=lit(base*(sky+.518*litSide+.429*back*transmit)*ao)*mix(shade,1.,.189);
   if(bloom)c+=day*(.074+.061*(1.-cover))*base;
   if(day>.06){
      float rim=pow(1.-min(1.,abs(dot(N,I))),3.);
      float gloss=pow(max(.0,dot(reflect(I,N),sun)),76.);
      c+=base*back*transmit*day*vec3(.477,.316,.092)*shade*ao;
      c+=day*vec3(.981,.911,.738)*shine*(.16*rim+shade*gloss*(1.-.71*storm));
      c+=day*scatter*base*rim;
   }
   if(day<.884)c+=lampColour(districtLight(gardenPoint.xz),base,.854)*ao;
   finish(atmos(max(c,vec3(.005)),vPos),1.);
}
`
