import { streetProjection } from '../bitumen.js'
const varies = `
uniform float springTune[9],feedTime;
uniform vec4 shoal[12];
centroid varying vec3 form,samplePt,body;
centroid varying vec2 leaf;
flat varying vec4 wash;
float port(int i){return float(i-4)*.93;}
`
export const liquid =
  streetProjection +
  varies +
  `
attribute vec4 siting,tint;
attribute vec3 roundNormal;
void main() {
   float m=tint.w;
   wash=tint;
   vec3 w=position;
   body=position;
   form=roundNormal;
   leaf=uv;
   if(m>=10.&&m<22.){
     float i=m-10.;
     vec4 g=shoal[int(i)];
     float ph=clock*(6.731+.847*cos(3.721*i))+w.z*12.277+i*14.634;
     float tail=1.-smoothstep(-.312,.091,w.z);
     w.x+=(.0029+.049*tail*tail)*sin(ph);
     w.y+=.0031*cos(.473*ph);
     float dx=sin(g.w),dz=cos(g.w);
     mat2 f=mat2(dz,-dx,dx,dz);
     w.xz=f*w.xz;
     form.xz=f*form.xz;
     w+=g.xyz;
   } else if(m>=30.&&m<49.){
     bool drop=m>=40.;
     int i=int(m)-(drop?40:30);
     float h=springTune[i];
     if(h<.012){gl_Position=vec4(2.,2.,2.,1.);return;}
     if(!drop){
        float k=floor(uv.y);
        float peak=h*(k<5.5?.754+.19*sin(k*3.13+float(i)):1.024);
        float spiral=sin(k*1.32+float(i)*12.44+clock*1.634);
        float scat=sin(uv.x*113.-clock*14.+k*17.);
        float flow=4.*uv.x*(1.-uv.x);
        w.y=.539-.058*uv.x+w.y*peak;
        w.xz*=clamp(sqrt(h*1.39),.451,1.314);
        // Vary the thickness at the nozzle and stretch the filament
        // into beads as a packet of water accelerates on the way down.
        float lift=uv.x*171.-clock*59.+k*24.52;
        float dropRadius=mix(1.08,.63+.42*sin(lift+2.61*cos(lift*.286)),smoothstep(.37,.98,uv.x));
        w.xz+=.0085*(dropRadius-1.)*vec2(cos(6.283185*fract(uv.y)*2.),sin(6.283185*fract(uv.y)*2.));
        w.x+=peak*(.022*spiral+.0031*scat+.016*storm)*flow;
        w.z+=(.0034*scat+.0022*sin(lift*1.873))*flow;
     } else {
        float f=fract(uv.x+clock/(.041+sqrt(max(.22,h))*.837));
        float peak=h*(.482+.713*uv.y);
        w.xz*=f*(.512+.81*sqrt(h));
        w.y+=.531-.04*f+peak*4.*f*(1.-f);
        leaf.y=f;
     }
     w.x+=port(i);
   }else if(m==53.){
     float t=feedTime-uv.x*.943;
     if(t<.0||t>9.+12.*uv.y){gl_Position=vec4(2.,2.,2.,1.);return;}
     float q=clamp(t/(.329+.358*uv.y),0.,1.);
     w.x=4.847-q*(w.x*1.17+.174)+.039*sin(1.7*t+uv.x*33.);
     w.z=w.z*1.447*q+.031*cos(t+uv.y*24.);
     w.y+=.886-.379*q+q*(1.-q)*(.592+.315*uv.y)+.004*sin(6.*t+uv.x*9.);
     w.y-=.231*smoothstep(8.3+12.*uv.y,9.+12.*uv.y,t);
   }
   samplePt=w;
   streetscape((modelMatrix[3].xyz-eye)+siting.xyz+w);
}
`
const water = `
vec3 band(int i){
   float s=float(i)*.382+clock*.093;
   return .67+.336*cos(s*4.+vec3(1.92,.24,-.88));
}
float caustic(vec2 v){
   vec2 p=v*12.;
   vec2 q=p*mat2(.862,.508,-.508,.862);
   p+=vec2(1.175*cos(q.y*2.947+clock*1.76),1.429*sin(q.x*2.16-clock*1.726));
   float k=abs(cos(p.x*1.55+.929*clock)+sin(p.y*1.467+clock*1.058)+.81*cos(q.x+q.y+.763*clock));
   return 1.-smoothstep(.014,.423,k);
}
`
export const poolPigment =
  varies +
  water +
  `
void main(){
   float m=wash.a;
   float d=length(vPos);
   vec3 I=vPos/max(.001,d);
   float dark=1.-smoothstep(.17,.89,day);
   vec3 w=samplePt;
   float shade=direct(vPos);
   vec3 n=normalize(dot(form,form)>.05?form:cross(dFdx(vPos),dFdy(vPos)));
   if(dot(n,I)>0.)n=-n;
   float ang=clamp(dot(n,sun),.0,1.);
   if(m<1.){
     vec2 uv=w.xz*14.111;
     uv+=.273*vec2(sin(uv.y*.386+clock*.641),cos(uv.x*.425-clock*.441));
     float q=hash(floor(uv));
     vec2 edge=abs(fract(uv)-.5);
     float grout=smoothstep(.416,.5,max(edge.x,edge.y));
     float fine=1.-smoothstep(4.,18.,d);
     vec3 tile=mix(vec3(.073,.274,.295),vec3(.227,.657,.539),q*.867+.133*noise(w.xz*4.));
     tile+=fine*(.101*grout+.157*caustic(w.xz)*day);
     float rim=length(vec2(max(0.,abs(w.x)-4.0735),w.z));
     float fade=1.-.474*smoothstep(.722,1.102,rim);
     vec3 light=vec3(0.);
     int nearPort=int(clamp(floor(w.x/.93+4.5),0.,8.));
     float dist=length(w.xz-vec2(port(nearPort),0.));
     light+=band(nearPort)*(.419+.431*springTune[nearPort])/(1.+dist*dist*10.);
     #ifndef ECONOMY
     if(d<12.)for(int j=0;j<12;j++){
       vec4 s=shoal[j];
       vec2 z=w.xz-s.xz+sun.xz*.073;
       vec2 t=vec2(sin(s.w),cos(s.w));
       float along=dot(z,t);
       float rr=dot(z,z)-.758*along*along;
       fade*=1.-.419*(1.-smoothstep(0.,.0135,rr));
     }
     #endif
     vec3 base=lit(tile*(.673+.395*ang))*shade+dark*(tile*vec3(.24,.748,.823)+light);
     finish(atmos(base*fade,vPos),1.);return;
   }
   if(m<22.){
     float i=m-10.;
     vec3 albedo=wash.rgb;
     if(albedo.b>.804){
       vec2 pattern=vec2(body.z*15.,(body.x+.419*body.y)*22.)+i*27.74;
       float b=noise(pattern)+.24*noise(pattern*2.712);
       vec3 paper=vec3(1.,.949,.812);
       vec3 warm=mod(i,3.)==0.?vec3(1.,.652,.083):vec3(1.,.241,.028);
       float darkSpot=mod(i,4.)==1.?0.:smoothstep(.817,.889,b);
       albedo=mix(paper,warm,smoothstep(.374,.411,b));
       albedo=mix(albedo,vec3(.052,.083,.134),darkSpot);
       albedo*=.919+.108*noise(vec2(body.z,body.x)*325.);
     }
     float sunlit=.616+.643*ang+.173*caustic(w.xz);
     albedo=lit(albedo*sunlit)*shade+dark*albedo*vec3(.433,.591,.72);
     vec3 c=mix(albedo,vec3(.036,.285,.252),clamp(.413*(.56-w.y),.03,.21));
     finish(atmos(c,vPos),1.);return;
   }
   if(m<49.){
     bool drop=m>=40.;
     int i=int(m)-(drop?40:30);
     float plume=length(vec2(w.x-port(i),w.z));
     vec3 refl=reflect(I,n);
     float ca=clamp(-dot(I,n),0.,1.);
     float foam=.037+.219*pow(1.-ca,1.975);
     float pulse=leaf.x*171.-clock*59.+floor(leaf.y)*24.52;
     float fragment=.473+.361*sin(pulse+sin(pulse*1.73)*.527)+.164*sin(pulse*.384);
     float twinkle=.5+.5*sin(clock*9.27+leaf.x*141.38+leaf.y*3.537);
     float sparkle=pow(twinkle,8.);
     float streak=pow(abs(cos(fract(leaf.y)*25.133)),4.);
     if(!drop && leaf.x>.706 && fragment<.029 && plume>.116)discard;
     float spec=pow(max(dot(refl,sun),.0),54.);
     float height=clamp((w.y-.49)/max(springTune[i],.2),.0,1.);
     float base=drop?.31+.58*twinkle:.123+foam+.473*fragment+.185*streak;
     vec3 c=mix(lit(vec3(.338,.671,.668))*shade,air(refl)+vec3(.085,.174,.211),base);
     c+=(drop?.087+sparkle*.516:foam+.383*streak*sparkle)*vec3(.834,.949,1.033)*(.41+.59*day);
     c+=spec*day*shade*2.2;
     c+=dark*band(i)*(.65+.384*fragment-.321*height);
     finish(atmos(c,vPos),1.);return;
   }
   vec3 warm=wash.rgb*(.83+.28*ang);
   finish(atmos(lit(warm)*shade+warm*.361*dark,vPos),1.);
}
`
export const sheetLight =
  varies +
  water +
  `
vec3 canopy(vec3 hit,vec3 dir) {
  vec3 sky=air(dir);
  float yy=max(.027,dir.y);
  vec2 p=hit.xz+dir.xz*2.76/yy;
  // A parallax proxy of the surrounding branches, the tower and its
  // warm strings of lamps. Snell highlights use the same normal field.
  float north=length(p-vec2(-3.441,-6.887));
  float maple=length(p-vec2(3.388,-6.06));
  float east=length(p-vec2(16.22,-2.171));
  float grove=min(min(north,1.1*maple),.766*east);
  float cover=1.-smoothstep(1.53,2.676,grove+.584*noise(p*3.3));
  float roof=step(-11.,p.x)*step(p.x,-7.3)*step(-5.1,p.y)*step(p.y,-1.86);
  vec3 c=mix(sky,lit(vec3(.106,.204,.065)),max(cover,roof));
  float distance=length(dir.xz);
  float haze=1.-smoothstep(.013,.317,dir.y);
  c=mix(c,lit(vec3(.231,.259,.211)),.613*haze);
  vec2 bulbs=vec2(mod(p.x+.19,.526)-.263,p.y+2.343);
  float stars=1.-smoothstep(.018,.145,length(bulbs));
  c+=roof*stars*vec3(1.616,1.419,.879);
  return c;
}
void main(){
   float d=length(vPos);
   vec3 I=vPos/max(.001,d);
   vec2 w=samplePt.xz;
   int i=int(clamp(floor(w.x/.93+4.5),0.,8.));
   vec2 p=w-vec2(port(i),0.);
   float r=max(.001,length(p));
   float t=clock;
   float h=springTune[i];
   float ripples=sin(r*56.-t*12.+sin(r*31.-t*6.9)+.447*cos(p.x*25.54+p.y*39.+t*5.));
   float strength=clamp(h*2.7,0.,1.)*(1.-smoothstep(.333,.524,r));
   float factor=.032+.033*storm;
   vec2 delta=vec2(cos(24.31*w.y+sin(34.314*w.x+t*2.74)-t*3.71),sin(w.x*22.436+t*2.931+cos(37.54*w.y-t*1.831)));
   delta+=.341*vec2(cos(w.x*152.6-t*6.97),sin(w.y*133.23+t*7.92));
   vec2 flow=p/r*(.107*strength*ripples)+delta*factor;
   float sprinkle=0.;
   if(storm>.21){
     vec2 uv=w*4.3,cell=floor(uv);
     vec2 q=fract(uv)-.5;
     float phase=fract(hash(cell)+clock*1.97);
     float u=length(q);
     float g=u-.436*phase;
     float t=max(0.,1.-phase);
     sprinkle=storm*t*(1.-smoothstep(.021,.061,abs(g)));
     flow+=.35*q*sprinkle;
   }
   vec3 normal=normalize(vec3(flow.x,1.,flow.y));
   vec3 ray=reflect(I,normal);
   float incidence=abs(dot(I,normal));
   float fresnel=pow(1.-min(1.,incidence),4.);
   float sunlight=pow(clamp(dot(ray,sun),0.,1.),524.)*day*(1.-storm*.94);
   float spec=pow(clamp(dot(ray,sun),0.,1.),46.)*day*(1.-storm*.8);
   float dark=1.-smoothstep(.11,.79,day);
   float white=max(.431*sprinkle,strength*(.272+.354*ripples)*(.18+.77*noise(133.*w+t)));
   vec3 c=canopy(samplePt,ray);
   c=mix(vec3(.076,.577,.541)*(.742+.258*day),c,.563+.416*fresnel);
   c+=dark*band(i)*(.256+.28*ripples*strength)/(1.+r*r*1.629);
   c+=vec3(1.,.934,.778)*(1.68*sunlight+.192*spec);
   c+=vec3(.42,.49,.51)*white;
   float mask=clamp(.174+.681*fresnel+.476*white+.497*sunlight,.111,.955);
   finish(atmos(c,vPos),mask);
}
`
