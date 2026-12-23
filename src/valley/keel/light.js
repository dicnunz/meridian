// Local +z is forward and +x runs to port. Both sails share a halyard
// reference but have different sheet tension, draft and vertical twist.
export const windCloth=`
attribute vec4 tint;
attribute vec3 roundNormal;
varying vec4 paint;
varying vec3 normalAt,station;
varying vec2 tack;
vec2 veer(vec2 p,float a){
  float c=cos(a),s=sin(a);
  return vec2(c*p.x+s*p.y,c*p.y-s*p.x);
}
void main(){
  vec3 p=position;
  vec2 fore=normalize(modelMatrix[2].xz);
  vec2 breeze=vec2(-.26963,.96296);
  float broad=dot(breeze,vec2(fore.y,-fore.x));
  float run=dot(breeze,fore);
  float pressure=1.+.029*sin(clock*1.921+2.95*fore.x)+.016*cos(clock*2.461);
  float m=floor(tint.a+.5);
  vec3 curved=roundNormal;
  if(m==80.||m==81.||m==82.||m==83.||m==84.||m==87.){
    float loose=1.-abs(broad);
    float sheet=broad*(.452+.394*run)*pressure;
    float jib=broad*(.243+.149*run)*pressure;
    float u=uv.x,v=uv.y;
    if(m<81.5){
      float wind=sign(broad)*smoothstep(.0,.386,abs(broad));
      float life=sin(3.141593*u)*(.967-.15*(u-.44));
      float camber=life*pow(max(.0,1.-v),.854);
      // Tiny shivers travel from luff to leech, larger during a tack.
      float stream=clock*6.183-4.707*u+sin(4.*v-clock);
      float tremor=.73*sin(stream+15.*v)+.19*sin(stream*2.31-26.*v);
      float jitter=tremor*u*(.003+.037*loose)*(1.+.74*storm);
      p.x=(-wind*pressure*(m==80.?.531:.714)+.011*tremor)*camber+
          jitter*(1.-.769*v);
      if(m==80.){
        float a=sheet*(1.+.253*v+.014*v*sin(stream));
        p.xz=veer(p.xz-vec2(0.,.817),a)+vec2(0.,.817);
      }else{
        float y=position.y-(1.-v)*u*.578-sin(3.141593*u)*.124*(1.-v);
        float pivot=.907+5.148953*(15.618-y)/14.013;
        p.xz=veer(p.xz-vec2(0.,pivot),jib*(1.+.189*v))+vec2(0.,pivot);
      }
    }else if(m==84.){
      float a=smoothstep(1.5,2.139,p.y);
      p.xz=veer(p.xz-vec2(0.,5.99),jib*a)+vec2(0.,5.99);
    }else{
      float a=smoothstep(2.24,3.005,p.y);
      p.xz=veer(p.xz-vec2(0.,.817),a*sheet)+vec2(0.,.817);
    }
  }else if(m==13.){
    // The burgee streams with the wind relative to the moving sailboat.
    float q=uv.x;
    vec2 fly=normalize(vec2(-broad,run-.42));
    float ripple=q*(.045*sin(9.2*q-11.3*clock)+.019*sin(17.*q+uv.y*4.-clock*13.1));
    p.xz=vec2(.024,-6.133)+fly*.947*q+vec2(fly.y,-fly.x)*ripple;
    p.y+=.064*q*sin(clock*6.41-q*5.81);
  }else if(m==88.||m==89.){
    float edge=smoothstep(.172,.544,p.z+4.75);
    float turn=(.143*sin(clock*.617)+.064*cos(clock*1.127)+.019*sin(clock*2.31))*edge;
    p.xy=veer(p.xy-vec2(0.,2.043),turn)+vec2(0.,2.043);
    curved.xy=veer(curved.xy,turn);
    p.x+=(1.-edge)*(.062*broad+.023*sin(clock*1.36+run));
  }else if(m==85.||m==86.){
    float shoulder=smoothstep(1.59,2.683,p.y);
    float settled=shoulder*smoothstep(.184,.412,-p.z-4.056);
    p.x+=settled*(.062*broad+.023*sin(clock*1.36+run));
    p.y+=settled*(.008*sin(clock*2.03)+.004*cos(clock*3.64));
    if(m==86.){
      float turn=.193*sin(clock*.462)+.478*smoothstep(.46,.84,cos(clock*.543))-.102;
      p.xz=veer(p.xz-vec2(0.,-4.633),turn)+vec2(0.,-4.633);
      curved.xz=veer(curved.xz,turn);
    }
  }
  paint=tint;
  normalAt=mat3(modelMatrix)*curved;
  station=position;
  tack=uv;
  project((modelMatrix*vec4(p,1.)).xyz);
}`
export const boatLight=`
varying vec4 paint;
varying vec3 normalAt,station;
varying vec2 tack;
float sparInk(float d,float w,float size){
  return 1.-smoothstep(w-size,w+size,d);
}
float inkLine(vec2 p,vec2 a,vec2 b){
  vec2 d=b-a;
  return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),.0,1.));
}
// Sail numbers cut from navy cloth. Round the 2 at the shoulders, which
// stay visible when the hull is already down to a few pixels.
float numeral(vec2 p,int id){
  if(id==1)return min(inkLine(p,vec2(.035,.354),vec2(.035,-.374)),
                      inkLine(p,vec2(.035,.365),vec2(-.14,.235)));
  if(id==2){
    vec2 a=p-vec2(.0,.169);
    float arc=abs(length(a)-.209);
    float d=max(arc,-a.y-.063*a.x);
    d=min(d,inkLine(p,vec2(.21,.17),vec2(.14,.002)));
    d=min(d,inkLine(p,vec2(.14,.002),vec2(-.213,-.363)));
    return min(d,inkLine(p,vec2(-.214,-.37),vec2(.212,-.37)));
  }
  if(id==3){
    vec2 a=vec2(p.x+.019,abs(p.y)-.194);
    return max(abs(length(a)-.186),-a.x-.118);
  }
  float d=inkLine(p,vec2(.108,.36),vec2(.108,-.387));
  d=min(d,inkLine(p,vec2(.108,.36),vec2(-.231,-.107)));
  return min(d,inkLine(p,vec2(-.231,-.107),vec2(.211,-.107)));
}
vec3 sailcloth(vec3 linen,vec3 N,vec3 V,float mainSail,float mark,float light,float sunlit){
  float u=tack.x,v=tack.y;
  float width=mix(4.539*(1.-.995*v)-.24*sin(3.14159*v),
                  5.192*(1.-.977*v)+.443*sin(3.14159*v),mainSail);
  float h=mix(13.501,11.974,mainSail);
  vec2 q=vec2(u*width,v*h);
  float d=min(min(q.x,width-q.x),min(q.y,h-q.y));
  float px=clamp(length(fwidth(station))* .57,.003,.34);
  // Cut panels run perpendicular to the leech. Double seams and a
  // shadow under the batten pockets are in metres on the stretched face.
  float a=q.y-.384*q.x+.028*sin(q.x*.724);
  float seam=abs(fract(a/1.079+.171)-.5)*1.079;
  float battens=sparInk(abs(fract(a/2.713-.23)-.5)*2.713,.038,px)*mainSail*
                smoothstep(.34,.63,u)*smoothstep(.146,.36,v);
  float tape=sparInk(d,.062,px);
  float join=sparInk(seam,.017,px);
  float edge=sparInk(abs(d-.089),.006,px);
  vec2 corner=vec2(q.x-width,q.y);
  float clothPatch=max(1.-smoothstep(.716-px,.716+px,length(corner)),
              1.-smoothstep(.47-px,.47+px,length(q)));
  float creases=sin(39.*atan(corner.y+.002,-corner.x+.18)+length(corner)*4.1);
  float wrinkle=.08*creases*exp(-length(corner)*.83)+
                .017*sin(17.*q.y-q.x*8.)*exp(-q.x*2.);
  vec3 cool=vec3(.067,.167,.225),rust=vec3(.697,.22,.103);
  vec3 badge=mark<.5?rust:mark<1.5?vec3(.192,.347,.437):mark<2.5?
                      vec3(.91,.726,.416):mark<3.5?vec3(.169,.367,.271):vec3(.596,.189,.14);
  float stripe=q.y+(.072+.14*step(2.,mark))*q.x-.29;
  float skirt=max(sparInk(abs(stripe-.19),.139,px),sparInk(abs(stripe-.463),.033,px));
  if(mainSail<.5)skirt=0.;
  vec3 c=mix(linen,badge,.965*skirt);
  c=mix(c,cool,.819*sparInk(d,.023,px));
  if(mainSail>.5){
    vec2 p=vec2(width*.487-q.x,q.y-7.296+.409*mod(mark,2.));
    if(abs(p.y)<1.912){
      float ink=min(numeral(p+vec2(.356,0.),mark<1.5?2:mark>3.?3:1),
                    numeral(p-vec2(.343,0.),mark<.5?4:mark<1.5?1:mark<2.5?3:mark<3.5?2:4));
      // The twin pennants of the Haven boatyard.
      vec2 b=p-vec2(.0,1.076);
      float pennant=max(abs(b.x+.104-b.y*.382)+.382*b.y-.24,abs(b.y)-.297);
      float flag=max(abs(b.x-.249+b.y*.424)-b.y*.26-.104,abs(b.y+.059)-.241);
      c=mix(c,badge,sparInk(pennant,.0,px));
      c=mix(c,cool,max(sparInk(ink,.055,px),sparInk(flag,.0,px))*.923);
    }
  }
  float noiseA=noise(q*vec2(10.23,4.425));
  c*=1.-.134*join-.122*tape-.113*battens-.154*edge-.082*clothPatch+.043*(noiseA-.42);
  c*=1.+wrinkle*(1.-smoothstep(.027,.19,px))-.054*exp(-q.x*3.6);
  float weave=(.5+.5*sin(18.9*a))*exp(-abs(fract(a/1.079+.171)-.5)*5.);
  float back=max(.0,-sunlit);
  float fres=pow(1.-abs(dot(N,V)),3.);
  float translucency=(.336+.39*back)*(1.-.48*tape-.25*clothPatch-.285*join);
  vec3 sky=mix(vec3(.694,.753,.776),vec3(.754,.812,.847),N.y*.5+.5);
  vec3 through=vec3(1.21,1.046,.853)*translucency;
  vec3 diffuse=sky+light*(through+.429*max(.0,sunlit)*vec3(1.13,1.026,.941));
  return lit(c*diffuse*(1.-.019*weave))+.103*fres*lit(linen);
}
void main(){
  vec3 V=normalize(vPos),n=cross(dFdx(vPos),dFdy(vPos));
  if(dot(normalAt,normalAt)>.133)n=normalAt;
  vec3 N=normalize(n+vec3(0.,1.e-11,0.));
  if(dot(N,V)>0.)N=-N;
  float m=floor(paint.a+.5);
  float mark=floor((paint.a-m)*13.3333+.5);
  float light=direct(vPos)*day*(1.-smoothstep(.119,.789,storm));
  float sunlit=dot(N,sun);
  vec3 c=paint.rgb;
  if(m==80.||m==81.){
    finish(atmos(sailcloth(c,N,V,81.-m,mark,light,sunlit),vPos),1.);
    return;
  }
  vec3 p=station;
  float radius=length(vPos);
  vec3 reflected=reflect(V,N);
  float facing=clamp(-dot(N,V),0.,1.);
  float fresnel=pow(1.-facing,4.);
  float spec=clamp(dot(reflected,sun),.0,1.);
  vec3 sky=mix(vec3(.08,.26,.277),vec3(.66,.794,.866),smoothstep(-.27,.227,reflected.y));
  sky=mix(sky,vec3(.326,.486,.694),smoothstep(.119,.863,reflected.y));
  float metal=float(m==1.||m==82.||m==87.||m==88.&&c.g>.51);
  float varnish=float(m==50.||m==54.||m==55.||m==-50.);
  float rim=mix(.02,.098,varnish)+(.5+.45*fresnel)*metal;
  float water=exp(-abs(p.y)*.78);
  float gloss=pow(spec,165.)*(.136+.877*varnish+1.64*metal);
  if(m==54.||m==2.){
    float wood=noise(p.xz*vec2(62.1,3.125)+.127*p.y);
    c*=.872+.248*wood;
  }
  if(m==55.){
    float lightBand=smoothstep(-.05,.146,reflected.y);
    vec3 window=mix(vec3(.087,.154,.186),vec3(.273,.346,.382),lightBand);
    float mullion=smoothstep(.784,.843,noise(vec2(p.z*.817,p.x*3.163)));
    float lamplight=(1.-day)*smoothstep(.357,.411,sin(p.z*2.763+p.x*4.31));
    c=mix(window,vec3(1.84,.963,.483),lamplight*.817)*(1.-.53*mullion);
    rim=.36;gloss*=1.68;
  }
  if(m==13.){
    c=mix(c,vec3(.941,.851,.674),1.-smoothstep(.088,.166,abs(tack.y-.5)));
    c*=.795+.416*abs(dot(sun,N));
  }
  if(m==86.&&length(tack)<1.15)c*=mix(.14,1.,smoothstep(.287,.41,length(tack)));
  if(m==85.||m==89.)c*=.955+.107*noise(41.1*p.xy);
  if(m==-50.){
    float stain=(1.-smoothstep(.1,.313,p.y))*noise(vec2(p.z*4.976,p.y*3.45));
    c*=1.-.18*stain;
    float dirt=noise(p.zy*vec2(3.438,8.624));
    c*=.931+.12*dirt+.053*sin(4.718*p.z)*sin(8.83*p.y+clock*3.16);
    rim+=.14*water+.074;
  }
  float deck=1.-.24*exp(-1.4*abs(p.y-1.349))*float(p.y<1.528);
  float face=clamp(N.y*.5+.5,.0,1.);
  vec3 ambient=mix(vec3(.31,.429,.456),vec3(.724,.792,.848),face);
  vec3 caustic=water*(.068+.073*sin(p.z*4.+clock*2.73))*vec3(.331,.833,.816);
  vec3 sunlight=vec3(1.15,1.043,.932)*light*(.547*max(.0,sunlit)+gloss);
  vec3 shade=c*((ambient+caustic)*deck+sunlight);
  if(m==86.||m==85.||m==89.)shade+=c*(.181+.117*max(.0,-sunlit));
  if(m==-50.){
    // The tilted topsides reflect a slice of rippled sky at the rail.
    float cut=smoothstep(-.467,.312,reflected.y);
    float phase=p.z*2.191+p.y*6.194+clock*1.001;
    float waterCast=noise(p.zy*vec2(2.671,12.171)+vec2(.0,clock*1.281));
    float arc=.6+.227*sin(phase)+.26*waterCast;
    vec3 lake=mix(vec3(.081,.217,.26),vec3(.274,.47,.512),arc);
    sky=mix(lake,sky,cut);
    float salt=exp(-8.813*abs(p.y-.317));
    shade+=arc*water*vec3(.023,.063,.079)+salt*.412*c*waterCast;
  }
  shade=mix(shade,sky*(.911+.393*metal),clamp(rim+(.57*varnish+.081)*fresnel,.0,.91));
  vec3 col=lit(shade)+vec3(1.,.89,.714)*light*gloss*.563;
  if(m==3.)col+=day<.59?c*(1.-day)*1.329:c*.12;
  if(m==55.)col+=(1.-day)*vec3(.454,.214,.069)*smoothstep(.297,.511,sin(p.z*2.763+p.x*4.31));
  if(m==82.||m==88.&&c.r>c.g*1.88)col+=.094*pow(spec,52.)*light;
  finish(atmos(col,vPos),1.);
}`
