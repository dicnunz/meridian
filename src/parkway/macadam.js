// Lane boundaries are pigment, not strips above the road. Work in the
// same metres as the tyre contacts, and integrate a marking over the
// pixel footprint to keep a broken line stable at the vanishing point.
export const livery = `
vec3 badge(float n) {
  return n<.5?vec3(.99,.651,.119):n<1.5?vec3(.117,.612,.51):
         n<2.5?vec3(.108,.51,.8):vec3(.878,.296,.097);
}
vec3 turnNormal(vec3 n,float a){
  float c=cos(a),s=sin(a);
  return vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);
}
`
const shared = `
centroid varying vec4 layer;
centroid varying vec4 apron;
centroid varying vec4 faceCode;
centroid varying vec3 pavementNormal;
`
export const trackVertex =
  shared +
  livery +
  `
attribute vec4 bedA,bedB,axes,widths,rolls;
void main(){
   float f=position.z;
   vec4 pivot=mix(bedA,bedB,f);
   vec2 way=mix(axes.xy,axes.zw,f),shoulder=vec2(-way.y,way.x);
   vec2 envelope=mix(widths.xz,widths.yw,f);
   bool slip=rolls.w>.5;
   float crossfall=mix(rolls.x,rolls.y,f);
   float toe=slip?envelope.y:1.;
   if(slip)envelope.y=3.;
   float width=normal.z<0.?envelope.x:envelope.y;
   float t=normal.z*width+position.x;
   float up=position.y*toe;
   vec3 point=vec3(pivot.x+shoulder.x*t,pivot.y+up+t*crossfall,pivot.z+shoulder.y*t);
   point.x-=C*floor((point.x-eye.x)/C+.5);
   project(point);
   float grade=(bedB.y-bedA.y)/max(.01,length(bedB.xz-bedA.xz));
   vec2 side=(normal.x-crossfall*normal.y)*shoulder-normal.y*grade*way;
   vec3 n=vec3(side.x,normal.y,side.y);
   pavementNormal=turnNormal(n,(point.x-eye.x)/R);
   layer=vec4(t,pivot.w,up,uv.x);
   apron=vec4(envelope,toe,rolls.w);
   faceCode=vec4(uv.y,rolls.z,grade,crossfall);
   if(slip&&uv.x>1.5&&uv.x<2.5)gl_Position=vec4(2.,2.,2.,1.);
}
`
export const seal = `
float stroke(float x,float width,float footprint) {
   float h=max(.001,.5*footprint),r=.5*width;
   return clamp((min(x+h,r)-max(x-h,-r))/(h*2.),0.,1.);
}
float tick(float x,float width,float stepSize,float footprint) {
   float q=mod(x+stepSize*.5,stepSize)-stepSize*.5;
   float line=stroke(q,width,footprint);
   return mix(line,width/stepSize,smoothstep(.37,.91,footprint/stepSize));
}
float glossRoad(vec3 v,vec3 n,float rain,float grit){
   vec3 r=reflect(v,n);
   float glint=pow(max(.0,dot(sun,r)),.74*(13.+rain*42.));
   float grazing=1.-max(.0,-dot(v,n));
   return (glint*(.046+.35*rain)+pow(max(grazing,0.),5.)*(.034+.16*rain))*
      (1.-.68*storm)*(.89+.69*grit);
}
float spill(vec2 v,vec2 heading){
   float front=dot(v,heading);
   float side=abs(dot(v,vec2(-heading.y,heading.x)));
   return smoothstep(.51,4.15,front)*(1.-smoothstep(21.,74.,front))*
          (1.-smoothstep(1.85+.12*front,3.861+.23*front,side));
}
`
// On the broadest level only the abutment colour and the lamp line
// should be discernible from the opposite side of the pressure hull.
export const motorwayHaze =
  shared +
  livery +
  `
void main(){
    vec3 n=normalize(pavementNormal);
    float l=max(.0,dot(sun,n));
    bool top=layer.w<.5;
    float d=length(vPos);
    vec3 c=top?vec3(.321,.32,.336):layer.w>4.5?vec3(.302,.313,.349):vec3(.523,.524,.526);
    vec3 enamel=badge(faceCode.y);
    if(!top)c=mix(c,enamel,.143);
    c=lit(c*faceCode.x*(.71+.534*l));
    if(day<.89){
       float spots=.69+.31*cos(layer.y*.1308996939+3.14159)*(1.-smoothstep(5400.,21831.,d));
       vec3 glow=mix(vec3(.99,.773,.496),enamel,.19);
       c+=(top?.229:.09)*glow*(1.-smoothstep(.05,.9,day))*spots;
    }
    finish(atmos(c,vPos),1.);
}
`

// The two work lights on the central spar sit above the overtaking
// lanes. Solitary poles stand on the outside of each slip. The scale
// is adjusted by less than one lamp between consecutive junctions.
const pools = `
vec3 pool(vec2 st,vec2 footprint,bool slip){
   float lamp=mod(st.y,48.)-24.;
   vec2 delta=vec2(slip?st.x-2.32:abs(st.x)-3.65,lamp)*vec2(.087,.069);
   float smoothPool=exp(-dot(delta,delta));
   float distant=exp(-delta.x*delta.x)*.48;
   float strength=mix(smoothPool,distant,smoothstep(14.,42.,footprint.y));
   vec3 amber=mix(vec3(.98,.723,.423),vec3(.971,.875,.686),.33*step(1.,faceCode.y));
   return (.109+.816*strength)*amber;
}
`

const course = `
vec3 carriageway(vec2 st,vec2 aa,float edge,float width,float d,float grit,bool slip,float rain,
                 out float glass,out vec3 studs){
    const vec3 amber=vec3(1.,.656,.121);
    const vec3 white=vec3(.998,.984,.91);
    float s=st.y,v=abs(st.x);
    // Lay different aggregate under each pair of wheels. The inside
    // lanes polish more quickly than the hard shoulder.
    float polished=slip?0.:.805+3.73*floor((v-.805)/3.73)+1.865;
    if(!slip&&v>12.)polished=15.91;
    float tyre=abs(abs(v-polished)-.795);
    float rubber=1.-smoothstep(.05,.436+min(.75,aa.x)*.73,tyre);
    float slow=smoothstep(12.,12.36,v);
    float traffic=slip?1.:(1.-slow*(1.-smoothstep(1.3,5.,width-13.)));
    rubber*=traffic;
    float low=noise(vec2(st.x*.74,s*.065));
    float stain=noise(vec2(st.x*2.637,s*.142));
    vec3 c=vec3(.28,.279,.293)*(1.+grit*1.259);
    c*=.88+.163*low+.084*stain;
    c*=1.-rubber*(.161+.079*low)+.023*slow;
    float longEdge=stroke(edge-1.,.161,aa.x);
    float broad=slip?0.:stroke(v-.846,.185,aa.x);
    float skip=slip?0.:stroke(abs(v-6.4)-1.865,.144,aa.x)*tick(s+1.,4.15,12.,aa.y);
    float aux=slip?0.:smoothstep(.131,2.221,width-13.);
    float nearLine=slip?0.:stroke(v-12.002,.192,aa.x);
    skip=max(skip,nearLine*mix(1.,tick(s,1.74,3.,aa.y),aux));
    longEdge*=slip?1.:smoothstep(.19,1.82,width-13.);
    float markings=max(skip,min(1.,longEdge));
    if(!slip&&aux>0.){
       float edgeFill=smoothstep(12.12,12.32,v)*(1.-smoothstep(2.19,3.94,width-13.));
       float tiger=tick(s-v*sign(st.x),.414,2.4,aa.x+aa.y);
       markings=max(markings,edgeFill*tiger*smoothstep(.88,1.11,edge));
    }
    // Black bedding at the feet of each barrier, a scored rumble
    // strip, cast drainage slots and the expansion joint. No decals
    // are floated just above a curved surface.
    float feet=slip?edge:min(edge,v);
    float wear=clamp(.947+.38*grit-.112*low,.64,.997);
    if(d<190.){
       float repeatCut=tick(s,.097,.32,aa.y)*stroke(edge-.716,.299,aa.x);
       float drain=stroke(edge-.611,.192,aa.x)*tick(s+3.,1.247,24.,aa.y);
       float bars=tick(s,.021,.08,aa.y);
       float joint=tick(s,.126,48.,aa.y);
       float bolt=tick(s-.027,.017,48.,aa.y)+tick(s+.027,.013,48.,aa.y);
       float nib=abs(v-polished);
       float crack=stroke(nib-1.811+.066*(stain-.5),.013,aa.x);
       c*=1.-.094*repeatCut-.642*drain*(1.-.856*bars);
       c*=1.-.32*crack-.51*joint+.31*bolt;
       wear*=1.-.71*joint-.28*crack-.352*smoothstep(.116,.318,-grit);
       studs+=vec3(.67,.68,.708)*joint*pow(max(.0,grit+.53),4.);
    }
    c=mix(c,white,markings*wear);
    c=mix(c,amber,broad*wear);
    float inset=1.-smoothstep(.458,.852,feet);
    c*=1.-.26*inset-.087*(1.-smoothstep(.54,2.281,feet));
    float line=max(broad,markings);
    glass=line*wear;
    float cat=tick(s+4.671,.174,12.,aa.y);
    float outside=stroke(edge-.808,.155,aa.x);
    float inside=slip?0.:stroke(v-1.075,.129,aa.x);
    cat*=max(outside,inside);
    c*=1.-.56*cat;
    studs+=mix(vec3(1.44,.269,.134),vec3(1.521,.987,.215),step(outside,inside))*cat*(1.-.879*day);
    c*=1.-rain*(.293-.125*line+.078*rubber);
    return c;
}
`

const guard = `
vec3 screenwork(float part,vec2 st,vec2 aa,float grit,vec3 N,vec3 I,float d,vec3 paint,out vec3 glimmer){
   float h=st.x,run=st.y;
   float wet=smoothstep(.36,.89,storm);
   vec3 c=vec3(.606,.591,.55);
   float mortar=tick(run,.028,4.,aa.y);
   float stain=noise(st*vec2(1.74,.967));
   float fine=noise(st*vec2(2.21,14.));
   c*=1.+.817*grit-.24*mortar+.144*(stain-.5)+.103*(fine-.5);
   c*=.941+.059*smoothstep(.08,.47,h);
   if(part>6.5){
      float slot=tick(run,.051,2.,aa.y);
      float seam=tick(h+.3,.041,.692,aa.x);
      c*=vec3(.879,.916,.967)*(.83+.27*fine)*(1.-.392*slot-.37*seam);
      c*=1.-.3*exp(1.172*h);
   }else if(part>5.5){
      float joint=tick(run,.093,8.,aa.y);
      vec3 r=reflect(I,N);
      float reflected=pow(max(dot(r,sun),0.),33.);
      c=mix(vec3(.17,.218,.264),vec3(.741,.744,.711),.72+.23*N.y+.44*grit);
      c*=1.-.52*joint;
      glimmer+=day*(.046+.087*N.y+.744*reflected);
   }else if(part>4.5){
      c*=vec3(.538,.635,.68)*(.86+.16*stain);
      c=mix(c,vec3(.116,.146,.174),tick(run,.276,16.,aa.y)*.88);
   }else if(part>3.5){
      c*=vec3(.449,.48,.511);
      c+=.04*paint;
   }else if(part>2.5){
      c=mix(c,paint*(.972+.64*grit),.929);
      c*=1.-.24*tick(run,.108,6.,aa.y);
      float lamp=tick(run,.354,12.,aa.y);
      glimmer+=vec3(1.,.564,.227)*.796*lamp*(1.-day);
   }else{
      float foot=exp(-3.*abs(h));
      c*=1.-.267*foot-.084*(1.-smoothstep(.132,.81,stain))*fine;
      // Tie holes in the precast panels and numbered yellow reflectors
      // opposite the driver's eye.
      if(d<83.){
        float x=mod(run+.33,2.)-1.;
        float a=length(vec2(x,abs(h-.53)-.14));
        float f=max(.003,max(aa.x,aa.y));
        c*=1.-.58*stroke(a,.043,f)+.15*stroke(a-.026,.009,f);
      }
      float marker=tick(run+1.,.225,8.,aa.y)*stroke(h-.62,.179,aa.x);
      float glass=tick(run+1.,.193,8.,aa.y)*stroke(h-.618,.13,aa.x);
      vec3 reflector=part<1.5?vec3(.98,.354,.142):vec3(1.,.75,.093);
      c=mix(c,vec3(.093,.101,.127),marker);
      c=mix(c,reflector,glass);
      glimmer+=reflector*glass*(1.-day)*.84;
   }
   c*=1.-.107*wet;
   return c;
}
`

export const wearing =
  shared +
  livery +
  seal +
  course +
  guard +
  pools +
  `
uniform sampler2D asphalt_02,gravel_road;
void main(){
    float d=max(.001,length(vPos));
    float part=floor(layer.w+.5);
    bool tar=part<.5;
    bool slip=apron.w>.5;
    vec3 N=normalize(pavementNormal),I=vPos/d;
    float width=layer.x<0.?apron.x:apron.y;
    float edge=max(.0,width-abs(layer.x));
    vec2 at=tar?layer.xy:layer.zy;
    vec2 aa=max(fwidth(at),vec2(.002));
    vec3 enamel=badge(faceCode.y);
    float rain=smoothstep(.546,.88,storm);
    float grit=.0;
    if(d<317.){
        vec2 uv=at/6.;
        grit=(texture2D(asphalt_02,uv).g-.371)*(1.-smoothstep(109.,316.,d));
        #ifndef ECONOMY
        if(d<71.){
           grit+=(texture2D(gravel_road,at/2.5).g-.365)*.576*(1.-smoothstep(37.,71.,d));
        }
        #endif
    }
    vec3 emission=vec3(0.);
    float glass=.0;
    vec3 c=tar?carriageway(at,aa,edge,width,d,grit,slip,rain,glass,emission):
              screenwork(part,at,aa,grit,N,I,d,enamel,emission);
    float sunlit=max(.0,dot(N,sun));
    float sky=clamp(.5+.5*N.y,0.,1.);
    float skim=smoothstep(.026,.156,sunlit);
    float shadow=d<365.?direct(vPos+N*(.008+.082*(1.-skim))):1.;
    shadow=mix(.871,shadow,skim);
    float visibility=.559+.158*sky+.548*sunlit;
    if(tar&&d<76.&&autoCount>0)visibility*=roadContact(vPos);
    if(tar&&d<184.){
        float glint=glossRoad(I,N,rain,grit);
        emission+=glint*shadow*day*vec3(1.,.993,.946);
        if(rain>.001){
            vec3 r=reflect(I,N);
            float grazing=clamp(1.+dot(I,N),.0,1.);
            float footprint=(.754+grit+noise(at*.33)*.337);
            emission+=air(r)*footprint*(.021+.172*grazing*grazing*grazing)*rain;
        }
    }
    vec3 daylight=lit(c*(visibility*shadow*faceCode.x));
    float night=1.-smoothstep(.0,.9,day);
    if(night>.001&&part<3.5){
        vec3 light=pool(layer.xy,aa,slip);
        if(d<110.){
           light+=passingLights(vPos);
           if(car.z>.5){
              float beam=spill(vPos.xz,car.xy);
              light+=vec3(.971,.993,.851)*beam*(.991+.221*glass);
           }
        }
        if(tar&&rain>.05){
           float h=abs(layer.x)-3.65;
           float lake=exp(-.254*h*h)*(.181+.87*grit);
           emission+=max(.0,lake)*light*rain*night;
        }
        emission+=(.969+.22*glass)*light*c*night*(tar?1.:.71);
    }
    finish(atmos(daylight+emission,vPos),1.);
}
`
