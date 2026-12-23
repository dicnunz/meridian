// On both quality levels the cut flowers follow the same motion as the stem.
export const herbariumVertex = `
   if(tint.w>=571.&&tint.w<=576.){
     float node=floor(uv.y*.5+.035)*.125;
     if(tint.w==575.)node*=.5;
     if(tint.w==571.)node=node>0.?node+(1.-node)*.608*uv.x:uv.x;
     if(tint.w==572.)node=uv.x;
     float breeze=clock*2.616+.619*world.z-.822*world.x;
     float pulse=.743*sin(breeze)+.492*sin(1.831*clock+world.x*.774+world.z*.544);
     float wave=node*node*(.023+.057*storm);
     world+=wave*vec3(.349+.568*pulse,-.157*pulse*pulse,.592*pulse);
   }
`

export const herbariumShade = `
 if(m>=571.&&m<=576.){
  float distanceTo=length(vPos);
  vec3 beam=vPos/max(distanceTo,.0001);
  vec3 crossed=cross(dFdx(vPos),dFdy(vPos));
  vec3 normal=crossed*inversesqrt(max(1.e-26,dot(crossed,crossed)));
  float closeTo=1.-smoothstep(2.762,9.561,distanceTo);
  float facing=abs(dot(normal,beam));
  float diffuse=abs(dot(normal,sun));
  float glint=max(.0,dot(reflect(beam,normal),sun));
  float cover=min(fromGuideway(vPos),direct(vPos));
  float open=day*(1.-storm)*cover;
  vec2 uv=st;
  uv.y=clamp(mod(uv.y+.04,2.)-.04,.0,1.);
  vec2 px=fwidth(uv);
  float fleck=noise(uv*vec2(39.34,29.351));
  float lightThrough=pow(max(.0,dot(sun,beam)),4.);
  float rim=pow(1.-clamp(facing,.0,1.),3.);
  float amber=.0;
  float sheen=.0;
  float edge=abs(uv.y*2.-1.);
  float t=uv.x;
  if(m==571.){
    float cut=1.-.076*edge*edge-.167*pow(edge,6.);
    float tooth=.031*sin(t*48.+fleck*3.6);
    if(t>cut-.013*fleck||edge>.963+tooth)discard;
    float seam=1.-smoothstep(.0,.072+px.y,edge);
    float stripes=abs(fract(t*11.-edge*(1.28-.41*edge))-.5);
    float thread=(1.-smoothstep(.0,.099+px.x,stripes))*(1.-smoothstep(.392,1.,edge));
    float thin=max(smoothstep(.713,.967,edge),smoothstep(cut-.063,cut,t));
    float rough=sin(uv.y*71.+2.8*t+1.14*fleck);
    float serration=sin(uv.y*113.+t*43.+fleck*7.361);
    c*=.593+.433*t+.128*fleck-.18*edge+(.036*rough+.036*serration)*closeTo;
    c+=vec3(.12,.123,.046)*(.673*seam+.372*thread+.412*thin)*closeTo;
    c*=.76+.331*diffuse;
    c*=mix(vec3(1.),vec3(.88,1.,.79),thin);
    amber=.314*lightThrough+.197*thin+.072*t;
    sheen=.294*pow(glint,33.)+.081*rim;
  }else if(m==572.){
    c*=.521+.274*t+.31*sqrt(max(.0,1.-edge*edge));
  }else if(m<=575.){
    bool narrow=m==574.;
    bool spike=m==575.;
    // A petal folds back on itself at the tip. The darker throat
    // leads into fine radiating stripes and a translucent scalloped rim.
    float vein=sin((uv.y*14.64+t*t*.567)*3.14159+fleck*.469);
    float ruffle=.009*vein+.015*(fleck-.5);
    float limit=1.-edge*edge*(spike?.038:narrow?.229:.232)-(spike?.025:.121)*pow(edge,6.)+ruffle;
    float root=spike?.0:.008;
    if(t>limit||t<edge*edge*root)discard;
    float lip=smoothstep(limit-.089,limit,t);
    float throat=1.-smoothstep(.044,.611,t);
    float midrib=1.-smoothstep(.0,.084,edge);
    float satin=smoothstep(.0,1.,.53+.5*vein);
    c*=vec3(.869,.882,.865)+vec3(.197,.272,.367)*t;
    c*=mix(vec3(1.),vec3(.597,.24,.151),throat);
    c*=.887+.062*fleck+.053*satin*closeTo+.116*diffuse;
    c+=vec3(.201,.147,.077)*closeTo*(.513*midrib+.846*lip+.342*edge);
    if(spike){
       float spots=noise(vec2(floor(st.y*.5)+uv.y*6.873,t*23.087));
       float stipple=smoothstep(.633,.773,spots)*smoothstep(.25,.58,t)*(1.-smoothstep(.038,.186,length(px)));
       c*=vec3(.958,.864,.921)*(1.-.347*stipple*closeTo);
       c=mix(c,vec3(.274,.361,.126),1.-smoothstep(.086,.366,t+.054*vein));
       c=mix(c,c*vec3(.81,.946,.56),smoothstep(27.,32.,st.y)*.724);
    }
    amber=.368*lightThrough+.26*(1.-throat);
    sheen=.146*pow(glint,15.)+.074*rim;
  }else{
    vec2 cell=fract(uv*6.71)-.5;
    float point=1.-smoothstep(.1,.41,length(cell));
    c*=.737+.436*fleck+.144*diffuse;
    c+=vec3(.662,.36,.048)*point*smoothstep(.177,.68,fleck)*closeTo;
  }
  vec3 paper=lit(c)*mix(.296,.952,cover);
  paper+=open*(c*vec3(1.17,1.01,.693)*amber+vec3(1.,.936,.779)*sheen);
  finish(atmos(paper,vPos),1.);
  return;
 }
`
