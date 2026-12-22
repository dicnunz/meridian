import { roan } from './roan.js'
import { articular } from '../../deerBones.js'
export const vertex = `
attribute float undercoat;varying float dimCoat;
    attribute vec4 tint,detail;
    attribute float joint;
    attribute vec2 secondary,tertiary;
    uniform mat4 joints[${articular}];
    uniform vec4 variation;
    varying vec4 paint,cue;
    varying vec3 surface,fur;
    void main(){
      dimCoat=undercoat;
      mat4 part=joints[int(joint+.01)];
      mat4 alternate=joints[int(secondary.x+.01)];
      mat4 bind=part*(1.-secondary.y-tertiary.y)+alternate*secondary.y;
      if(tertiary.y>0.)bind+=joints[int(tertiary.x+.01)]*tertiary.y;
      surface=mat3(modelMatrix)*mat3(bind)*normal;
      fur=position;
      paint=tint;
      vec3 q=position;
      cue=detail;
      if(tint.w==8.||tint.w==18.||tint.w==19.){
        float blink=smoothstep(.982,.99943,cos(1.71*clock+variation.x*87.));
        q.y+=(1.159*cue.z+.134*cue.w)*blink;
        q.xz+=vec2(sign(position.x)*.929,.345)*(cue.w-.165*cue.z)*blink;
        cue.y+=cue.z*blink;
      }
      if(tint.w==5.)q.x*=1.+.021*sin(3.17*clock+variation.x*31.);
      q=(bind*vec4(q,1.)).xyz;
      // Correct the loss of volume from linear skinning at large angles.
      // Both rotations share their pivot at the poll or at the withers.
      if(tint.w==15.&&secondary.y>0.&&secondary.y<1.&&(joint==1.||joint==2.)){
        vec3 pivot=joint==1.?vec3(0.,.791,.344):vec3(0.,1.312,.621);
        vec3 limb=position-pivot;
        vec3 delta=mat3(bind)*limb;
        float gain=clamp(length(limb)/max(.001,length(delta))-1.,0.,.652);
        q+=delta*(gain*.713*(1.-tertiary.y));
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
    varying vec4 paint,cue;
    varying vec3 surface,fur;
${roan}

    // Rows of irregular, broad cream spots grow smaller around the flanks.
    float rosette(vec2 p){
      float row=floor(p.y);
      p.x+=.45*row;
      vec2 cell=floor(p),q=fract(p)-.5;
      q+=(vec2(hash(cell+13.9),hash(cell-61.))-.5)*.414;
      float size=hash(cell+2.79);
      return (1.-smoothstep(.126*size+.058,.167*size+.147,length(q)))*smoothstep(.04,.26,size);
    }
    void main(){
      vec3 n=normalize(surface),view=normalize(-vPos);
      if(dot(n,view)<0.)n=-n;
      float d=length(vPos);
      float near=1.-smoothstep(2.13,14.,d);
      float fine=1.-smoothstep(.92,4.91,d);
      float part=floor(paint.w+.5);
      float seed=variation.x;
      vec3 c=paint.rgb;
      float glint=.046;
      float base=patches(fur*7.531+seed*14.91);
      float slope=smoothstep(.213,.426,fur.z)-smoothstep(.389,.679,fur.y);
      slope=.431*slope-.51*smoothstep(1.11,1.291,fur.y);
      vec3 comb=fur;
      comb.yz=mat2(cos(slope),sin(slope),-sin(slope),cos(slope))*comb.yz;
      float hair=near*(roan(comb*vec3(376.,491.,147.))-.5)+fine*.74*(roan(comb*vec3(776.,1181.,316.))-.5);
      float y=fur.y+hair*.015+base*.018-.009;
      float z=fur.z+.023*(base-.517)+hair*.012;
      float x=abs(fur.x);
      vec3 cream=vec3(.927,.864,.735);
      if(part<=3.||part==6.||part==13.||part==15.||part==18.){
        float white=0.;
        float depthColour=1.;
        vec3 summer=vec3(.721,.424,.218),winter=vec3(.49,.351,.259);
        vec3 russet=mix(summer,winter,.071+.794*seed);
        if(variation.y>1.5)russet=mix(summer,vec3(.764,.468,.259),seed);
        if(variation.y<.5)russet=mix(russet,winter,.344);
        c=russet;
        if(part==15.||part==18.){
          float head=smoothstep(1.1,1.29,y+.24*(z-.54)) * smoothstep(.42,.603,z)
            + (1.-smoothstep(1.21,1.29,y))*smoothstep(.632,.821,z);
          head=min(1.,head);
          float brisket=1.-smoothstep(.542,.64,y-.027*cos(7.98*z)+.092*smoothstep(.121,.161,x));
          float inner=1.-smoothstep(.038,.119,x);
          float underside=1.-smoothstep(.634,.716,y);
          float rump=1.-smoothstep(.077,.18,length(vec2((y-.731)*.934,x)));
          float leg=1.-smoothstep(.386,.604,y);
          float bib=smoothstep(.454,.517,z-.553*(y-.812)+.013*hair)*(1.-smoothstep(.614,.69,z));
          white=max(max((1.-leg)*brisket,inner*underside),rump*(1.-smoothstep(-.586,-.514,z)));
          white=max(white,bib*smoothstep(.877,1.094,y)*(1.-smoothstep(1.198,1.276,y)));
          white=max(white,smoothstep(.857,.919,z)*(1.-smoothstep(1.137,1.17,y))*.784);
          white=max(white,(1.-smoothstep(1.12,1.152,y))*smoothstep(.686,.792,z)*.286);
          vec2 orbit=(vec2(z,y)-vec2(.719,1.296))*vec2(16.23,20.37);
          float rim=1.-smoothstep(.68,1.427,length(orbit)+.142*hair);
          white=max(white,clamp((1.21-orbit.y)*.329,.11,.531)*rim*smoothstep(.04,.081,x));
          float hollow=length((vec2(z,y)-vec2(.759,1.274))*vec2(36.,89.));
          depthColour*=.572+.428*smoothstep(.32,1.51,hollow);
          depthColour*=.576+.489*smoothstep(.67,1.91,length(orbit*vec2(1.,1.15)));
          float preorbital=length(vec2((z-.751)*39.,(y-1.278+.417*(z-.751))*158.));
          depthColour*=.373+.627*smoothstep(.416,1.282,preorbital-.212*hair);
          float brow=1.-smoothstep(.012,.09,x);
          float ridge=smoothstep(.701,.862,z)*smoothstep(1.087,1.219,y);
          depthColour*=1.-head*(.074+.201*ridge+.218*brow+.041*(.5-base));
          depthColour*=1.-.141*smoothstep(.294,.457,z)*(1.-head);
          depthColour*=1.-.349*leg;
          float stripe=1.-smoothstep(.006,.079,x+.017*hair);
          depthColour*=1.-.331*stripe*smoothstep(.836,.976,y)*(1.-head);
          depthColour*=1.-.147*smoothstep(.147,.216,x)*(1.-smoothstep(.732,.797,y));
          if(variation.y>1.5){
            vec2 flank=vec2(z,y+.12*cos(3.673*z)-.234*x)*vec2(13.73,17.04);
            float spots=rosette(flank+seed*11.33);
            white=max(white,spots*smoothstep(.635,.794,y)*(1.-stripe*.758)*(1.-smoothstep(.395,.492,z)));
          }
        }else if(part==6.){
          float back=z+.607-(y-.938)*.638;
          white=max(smoothstep(-.012,.014,back),1.-smoothstep(.709,.786,y));
          depthColour*=.662;
        }
        else if(part==13.){
          white=(1.-smoothstep(.071,.131,x))*smoothstep(.116,.537,y);
          depthColour*=.627+.384*smoothstep(.106,.555,y);
        }
        c=mix(c*depthColour,cream,white);
        c*=.794+.324*base+.138*roan(fur*35.)+.256*hair;
        if(part==18.){
          float rim=length(cue.xy*vec2(1.,1.462))+.0036*hair;
          c=mix(paint.rgb*(.782+.29*hair),c,smoothstep(.022,.038,rim));
        }
      }else if(part==8.){
        vec2 p=cue.xy+.00043*vec2(cos(clock*2.17+seed*17.),.312*sin(clock*2.676));
        float pupil=length(p/vec2(.01337,.0057));
        float radius=length(p/vec2(.01893,.01431));
        float spokes=sin(atan(p.y,p.x+.0000001)*68.+noise(p*537.)*4.+radius*3.);
        vec3 amber=vec3(.302,.153,.067)*(.814+.247*spokes+.26*noise(p*611.));
        c=mix(vec3(.016,.014,.013),amber,smoothstep(.942,1.079,pupil));
        c=mix(c,vec3(.032,.026,.023),smoothstep(.75,1.04,radius));
        c*=.732-.387*smoothstep(.0,.0127,p.y);
        vec3 refl=reflect(-view,n);
        c+=.136*air(refl)*(.54+.919*smoothstep(-.26,.21,refl.y));
        c+=.76*pow(max(.0,dot(refl,normalize(vec3(.249,.534,.746)))),78.);
        glint=.86;
      }else if(part==5.){
        float pore=roan(fur*746.);
        c*=.61+.73*pore;
        float hole=(1.-smoothstep(.71,1.221,cue.x))*step(.01,cue.y);
        c=mix(c,vec3(.036,.024,.018),hole);
        c+=air(reflect(-view,n))*.067*(.47+.51*pore)*(1.-hole);
        glint=(.151+.371*pore)*(1.-hole);
      }else if(part==11.){
        float inner=smoothstep(.326,.768,cue.y+.273*hair);
        c=mix(vec3(.413,.252,.168),vec3(.721,.524,.396),inner);
        float rim=smoothstep(.538,.874,abs(cue.z)+.156*hair);
        c=mix(c,cream,rim*inner);
        c*=.481+.611*smoothstep(.0,.791,cue.x)+.341*hair;
        c*=1.-.541*smoothstep(.661,.989,cue.x)*(1.-inner);
      }else if(part==7.){
        c*=.869+.152*base+.283*hair;
        float foam=smoothstep(.089,.322,cue.x+.062*hair);
        c=mix(c,vec3(.161,.112,.079),foam*cue.y);
        c=mix(vec3(.493,.301,.172),c,smoothstep(.731,.865,z));
      }else if(part==9.){
        float grain=roan(fur*vec3(292.,76.,195.))+.41*roan(fur*469.);
        float tip=smoothstep(1.726,1.881,y);
        c=mix(c,cream,.716*tip);
        c*=.491+grain*.339+.262*base;
        glint=.119;
      }
      float key=max(0.,dot(n,sun));
      float rim=pow(max(0.,1.-dot(n,view)),3.622);
      float highlight=pow(max(0.,dot(n,normalize(view+sun))),part==8.?196.:74.);
      float occlusion=.669+.31*smoothstep(.016,.538,fur.y);
      float sky=.613+.169*n.y+.557*key;
      vec3 light=c*sky*occlusion+vec3(1.,.908,.813)*(glint*highlight+.073*rim);
      light*=mix(vec3(.424,.417,.409),vec3(1.023),sqrt(dimCoat));
      if(part==10.)light=vec3(.924,.929,.965);
      finish(atmos(lit(light)*direct(vPos)+passingLights(vPos)*.157,vPos),1.);
    }`
