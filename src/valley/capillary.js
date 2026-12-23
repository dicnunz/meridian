// Slopes of short wind waves in the tangent at a point on the lake.
// The long waves are still part of the mesh and the hydrostatic support
// of the boats. These bands are below its useful geometric resolution.
// The x wavenumber is periodic around the full habitat circumference.
const radius=15000
export const ripples=[
 [3.841,-1.154,.0178,.37],
 [2.437,-2.209,.0213,1.31],
 [1.691,-.213,.0154,5.319],
 [1.158,-1.482,.0198,4.153],
 [.904,-.854,.0236,3.805],
 [.625,-1.713,.0177,6.101],
 [.419,-.434,.0162,.017],
 [.351,-1.251,.0127,2.479],
 [.292,-2.114,.0131,1.107],
 [.247,-.851,.0109,4.337],
 [.178,-1.472,.0084,5.227],
 [.144,-.672,.0073,3.143],
].map(([length,a,slope,phase])=>{
 const k=2*Math.PI/length
 const x=Math.round(radius*k*Math.cos(a))/radius
 const z=k*Math.sin(a)
 const q=Math.hypot(x,z)
 const speed=Math.sqrt(9.18*q+.000074*q*q*q)
 return {x,z,slope,phase,speed,sx:slope*x/q,sz:slope*z/q}
})
const total=ripples.reduce((s,r)=>s+r.slope**2,0)
function pack(n){
 const rows=ripples.slice(4*n,4*n+4)
 const vec=f=>'vec4('+rows.map(x=>f(x).toFixed(9)).join(',')+')'
 const values=k=>vec(r=>r[k])
 return `
 {
   vec4 kx=${values('x')},kz=${values('z')};
   vec4 ax=kx*dxWind.x+kz*dxWind.y;
   vec4 ay=kx*dyWind.x+kz*dyWind.y;
   vec4 span=sqrt(ax*ax+ay*ay);
   vec4 coverage=1.-smoothstep(vec4(1.127),vec4(4.322),span);
   vec4 angle=kx*wavePoint.x+kz*wavePoint.y+${values('phase')}-${values('speed')}*clock;
   vec4 gradient=coverage*cos(angle);
   tilts-=vec2(dot(gradient,${values('sx')}),dot(gradient,${values('sz')}));
   openBand+=dot(coverage*coverage,${vec(r=>r.slope**2/total)});
 }
`
}
// The energy below the pixel footprint goes into the width of the
// reflected sun. At glancing angles a single pixel can see many metres
// of water along one axis and less than a palm's breadth along the other.
export const waveField=`
 vec2 dxWind=dFdx(uvw),dyWind=dFdy(uvw);
 vec2 extent=abs(dxWind)+abs(dyWind);
 vec2 coarse=vec2(noise(p*vec2(.024,.063)+clock*.071)-.5,noise(p*vec2(.083,.031)-clock*.094)-.5);
 vec2 wavePoint=p+coarse*vec2(1.217,1.568);
 vec2 tilts=vec2(.0);
 float openBand=.0;
 ${pack(0)}
 ${pack(1)}
 ${pack(2)}
 float resolved=clamp(openBand,.0,1.);
 float windMark=1.-smoothstep(.19,1.028,dot(extent,vec2(.48,1.88)));
 float shortMark=1.-smoothstep(.21,1.282,dot(extent,vec2(.19,.77)));
 float foamMark=1.-smoothstep(.17,1.04,dot(extent,vec2(2.6,5.75)));
 float f4=noise(p*vec2(2.6,5.75)-clock*1.47)-.5;
 float f1=noise(p*vec2(.48,1.88)-clock*.68)-.5;
 float f2=noise(p*vec2(.19,.77)+clock*.31)-.5;
 float f3=noise(p*vec2(.09,.27)+clock*.1)-.5;
 float breeze=windForce();
 float scale=.69+breeze*.292;
 float crosswind=f3*.47+f1*windMark*.68+f2*shortMark*.73;
 tilts*=scale*clamp(1.04+.94*coarse.x+.4*coarse.y,.52,1.531);
 // Unresolved facets lend the larger undulations some edge without
 // forcing sub-pixel frequencies into the moving reflection.
 float longMark=1.-smoothstep(.72,8.917,dot(extent,vec2(.09,.27)));
 tilts+=scale*vec2(.018*coarse.x,.036*f3)*longMark;
 tilts+=scale*vec2(.034*f2*shortMark+.041*f4*foamMark,.061*f1*windMark+.032*f4*foamMark);
 vec2 slope=tilts-swell.xy+shiver.xy*.063;
 float ripple=(.603*f3*longMark+.21*f2*shortMark+.15*f1*windMark+.13*f4*foamMark)*(1.-smoothstep(124.,876.,d))+shiver.z;
`
// The mobile path resolves the two longer bands explicitly and
// integrates the third in the width of the highlight.
export const travelField=waveField.replace(pack(2),'').replace('float ripple=','ripple=')
export const waveGlare=`
 // A broad shoulder survives when the smallest moving highlights
 // have been integrated over a pixel.
 float exponent=mix(172.,1881.,resolved*resolved)/(.52+.45*scale);
 float muSun=max(.0,dot(reflection,sun));
 float sunPath=(.913+.73*ripple)*(1.-.73*smoothstep(.18,.81,storm));
 float flicker=pow(muSun,exponent)*exponent*.00392;
 c+=vec3(1.,.939,.742)*(flicker+.316*pow(muSun,63.))*sunPath;
`
export const clearWater=`
 vec3 shiver=raindropRing(p,d);
 vec3 swell=vec3(0.);
 if(d<567.)swell=lakeAt(p,h)*(1.-smoothstep(186.,567.,d));
 ${waveField}
 float f;
 vec3 water=mix(vec3(.053,.255,.329),vec3(.302,.662,.611),smoothstep(-17.,0.,h));
 vec3 up=normalize(vec3(-vPos.x,R-vPos.y-eye.y,0.));
 vec3 surfaceNormal=normalize(up+vec3(slope.x*up.y,-slope.x*up.x,slope.y));
 vec3 reflection=reflect(ray,surfaceNormal);
 vec3 reflected=vec3(.517,.718,.892)+vec3(.288,.243,.155)*noise(reflection.xz*22.+clock*.012);
 reflected+=.27*smoothstep(.4,.76,noise(reflection.xy*13.));
 reflected=mix(reflected,air(reflection)*vec3(.94,1.,1.07),.55*day);
 float face=clamp(abs(dot(ray,surfaceNormal))+.047*ripple,0.,1.);
 f=.0204+.9796*pow(1.-face,4.11);
 float crest=smoothstep(-.016,.127,swell.z+.049*crosswind);
 water*=(.812+.143*crest+.214*max(.0,dot(sun,surfaceNormal)));
 water+=vec3(.013,.046,.032)*crest*(1.-smoothstep(93.,393.,d));
 if(reflectance>0.&&d<580.){
   vec2 screen=gl_FragCoord.xy/pixels;
   screen.y=1.-screen.y;
   vec2 motion=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy;
   vec2 rippleUV=vec2(.189*motion.x,-.52*dot(slope,ray.xz)-.24*swell.z/max(1.5,d));
   screen+=rippleUV;
   vec2 blur=vec2(.00193,.00893)*(.22+.598*(1.-resolved))*(.74+.34*scale);
   vec4 a=texture2D(mirrorMap,clamp(screen,.001,.999));
   vec4 b=texture2D(mirrorMap,clamp(screen+blur,.001,.999));
   vec4 g=texture2D(mirrorMap,clamp(screen-blur,.001,.999));
   mirrorCol=(a*.54+(b+g)*.23)*vec4(.823,.904,.956,1.);
   float edge=smoothstep(.0,.043,min(min(screen.x,screen.y),min(1.-screen.x,1.-screen.y)));
   realReflection=reflectance*(.094+.758*f)*(1.-smoothstep(152.,580.,d))*edge;
 }
 c=mix(water,reflected,f*.733)+.119*ripple;
 if(d<160.){
   float spray=smoothstep(1.5,2.82,breeze)*smoothstep(.053,.192,swell.z);
   float scum=smoothstep(.494,.967,f4+.48+.315*f3+.417*f1);
   float peak=.684*spray*scum*(1.-smoothstep(65.,160.,d));
   c=mix(c,vec3(.767,.873,.907),peak);
   realReflection*=1.-peak;
 }
${waveGlare}
`
