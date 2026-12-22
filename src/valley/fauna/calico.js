import { roan } from './roan.js'
export const vertex = `
attribute float undercoat;varying float dimCoat;
    attribute vec4 tint,detail;
varying vec4 cue;
    attribute float joint;
    attribute vec2 secondary,third;
    uniform mat4 joints[19];
    uniform vec2 hideInfo;
    varying vec4 paint;
    varying vec3 outside,point;
    void main(){
      dimCoat=undercoat;
      mat4 part=joints[int(joint+.01)];
      mat4 alternate=joints[int(secondary.x+.01)];
      mat4 bind=part*(1.-secondary.y-third.y)+alternate*secondary.y;
      if(third.y>0.)bind+=joints[int(third.x+.01)]*third.y;
      outside=mat3(modelMatrix)*mat3(bind)*normal;
      paint=tint;
      point=position;
      vec3 local=position;
      cue=detail;
      if(tint.w==5.||tint.w==12.||tint.w==13.){
        float lid=smoothstep(.971,.999,cos(clock*(1.39+.176*hideInfo.x)+hideInfo.x*86.));
        local.y+=cue.z*lid;
        local.xz+=vec2(sign(position.x)*.892,.452)*cue.w*lid;
        cue.y+=cue.z*lid;
      }
      if(tint.w==23.||tint.w==24.){
        float phase=clock*9.81+hideInfo.x*75.;
        local.x+=.0093*sin(phase);
        local.y-=.0028+.0039*cos(phase);
      }
      if(tint.w==3.){
        float inhale=1.+.019*sin(clock*2.79+hideInfo.x*51.);
        local.x*=inhale;
      }
      if(tint.w==16.||tint.w==17.){
        float f=tint.w==16.?1.:3.;
        float swing=.0046*f*cue.x*cue.x;
        local.xz+=swing*vec2(cos(clock*2.63+4.*cue.z+hideInfo.x*61.),.51*sin(clock*4.19+cue.z+hideInfo.x*79.));
      }
      vec3 q=(bind*vec4(local,1.)).xyz;
      // The dewlap gathers into a loose fold below the raised
      // shoulder. Distribute the shortening before it turns inside out.
      if(tint.w==11.&&local.z>.55){
        float bow=smoothstep(.18,.852,1.-dot(joints[0][1].xyz,joints[1][1].xyz));
        float gather=smoothstep(.553,.918,local.z)*(1.-smoothstep(.99,1.208,local.z));
        gather*=(1.-smoothstep(.059,.319,abs(local.x)))*(1.-smoothstep(1.031,1.278,local.y));
        q+=joints[0][2].xyz*(.238*bow*gather*(smoothstep(.684,.998,local.y)-.358));
      }
      vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*q;
      float a=rel.x/R,halfSin=sin(a*.5),r=R-rel.y-eye.y;
      vPos=vec3(r*sin(a),rel.y+2.*r*halfSin*halfSin,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
    }`
export const fragment = `
varying float dimCoat;
uniform vec2 hideInfo;
varying vec4 paint,cue;
varying vec3 outside,point;
${roan}
// A narrow, inked four-figure number. Same id in both eyes and mirrors.
float earTag(vec2 uv,float number){
 vec2 grid=(uv-vec2(.0,-.062))*vec2(84.,43.);
 float k=floor(grid.x)+2.;
 if(k<0.||k>3.)return .0;
 vec2 p=vec2(fract(grid.x)*2.-1.,grid.y*2.);
 int digit=int(mod(floor(number/pow(10.,3.-k)),10.));
 int mask=digit==0?63:(digit==1?6:(digit==2?91:(digit==3?79:(digit==4?102:(digit==5?109:(digit==6?125:(digit==7?7:(digit==8?127:111))))))));
 float r=9.;
 if((mask&1)>0)r=min(r,max(abs(p.x)-.521,abs(p.y-.79)*1.66));
 if((mask&64)>0)r=min(r,max(abs(p.x)-.521,abs(p.y)*1.66));
 if((mask&8)>0)r=min(r,max(abs(p.x)-.521,abs(p.y+.79)*1.66));
 if((mask&2)>0)r=min(r,max(abs(p.x-.557),abs(p.y-.393)*1.66-.557));
 if((mask&4)>0)r=min(r,max(abs(p.x-.557),abs(p.y+.393)*1.66-.557));
 if((mask&16)>0)r=min(r,max(abs(p.x+.557),abs(p.y+.393)*1.66-.557));
 if((mask&32)>0)r=min(r,max(abs(p.x+.557),abs(p.y-.393)*1.66-.557));
 return 1.-smoothstep(.115,.211,r);
}
vec3 coatTint(float large,float lock,float id,float no,vec3 p){
  vec3 shadow=vec3(.112,.095,.082);
  if(id==1.||id==3.)shadow=vec3(.473,.223,.115);
  if(id==5.)shadow=vec3(.342,.156,.093);
  shadow*=.923+.136*no;
  float border=.502+.054*(p.y-.71)+.098*(no-.54);
  float soft=.013+min(.126,.42*fwidth(large));
  float piebald=smoothstep(border-soft,border+soft,large+.041*lock);
  if(id==3.||id==4.||id==5.)piebald*=.12;
  float cap=abs(p.x+.026*(large-.484))+.036*(large-.44)+.054*(1.391-p.y);
  float mark=1.-smoothstep(.006,.022,cap+.0054*lock-.086*(large-.413));
  float neck=smoothstep(1.039,1.153,p.z+.511*(p.y-1.396)+.119*(large-.5)+.017*lock);
  if(id==1.||id==3.||id==5.)mark=1.-smoothstep(1.523,1.68,p.y+large*.072);
  piebald=mix(piebald,max(.117*piebald,mark),neck);
  float sock=1.-smoothstep(.283,.367,p.y+.245*(large-.5));
  piebald=mix(piebald,1.,sock*.962);
  vec3 col=mix(shadow,vec3(.923,.893,.815),piebald);
  vec2 tear=(p.zy-vec2(1.331,1.445))*vec2(.991,1.316);
  float circle=length(tear)+.006*lock;
  col*=.641+.359*smoothstep(.021,.081,circle);
  float muzzle=smoothstep(1.39,1.51,p.z)*(1.-smoothstep(1.15,1.26,p.y));
  col*=1.-.24*muzzle;
  return col;
}
void main(){
 vec3 n=normalize(outside),view=normalize(-vPos);
 if(dot(n,view)<0.)n=-n;
 float d=length(vPos);
 float near=1.-smoothstep(2.1,7.,d);
 float m=floor(paint.w+.5);
 float id=hideInfo.y,seed=hideInfo.x;
 float spec=.046,hardness=39.,fuzz=.013;
 vec3 c=paint.rgb;
 float X=abs(point.x),Z=point.z,Y=point.y;
 vec2 uv=point.zy+point.x*vec2(.57,.682);
 vec2 fine=uv*vec2(116.,675.);
 float hair=(noise(fine)-.5)*near;
 float feather=noise(uv*vec2(66.7,232.6)+seed)-.48;
 float silk=hair+.644*feather;
 vec3 glint=vec3(.0);
 if(m==11.||m==1.||m==6.||m==15.||m==2.||m==12.||m==16.){
    float face=smoothstep(1.,1.232,Z+.507*(Y-1.396));
    vec3 tr=point.xyz;
    float limbs=max(face,(1.-smoothstep(.54,.937,Y)));
    float spin=roan(tr*16.5+seed)*.416;
    vec3 comb=tr*mix(vec3(573.,715.,146.),vec3(701.,169.,415.),limbs);
    float micro=1.-smoothstep(.662,1.79,d*1.061);
    float grain=roan(tr*mix(vec3(166.,233.,57.),vec3(234.,68.,156.),limbs)+spin)-.5;
    silk=(roan(comb+spin)-.5)*micro+.745*grain*near;
    float large=patches(point*vec3(2.834,2.584,2.391)+seed*29.233);
    c=coatTint(large,silk,id,seed,point);
    if(m==16.){
      c*=cue.w;
      c=mix(c,vec3(.193,.164,.136),.173);
      c*=.613+.451*smoothstep(.0,.749,cue.x);
    }else if(m==6.){
      float inner=smoothstep(.01,.34,cue.x)*(1.-smoothstep(.83,.99,cue.x))*(1.-smoothstep(.418,.981,abs(cue.y)+.22*silk))*smoothstep(.21,.742,cue.z);
      c=mix(c*.67,vec3(.633,.389,.309)*(.514+.269*large+.341*cue.x),inner);
      c*=.357+.693*smoothstep(-.014,.738,cue.x);
    }else if(m==15.){
       c*=.35;
       c+=paint.rgb*(.412+.191*large);
    }else if(m==12.){
       float rim=length(cue.xy*vec2(1.,1.672))+.002*hair;
       c=mix(paint.rgb,c,smoothstep(.022,.044,rim));
       spec=.116;
    }else if(m==11.){
       float foreleg=1.-smoothstep(.552,.909,Y);
       float udder=(1.-smoothstep(.13,.173,X))*(1.-smoothstep(.542,.641,Y))*(1.-smoothstep(-.395,-.289,Z));
       c=mix(c,vec3(.777,.532,.403)*(.832+.24*large),udder);
       c*=.653+.361*smoothstep(.09,.609,Y);
       c*=1.-.194*foreleg*(1.-smoothstep(.07,.271,X));
    }
    c*=.841+.238*large+(.314-.107*smoothstep(0.,.94,c.r))*silk;
    fuzz=.123;
    spec=.081;
 }else if(m==8.||m==17.){
    if(m==17.)c*=cue.w*(.571+.516*cue.x);
    else{
       vec3 bristle=coatTint(patches(point*vec3(2.834,2.584,2.391)+seed*29.233),silk,id,seed,point);
       c=mix(c*.818,bristle,smoothstep(.456,.699,Y+.052*silk));
    }
    fuzz=.081;
 }else if(m==9.){
    float ring=Y+.212*X+.119*Z;
    float streak=roan(point*vec3(298.,123.,159.)+seed*103.);
    float grain=roan(point*vec3(89.,333.,71.));
    c*=.839+.41*(streak-.5)+.17*grain+.055*cos(ring*601.);
    c*=vec3(1.14,1.02,.93)*(.631+.562*smoothstep(.004,.089,Y));
    c+=vec3(.124,.105,.094)*smoothstep(.072,.112,Y+.012*streak);
    fuzz=.009;
    spec=.093;
 }else if(m==5.){
    vec2 p=cue.xy+.00054*vec2(cos(clock*2.283+seed*7.),.471*sin(clock*1.271));
    vec2 r=p/vec2(.0167,.0147);
    float radius=length(r);
    float angle=atan(p.y,p.x+.000001);
    float pupil=length(p/vec2(.0124,.00401));
    float fibre=sin(angle*61.79+.579*sin(36.*angle)+radius*6.342);
    vec3 iris=vec3(.334,.167,.061)*(.749+.206*fibre+.173*noise(p*719.));
    c=mix(vec3(.016,.017,.019),iris,smoothstep(.928,1.046,pupil));
    c=mix(c,vec3(.029,.027,.023),smoothstep(.646,1.,radius));
    c*=1.-.469*smoothstep(-.002,.011,p.y);
    vec3 refl=reflect(-view,n);
    float sky=smoothstep(-.13,.161,refl.y);
    glint+=.116*air(refl)*(.45+.676*sky);
    glint+=.69*pow(max(0.,dot(normalize(vec3(.394,.473,.789)),refl)),64.);
    spec=.827;hardness=216.;
 }else if(m==3.||m==23.||m==24.){

    float pores=roan(point*388.)*.573+roan(point*756.)*.312+roan(point*1516.)*.115;
    float pigment=patches(point*67.+seed*37.);
    float base=patches(point*8.18+seed*27.);
    float dark=smoothstep(.448,.554,pigment*.236+base*.764+seed*.17-.154+X*1.418);
    c*=.713+.48*pores+.149*(pigment-.49);
    c=mix(c,vec3(.143,.089,.082),dark*.802);
    float hole=(1.-smoothstep(.743,1.213,cue.x))*step(.0,cue.y);
    if(m==3.){
      c=mix(c,vec3(.044,.021,.016),hole);
      c*=.657+.343*smoothstep(1.065,1.143,Y);
      spec=.254*(1.-hole)*(.62+.74*pores);
      hardness=73.;
    }
 }else if(m==14.){
    float letters=earTag(cue.xy,floor(seed*8666.)+1269.);
    c*=.866+.242*noise(cue.xy*13.);
    c*=1.-.962*letters*step(.5,cue.z)*(1.-smoothstep(1.72,5.37,d));
 }
 float key=max(0.,dot(sun,n));
 float sky=.603+.191*n.y+.476*key;
 float edge=pow(max(.0,1.-dot(n,view)),3.);
 float shine=spec*pow(max(0.,dot(n,normalize(view+sun))),hardness);
 vec3 result=c*sky+vec3(1.,.908,.82)*(shine+(fuzz+.013)*edge)+glint;
 float scatter=m==3.||m==23.?.46:.562;
 result*=mix(vec3(scatter*.944,scatter*.913,scatter*.891),vec3(1.018),sqrt(dimCoat));
 finish(atmos(lit(result)*direct(vPos)+passingLights(vPos)*.23,vPos),1.);
}`
