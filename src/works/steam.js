// Moist air at the working cylinder glands, steam relief and tailrace.
// A slice through an ellipsoid is a circle in scaled local coordinates.
// Doing the rotation there gives small, depth-tested cross sections even
// at grazing angles. All the air stays in the world frame.
import * as T from 'three'
import {spout,enamelCup,regulator} from './tea.js'
import {shoreline,bearings,tail} from './bounds.js'
import {rates,offset,rodSeats,reliefPosition} from './crank.js'
import {valveUniforms,series,frequency} from './admission.js'
import {delivery} from './delivery.js'
import {returnLine} from './scatter.js'

export function condensers(){
 const parts=[]
 for(let i=0;i<bearings.length;i++){
    if(!rates[i])continue
    const z=bearings[i]
    const source=(type,origin,side=0)=>{
       parts.push({origin:[origin[0],origin[1],z+origin[2],type],
          crank:[rates[i],offset[i]+side*Math.PI*.5,i+side*.37]})
    }
    // Small and large sections overlap through a complementary blend.
    source(0,[...reliefPosition,delivery.z])
    source(1,[...reliefPosition,delivery.z])
    for(const [j,x] of rodSeats.entries())source(2,[x+.392,2.261,1.173],j)
    source(3,[delivery.x,tail.level,delivery.z])
 }
 parts.push({origin:[...spout,4],crank:[...regulator,2.94]})
 parts.push({origin:[...enamelCup,5],crank:[.716,.317,6.74]})
 return parts
}
export function steamGeometry(level=0){
 const g=new T.InstancedBufferGeometry(),disc=new T.CircleGeometry(1.025,16)
 g.index=disc.index
 g.setAttribute('position',disc.attributes.position)
 const parts=condensers(),n=[24,16,10][level],count=n*parts.length
 const source=new Float32Array(count*4),gas=new Float32Array(count*4)
 for(let [i,part] of parts.entries()){
    for(let j=0;j<n;j++){
       const o=(i*n+j)*4
       source.set(part.origin,o)
       gas.set([...part.crank,j],o)
    }
 }
 g.setAttribute('supply',new T.InstancedBufferAttribute(source,4))
 g.setAttribute('stroke',new T.InstancedBufferAttribute(gas,4))
 // Supply the integration order on every instance. With a single
 // scalar and divisor 1 the value beyond the first slice was zero.
 g.setAttribute('layers',new T.InstancedBufferAttribute(new Float32Array(count).fill(n),1))
 g.instanceCount=count
 g.boundingSphere=new T.Sphere(new T.Vector3(-5.4,2,3.9),26.1)
 return g
}

const toPlant=`
vec3 fromVent(vec3 p){
 return vec3(.70710678*(p.x-p.y),.70710678*(p.x+p.y),p.z);
}
`
export const steamVertex=`
${toPlant}
attribute vec4 supply,stroke;
attribute float layers;
uniform vec3 worksEye;
varying vec3 vapourPos,vapourUnit;
flat varying vec4 stepPlane,exhaust;
flat varying vec3 reciprocate;
void main(){
 float source=supply.w;
 vec3 mid,extent;
 if(source<.5){
   mid=fromVent(vec3(.216,-.124,.0));extent=vec3(.331,.243,.238);
 }else if(source<1.5){
   mid=fromVent(vec3(1.347,.187,.0));extent=vec3(1.514,1.064,1.015);
 }else if(source<2.5){
   mid=vec3(.099,.713,.084);extent=vec3(.481,.902,.486);
 }else if(source>3.5){
   float k=source<4.5?1.:.639;
   mid=k*vec3(.017,.246,.075);extent=k*vec3(.157,.347,.183);
 }else{
   mid=vec3(.403,.822,-.581);extent=vec3(1.014,1.349,1.376);
 }
 vec3 C=supply.xyz+mid;
 vec3 towards=worksEye-C;
 float d=length(towards);
 // Thin the layers from the outside in. A moving camera never has to
 // jump between two quadrature grids, even at the quality thresholds.
 float count=max(4.,layers/(1.+max(.0,d-6.)*.077));
 float dl=2./count;
 float distanceOnAxis=dl*(stroke.w+.5-.5*layers);
 if(d>66.||(source>3.5&&d>13.)||abs(distanceOnAxis)>=1.){
   gl_Position=vec4(5.,5.,5.,1.);return;
 }
 vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
 vec3 axis=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
 // Stay parallel to the near clip plane when inside the envelope.
 axis=mix(axis,towards/max(d,.021),smoothstep(1.48,4.63,d));
 if(source<1.5){
    axis=vec3(dot(axis.xy,vec2(.70710678)),dot(axis.xy,vec2(-.70710678,.70710678)),axis.z);
    right=vec3(dot(right.xy,vec2(.70710678)),dot(right.xy,vec2(-.70710678,.70710678)),right.z);
 }
 vec3 N=normalize(mix(axis*extent,axis/extent,smoothstep(1.48,4.63,d)));
 vec3 T=normalize(cross(N,abs(dot(N,right))>.971?right.yzx:right));
 vec3 B=cross(T,N);
 vec3 unit=N*distanceOnAxis+sqrt(1.-distanceOnAxis*distanceOnAxis)*(B*position.x+T*position.y);
 vec3 q=extent*unit,normal=N/extent;
 if(source<1.5){q=fromVent(q);normal=fromVent(normal);}
 vec3 p=C+q;
 stepPlane=vec4(normal,dl);
 exhaust=supply;
 vapourUnit=unit;
 vapourPos=p;
 reciprocate=stroke.xyz;
 #ifdef TEST_PLANT
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 #else
   vec3 delta=p+(vec3(${shoreline.x}.0,${shoreline.y},${shoreline.z}.0)-eye);
   float curve=delta.x/R,si=sin(.5*curve),radial=R-eye.y-delta.y;
   vPos=vec3(radial*sin(curve),delta.y+2.*radial*si*si,delta.z);
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;placeDepth();
 #endif
}
`
export const steamFragment=`
precision highp sampler2DShadow;
precision highp sampler3D;
${valveUniforms}
// The air along a plume was launched at a different shaft phase. Sample
// the history at that parcel's birth, including any change of direction
// on the handwheel since then. Row zero is the present.
uniform vec4 travelHistory[${series}],bleedHistory[${series}],jetHistory[${series}];
vec2 discharge(int id,float age,bool water){
 if(engineOverride[id]<.5)return vec2(.0,1.);
 float stepTime=clamp(age*${frequency}.,.0,${series-1}.);
 int k=min(${series-2},int(floor(stepTime)));
 float blend=stepTime-float(k);
 float phase=mix(travelHistory[k][id],travelHistory[k+1][id],blend);
 float loss=water?mix(jetHistory[k][id],jetHistory[k+1][id],blend):
    mix(bleedHistory[k][id],bleedHistory[k+1][id],blend);
 return vec2(phase,1.-loss);
}
uniform sampler3D cloudNoise;
uniform sampler2DShadow quaySun,toolSun;
uniform mat4 detailFrame;
uniform vec4 arcLight;
uniform mat4 foundryFrame;
uniform vec3 worksEye;
uniform vec4 worksState;
varying vec3 vapourPos,vapourUnit;
flat varying vec4 stepPlane,exhaust;
flat varying vec3 reciprocate;
#ifdef TEST_PLANT
 uniform vec3 sun;
 uniform float clock,day,storm,gold;
#endif
${returnLine}
vec3 curlParcel(vec3 q){
 return textureLod(cloudNoise,q,.0).rgb-.5;
}
float suspension(vec3 p){
 vec3 q=p-exhaust.xyz;
 float form=exhaust.w;
 float id=reciprocate.z;
 int unit=clamp(int(floor(id)),0,3);
 float phase=form>3.5?clock*reciprocate.x+reciprocate.y:
     crankState[unit].x+(id>float(unit)+.2?1.57079633:.0);
 float s,radius,age,thickness,evaporate;
 vec2 offset;
 if(form<1.5){
   s=(q.x+q.y)*.70710678;
   if(s<-.012||s>2.45)return .0;
   float bore=1.536*(1.-exp(-1.433*max(s,.0)));
   float split=smoothstep(.213,.397,s);
   evaporate=smoothstep(-.012,.061,s)*(form<.5?1.-split:split)*(1.-smoothstep(.739,2.41,s));
   if(evaporate<=.0)return .0;
   age=1.437*s-.827*bore+.397*s/(s+.657);
   // Rotation of the flywheel draws the head of the jet off-centre.
   float eddy=.094*sin(1.84*(clock-age)+id);
   offset=vec2(bore-1.41421356*q.x,q.z-(.115+eddy)*s);
   radius=.026+s*(.233+.091*min(1.,s));
   vec2 drive=discharge(unit,age,false);
   float cycle=phase+(drive.x-age)*reciprocate.x;
   float pressure=.117+.833*pow(max(.0,sin(cycle-.217)),5.)+.173*pow(max(.0,-sin(cycle+.041)),7.);
   thickness=pressure*(.817+.183*cos(.647*(clock-age)+id*7.41));
   // At the stem the jet has only just started to entrain cold air.
   // Keep the throat narrower and more coherent than its spray.
   thickness+=.083*(1.-smoothstep(.112,.315,s));
   thickness*=drive.y;
 }else if(form<2.5){
   s=q.y;
   if(s<.0||s>1.55)return .0;
   age=s*(1.274+.333*s);
   radius=.071+.211*s;
   offset=q.xz-vec2(.109,.148)*s;
   float rod=1.-smoothstep(.015,.068,length(q.xz)-.074);
   vec2 drive=discharge(unit,age,false);
   float release=cos(phase+(drive.x-age)*reciprocate.x);
   thickness=(.043+.271*pow(max(.0,release),3.))*drive.y;
   evaporate=(1.-.624*rod)*smoothstep(.0,.089,s)*(1.-smoothstep(.347,1.432,s));
 }else if(form>3.5){
   bool teapot=form<4.5;
   q*=teapot?1.:1.565;
   s=q.y;
   if(s<-.002||s>.534)return .0;
   age=s*(1.873+1.437*s);
   float piston=cos(phase-age*reciprocate.x);
   float heat=teapot?.046+.954*smoothstep(.27,.896566,piston):.71+.234*piston;
   float path=teapot?.069*(1.-exp(-s*32.)):.0;
   float draught=s*.063*sin(clock*1.32-age*2.);
   offset=q.xz-vec2(.493*path+draught,.871*path+.145*s);
   radius=(teapot?.0128:.033)+.167*s;
   evaporate=smoothstep(.004,.029,s)*(1.-smoothstep(.113,.513,s));
   thickness=(teapot?.291:.084)*heat;
   if(!teapot)offset-=vec2(-.206,-.141)*s;
 }else{
   s=q.y;
   if(s<-.028||s>2.21)return .0;
   radius=.239+.262*s;
   age=s*(1.399+.343*s);
   offset=(q.xz-vec2(.447,-.689)*s)*vec2(1.33,.864);
   vec2 drive=discharge(unit,age+.318,true);
   float outflow=phase-reciprocate.x*(age+.318-drive.x);
   thickness=(.359+.079*sin(4.*outflow))*drive.y;
   evaporate=smoothstep(-.028,.071,s)*(1.-smoothstep(.123,2.16,s));
 }
 if(thickness<.0001||dot(offset,offset)>3.84*radius*radius)return .0;
 // Sample along a characteristic of the rising plume. Slowly diverging
 // coordinates carry eddies up and out from a common point of origin.
 float born=age-clock;
 vec3 flow=vec3(.036+id*.493+.234*offset.x/(radius+.123),
      .311*born+.284*id,.201*offset.y/(radius+.157)+.123*id);
 vec3 bulk=curlParcel(flow*vec3(.471,.518,.484)+vec3(.028,.023,-.037)*age);
 vec3 curl=curlParcel(flow+.173*bulk.gbr+vec3(.049*age,.0,-.073*s));
 vec2 shift=1.788*bulk.rb+1.064*curl.bg;
 float bend=form>3.5?smoothstep(.013,.151,s):1.;
 vec2 edges=offset/radius+mix(.163,1.,bend)*shift;
 float e=dot(edges,edges);
 if(e>2.62)return .0;
 vec3 stretched=flow.yxz*2.43+bulk.brg*.381+curl.gbr*.487-vec3(.035,.039,.08)*age;
 vec3 wisps=curlParcel(stretched);
 float billow=.887-.649*e+.513*bulk.g+1.27*curl.r+.83*wisps.g+.592*wisps.b;
 float ragged=dot(wisps.rb,edges)*2.116;
 float water=clamp(billow+.288*ragged,.0,1.614)*exp(-1.269*e);
 if(form<.5)water=mix(exp(-1.946*dot(offset,offset)/(radius*radius)),water,smoothstep(.027,.196,s));
 // At low pressure the nearly laminar stem stays coherent until
 // entrainment. Do not let the eddies detach it from the spout.
 if(form>3.5){
    float core=exp(-1.628*e)*(.924+.216*bulk.g+.22*wisps.r);
    water=mix(core,water,.19+.717*bend);
    if(form<4.5)water+=core*.103;
 }
 return water*evaporate*thickness/radius;
}

void main(){
 vec3 inAir=vapourPos-worksEye;
 float d=length(inAir);
 vec3 direction=inAir/max(.001,d);
 float dl=stepPlane.w/max(.361,abs(dot(direction,stepPlane.xyz)));
 float fall=(1.-smoothstep(.709,1.,dot(vapourUnit,vapourUnit)))*smoothstep(.04,.231,d)*(1.-smoothstep(38.,64.,d));
 if(fall<.004)discard;
 if(exhaust.w>3.5)fall*=1.-smoothstep(7.,12.98,d);
 float density=suspension(vapourPos);
 float tau=fall*dl*density;
 if(tau<.00078)discard;
 float beam=clamp(dot(sun,direction),.0,1.);
 float through=day*(1.-storm*.973);
 float openAir=through>.003?texture(quaySun,(foundryFrame*vec4(vapourPos,1.)).xyz):.0;
 vec3 spectral=mix(vec3(1.024,.978,.911),vec3(1.353,.748,.305),gold*gold);
 vec3 glint=spectral*(openAir*through*(1.161+.74*beam+1.674*pow(beam,9.)));
 vec3 radiance=glint+mix(vec3(.019,.035,.052),vec3(.185,.212,.231),day);
 if(arcLight.w>.0){
    float path=texture(toolSun,(detailFrame*vec4(vapourPos,1.)).xyz);
    float backlit=max(.0,dot(arcLight.xyz,direction));
    radiance+=vec3(.617,.753,1.07)*arcLight.w*(.16+path*(1.31+backlit*(.61+backlit*1.38)));
 }
 if(exhaust.w>3.5)radiance+=vec3(.148,.095,.043)*(.764+.431*day);
 vec3 lamp=railLight(vapourPos);
 radiance+=vec3(1.,.531,.227)*(.113+.877*(1.-through))/(.42+dot(lamp,lamp));
 #ifndef TEST_PLANT
   if(lampPower.x+lampPower.y+lampShape.z+lampShape.w>.001)
     radiance+=photometric(vPos)*.727;
 #endif
 float alpha=1.-exp(-tau*(1.413+.441*storm));
 radiance*=worksState.x*(1.+.553*day);
 #ifdef TEST_PLANT
    vec3 m=radiance*(2.491*radiance+.112)/(radiance*(2.343*radiance+.694)+.157);
    gl_FragColor=vec4(pow(min(m,vec3(1.)),vec3(.474)),alpha);
 #else
    finish(sqrt(radiance),alpha);
 #endif
}
`
