import { foam } from '../../foam.js'

// Short-range shader for the saucer, food and cup. The opaque pieces
// have no architectural light map. In particular they keep working on
// the opposite side of the cylinder, far outside the hall's light field.
const common = `
uniform vec4 steep;
uniform vec2 cupTurn;
varying vec4 pigment;
varying vec3 soft,bodyPoint;
varying vec2 china;
`

export const placeSetting =
  common +
  `
attribute vec4 tint;
attribute vec3 roundNormal;
void main(){
  vec3 p=position;
  float m=tint.a;
  vec3 n=roundNormal;
  if(m==151.){
    p.y=steep.y+steep.x*dot(cupTurn,p.xz);
    n=vec3(-steep.x*cupTurn.x,1.,-steep.x*cupTurn.y);
  }
  vec3 delta=(modelMatrix[3].xyz-eye)+mat3(modelMatrix)*p;
  float angle=delta.x/R,s=sin(.5*angle),radius=R-(eye.y+delta.y);
  vPos=vec3(radius*sin(angle),delta.y+2.*radius*s*s,delta.z);
  pigment=vec4(tint.rgb/255.,m);
  soft=mat3(modelMatrix)*n;
  bodyPoint=p;
  china=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=gl_Position.w+1.;
  placeDepth();
}
`

export const tableware =
  common +
  foam +
  `
uniform vec3 cupDye;
uniform vec2 trivet;
vec3 unitSafe(vec3 p){return p*inversesqrt(max(1.e-23,dot(p,p)));}
vec3 beverage(vec2 uv,float kind,inout float rough){
  float r=length(uv);
  float taper=1.-smoothstep(.017,.05,fwidth(r));
  float bean=noise(uv*8.33);
  float bubbles=noise(uv*77.16);
  float micro=noise(uv*227.46);
  float tide=sin(14.*r+noise(uv*2.19)*9.88);
  float edge=exp(-15.*abs(r-.963));
  vec3 colour;
  if(kind==13.){
    colour=latte(-uv);
    rough=.412;
  }else if(kind==20.){
    colour=mix(vec3(.338,.118,.041),vec3(.998,.821,.627),.617+.213*tide+.17*bean);
    vec2 flakes=floor(uv*23.);
    float chance=hash(flakes);
    vec2 off=fract(uv*23.)-.5;
    float dust=step(.874,chance)*(1.-smoothstep(.089,.276,length(off)));
    colour=mix(colour,vec3(.403,.179,.091),dust*taper);
    rough=.421;
  }else{
    float weight=kind==14.?.433:kind==19.?.194:kind==17.?.156:.084;
    float border=smoothstep(1.-weight-.04,1.-weight+.047,r+.272*(bean-.443)+.062*(bubbles-.37));
    vec3 dark=kind==15.?vec3(.94,.457,.088):kind==16.?vec3(.351,.022,.097):
              kind==17.?vec3(.637,.211,.024):kind==18.?vec3(.314,.138,.07):vec3(.146,.056,.033);
    vec3 cream=kind==15.?vec3(1.,.889,.604):kind==16.?vec3(.734,.198,.326):vec3(.852,.483,.214);
    colour=mix(dark,cream*(.812+.41*bubbles+.11*tide),border);
    colour+=.117*border*smoothstep(.517,.741,micro);
    rough=.125+.318*border;
  }
  return colour*(.969+.072*micro)+.146*edge;
}
void main(){
  float m=floor(pigment.a+.5);
  vec3 view=unitSafe(-vPos);
  vec3 axis=cross(dFdx(vPos),dFdy(vPos));
  vec3 n=unitSafe(dot(soft,soft)>.0001?soft:axis);
  if(dot(n,view)<.0)n=-n;
  vec3 c=pigment.rgb;
  vec2 uv=china;
  float radius=length(bodyPoint.xz);
  float rough=.26;
  float shade=1.;
  float reflection=.049;
  float wax=.0;
  float fiber=.0;
  bool gilt=m==2.||m==3.;
  bool outside=m==150.;
  bool inside=m==16.&&radius<.0406&&bodyPoint.y>.014&&steep.z>=13.;
  vec2 grain=vec2(bodyPoint.x+.408*bodyPoint.y,bodyPoint.z+.768*bodyPoint.y);
  float malt=noise(grain*867.);
  float crust=noise(grain*346.);
  float glint=1.-smoothstep(.00032,.00198,max(fwidth(grain.x),fwidth(grain.y)));
  float chips=(malt-.5)*glint;
  if(m==151.){
    vec2 q=uv;
    float radius=length(q);
    float ripples=sin(22.2*radius+clock*5.1+3.*noise(q*3.-clock*.476));
    n=unitSafe(n+vec3(q.x,.0,q.y)*(.016*ripples+.139*smoothstep(.91,1.,radius)));
    c=beverage(mat2(cupTurn.y,cupTurn.x,-cupTurn.x,cupTurn.y)*q,steep.z,rough);
    shade=.846+.151*(1.-smoothstep(.792,1.,radius));
    reflection=.019;
  }else if(m==152.||m==109.){
    // Pores beneath the crust. Grain is fixed to the slice, not the plate.
    float flour=noise(111.61*grain);
    float pore=glint*smoothstep(.621,.859,crust);
    float heat=.91+.196*flour+.196*chips;
    c*=heat*(1.-pore*(m==152.?.59:.31));
    c.g*=.898+.199*noise(grain*87.61);
    c+=vec3(.238,.191,.126)*glint*smoothstep(.674,.951,malt);
    rough=m==152.?.798:.491;
    fiber=m==152.?.162:.301;
    n=unitSafe(n+vec3(.29,.311,-.191)*(chips-.41*pore));
    shade=.674+.326*smoothstep(.0,.013,bodyPoint.y);
  }else if(m==108.||m==153.||m==154.){
    float bloom=noise(133.*grain);
    c*=.901+.198*bloom+.078*chips;
    rough=m==108.?.331:m==153.?.219:.571;
    n=unitSafe(n+vec3(.236,-.102,.211)*(chips+.36*(bloom-.5)));
    wax=m==154.?.253:.447;
    fiber=.147+.203*bloom;
  }else if(gilt){
    rough=.204+.103*malt;
    reflection=.444;
  }else{
    if(outside){
      c=cupDye;
      // Hand-painted scallop, ribs in the slip and a run in the glaze.
      float a=atan(bodyPoint.z,bodyPoint.x);
      float y=bodyPoint.y;
      float drop=noise(vec2(sin(a),cos(a))*15.23);
      float seam=smoothstep(.020,.023,y)*smoothstep(.0,.003,.08-y);
      float facet=.5+.5*cos(32.*a);
      float band=.0665+.0036*sin(16.*a)+.0009*(drop-.5);
      float edge=1.-smoothstep(.00037,.001+fwidth(y),abs(y-band));
      float dotlet=1.-smoothstep(.00077,.00139+fwidth(y),length(vec2(.0027*sin(16.*a),y-.059)));
      float stripe=.00047*sin(15.*a);
      float pin=1.-smoothstep(.00036,.00089+fwidth(y),abs(y-.028+stripe));
      float ink=max(max(dotlet,pin),edge);
      float flow=1.-smoothstep(.006,.014,y-.012*drop);
      if(radius<.0461){
         c=mix(c,vec3(.979,.881,.713),.624*seam*ink);
         c*=.943+.076*facet+.086*flow;
         n=unitSafe(n+vec3(sin(a),.0,-cos(a))*.071*sin(32.*a)*seam);
      }
    }
    if(m==110.){
      // The contact fades continuously as the right hand lifts.
      float penumbra=smoothstep(.022,.068,radius);
      float edge=smoothstep(.021,.034,radius);
      shade=1.-trivet.x*(1.-.566*penumbra-.434*edge)*.738;
    }
    if(inside)shade=.456+.544*smoothstep(.071,.091,bodyPoint.y);
    c*=1.+.061*chips;
    n=unitSafe(n+vec3(.036,.01,-.014)*chips);
    rough=.218+.032*crust;
  }
  // Broad fill from the sky and a warmer reflected ground. The glazed
  // side sees a pair of window lights, softened by the firing texture.
  vec3 V=reflect(-view,n);
  float facing=max(.0,dot(n,view));
  float fresnel=pow(1.-facing,4.);
  float open=clamp(2.04*direct(vPos)-1.037,.0,1.);
  float diffuse=max(.0,dot(n,sun));
  float spec=max(.0,dot(V,sun));
  vec3 sunPower=vec3(1.21,1.054,.796)*day*(1.-storm*.94)*open;
  vec3 shadeSky=lit(vec3(1.));
  float up=.65+.35*n.y;
  vec3 ambient=shadeSky*(.341+.551*up+.317*fiber);
  ambient+=vec3(.921,.724,.493)*(.11+.283*trivet.y+.079*(1.-day));
  float side=.139+max(.0,dot(n,normalize(vec3(-.61,.666,.21))));
  ambient+=vec3(.852,.691,.516)*(.21+.23*trivet.y)*side;
  vec3 power=c*c*(ambient+1.671*sunPower*diffuse);
  power+=c*c*vec3(1.,.856,.465)*(.176*up+wax*(.947-fresnel)+.521*fiber);
  float window=pow(max(.0,dot(V,normalize(vec3(-.691,.677,.421)))),mix(131.,11.,rough));
  float rim=pow(max(.0,dot(V,normalize(vec3(.43,.552,-.41)))),mix(116.,9.,rough));
  float skyFilm=.131+.869*smoothstep(.014,.24,V.y);
  float panes=.844+.156*sin(21.41*atan(V.x,V.z));
  vec3 image=(mix(ambient,vec3(1.226,1.343,1.534)*(.18+.74*day),skyFilm*.616)*panes
           + vec3(1.,.953,.822)*(window*10.75+rim*6.673))*(1.-.914*rough);
  vec3 shiny=mix(gilt?c*c*.773:vec3(reflection),vec3(1.),.644*fresnel);
  power+=shiny*(image+sunPower*pow(spec,6./(rough*rough))*12.);
  finish(sqrt(max(vec3(.0),power*shade)),1.);
}
`
