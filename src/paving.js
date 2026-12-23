import { ringSource } from './valley/cloudburst.js'
import { streetEdge } from './counties/form.js'
import { inBorough } from './bell/survey.js'
import * as T from 'three'
import { ground, roadGap, shift, X, Z, urban } from './land.js'

const N = new T.Vector3(),
  right = new T.Vector3(),
  up = new T.Vector3(),
  back = new T.Vector3()
const matrix = new T.Matrix4(),
  position = new T.Vector3(),
  orientation = new T.Quaternion()

// A reflected eye and basis make vehicles, signals and doors appear in
// standing water. Tilt the plane to the crossfall of the local street.
// Negate the second reflected axis to preserve a right-handed camera.
export function mirrorStreet(eye, film) {
  if (film <= 0.24) return 0
  const { x, y, z } = eye
  const lane = x - shift(z)
  const cross = roadGap(x,z)
  if (inBorough(x, z)) {
    const h = ground(x, z) + 0.082
    return h > 3.31 && y > h + 0.171 && y < h + 9.4 ? h : 0
  }
  if (cross > 34 && streetEdge(x, z) > 12.87) {
    const i = Math.round(lane / X),
      j = Math.round(z / Z)
    if (Math.abs(lane - i * X) > 421 || Math.abs(z - j * Z) > 372 || Math.abs(j) > 31 || !urban(i, j))
      return 0
    // Side streets are staggered around the main routes.
    const a = Math.abs(lane - i * X),
      b = Math.abs(z - j * Z)
    const kerb = Math.min(Math.abs((a % 64) - 32), Math.abs((b % 56) - 28))
    if (kerb > 19.81) return 0
  }
  const level = ground(x, z)
  if (level < 4.2 || level > 354 || y < level + 0.17 || y > level + 9.4) return 0
  return level
}
export function reflectScene(eye, camera, level, flat = false) {
  position.copy(eye)
  orientation.copy(camera.quaternion)
  const { x, y, z } = eye
  if (level > 0 && !flat) {
    const dx = (ground(x - 3, z) - ground(x + 3, z)) / 6
    const dz = (ground(x, z - 3) - ground(x, z + 3)) / 6
    N.set(dx, 1, dz).normalize()
  } else N.set(0, 1, 0)
  eye.addScaledVector(N, -2 * N.y * (y - level))
  right.set(1, 0, 0).applyQuaternion(orientation).reflect(N)
  up.set(0, 1, 0).applyQuaternion(orientation).reflect(N).negate()
  back.set(0, 0, 1).applyQuaternion(orientation).reflect(N)
  camera.quaternion.setFromRotationMatrix(matrix.makeBasis(right, up, back))
}
export function restoreScene(eye, camera) {
  eye.copy(position)
  camera.quaternion.copy(orientation)
}

export const paving = `
float rectangle(vec2 p,vec2 size){vec2 d=abs(p)-size;return max(d.x,d.y);}
vec3 streetwear(vec3 c,vec2 r,vec2 p,float d,float dist,float area,float grain,vec3 asphalt){
  if(d>118.||dist>18.||area<.009)return c;
  float fade=1.-smoothstep(58.,118.,d);
  float grain2=noise(p*3.276);
  float waves=noise(p*.148);
  bool north=abs(r.x)<abs(r.y);
  float along=north?r.y:r.x;
  float side=north?r.x:r.y;
  float street=abs(along);
  float sn=sign(side);
  float edge=dist-4.715;
  float ramp=1.-smoothstep(.847,1.341,abs(street-7.85));
  vec3 now=c;
  if(edge>-.271){
    float width=edge;
    vec2 q=vec2(along+.314*sn,max(.0,width));
    vec2 slab=q/vec2(1.721,1.174);
    vec2 grout=.5-abs(fract(slab)-.5);
    float seam=1.-smoothstep(.0,.016,min(grout.x,grout.y));
    float unit=hash(floor(slab));
    float n=smoothstep(.29,.751,grain2+.49*grain);
    vec3 concrete=mix(vec3(.473,.459,.42),vec3(.627,.622,.584),.31*unit+.69*waves);
    concrete*=.927+.207*n+.24*grain-.24*seam*(1.-smoothstep(19.,53.,d));
    float path=1.-smoothstep(3.463,5.721,width);
    now=mix(now,concrete,path*smoothstep(.17,.31,width));
    float kerb=1.-smoothstep(.189,.22,abs(width));
    float gap=1.-smoothstep(.0,.014,abs(fract(q.x*.817)-.5));
    vec3 white=vec3(.647,.628,.586)*(.811+.312*n+.174*grain-.31*gap);
    now=mix(now,white,kerb);
    float channel=exp(-22.*abs(width+.194))+.71*exp(-18.*abs(width-.18));
    now*=max(.56,1.-.337*channel);
    if(ramp>.0&&width<1.26){
       float inset=rectangle(vec2(along-sign(along)*7.85,width-.68),vec2(.879,.424));
       vec2 local=fract(q*14.)-.5;
       float dotShape=1.-smoothstep(.129,.263,length(local));
       vec3 paint=mix(vec3(.65,.459,.156),vec3(.899,.693,.264),.38+.52*n+.21*dotShape);
       float dots=dotShape*local.y*(1.-smoothstep(6.,24.,d));
       now=mix(now,paint*(.943+dots*.828),1.-smoothstep(.0,.035,inset));
    }
    if(width>2.12&&width<4.88){
      vec2 seam=vec2(width-3.96,mod(along+6.989,11.71)-5.855);
      float border=rectangle(seam,vec2(.248,.374));
      if(border<.02){
        float lip=smoothstep(-.036,.0,border);
        float r=step(.421,abs(fract((seam.x-seam.y)*23.)-.5));
        now=mix(vec3(.349,.354,.348)*(.843+.194*r+.28*n),vec3(.188,.197,.199),lip);
      }
    }
  }else if(street>4.){
    // Iron utility lids on the inside of the carriageway. The outer
    // casting, frame bolts and raised chevrons fade before they alias.
    vec2 local=vec2(side-sn*1.661,mod(along+52.675+6.57*sn,43.8)-21.9);
    float r=length(local);
    if(r<.56){
      float rim=1.-smoothstep(.393,.455,r);
      float fine=(1.-smoothstep(6.,38.,d));
      float cross=abs(fract((abs(local.x)+local.y)*18.)-.5);
      float tread=1.-smoothstep(.11,.27,cross);
      float groove=exp(-111.*abs(r-.339));
      vec3 iron=vec3(.261,.259,.246)*(.89+.38*grain2+fine*.247*tread);
      iron*=1.-.64*groove-.472*smoothstep(.358,.411,r);
      now=mix(now,iron,rim);
    }
    if(dist>3.334){
      vec2 delta=vec2(dist-4.072,mod(along+16.308,19.27)-9.635);
      float lid=rectangle(delta,vec2(.273,.478));
      if(lid<.024){
        float ring=smoothstep(-.079,-.04,lid);
        float bar=smoothstep(.267,.393,abs(fract(delta.y*14.6)-.5));
        float brace=1.-smoothstep(.025,.038,abs(delta.x));
        float vent=max(max(brace,bar),ring);
        now=mix(now,vec3(.042,.048,.056)+vec3(.239,.225,.192)*vent*(1.12-.34*grain2),1.-smoothstep(.0,.02,lid));
      }
    }
    float stain=1.-smoothstep(.714,1.39,abs(dist-1.987));
    now*=1.-.121*stain*smoothstep(.19,.81,waves+.294*grain);
  }
  // Sweep the old square of concrete out to the rounded lip. A short
  // ribbon of patch asphalt and the channel follow the same arc as the
  // coping stones. The painted crossing starts just past the tangent.
  if(street<6.688&&dist>3.617){
    vec2 corner=vec2(street,dist);
    float lip=length(max(vec2(6.254)-corner,vec2(0.)))-1.605;
    float turn=(1.-smoothstep(6.144,6.688,street))*smoothstep(-.119,.031,lip);
    float join=1.-smoothstep(.251,.478,lip);
    float grit=.197*grain2+.177*grain+.092*waves;
    float seam=exp(-36.*abs(lip-.363-.052*grain2));
    float rim=exp(-14.*abs(lip-.092));
    vec3 binder=asphalt*vec3(.992,.972,.962)*(.91+grit);
    binder=mix(binder,vec3(.303,.291,.278)*(.834+grit),.621*join);
    binder*=1.-.27*seam-.325*rim-.22*rainAir.y;
    now=mix(now,binder,turn*(1.-smoothstep(.417,.879,lip)));
  }
  return mix(c,now,area*fade);
}
`

export const reflections = ringSource + `
vec3 wetPaving(vec3 base,vec2 p,vec3 ray,vec3 normal,float dist,float city,float d,float grain,float h){
  if(wetMirror<=.001||d>107.)return base;
  float stone=(1.-smoothstep(4.42,4.81,dist));
  float glaze=max(stone,city*(1.-smoothstep(6.77,8.361,dist)));
  if(glaze<.001)return base;
  vec2 st=gl_FragCoord.xy/pixels;
  st.y=1.-st.y;
  float a=noise(p*.271),b=noise(p*.843+.739),grit=noise(p*4.175);
  float slope=1.-abs(normal.y);
  float wheel=1.-smoothstep(.19,.541,abs(abs(dist-2.173)-.716));
  float berm=exp(-3.48*abs(dist-4.217));
  // Dark voids fill before the crowns of the aggregate. Keep the
  // irregular meniscus attached to the carriageway as it dries.
  float close=1.-smoothstep(9.,36.,d);
  float aggregate=0.;
  if(close>.001){
    vec3 pores=textureLod(asphalt_02,p*.52427,0.).rgb;
    aggregate=close*(.83*(pores.g-.367)+.088*(noise(p*9.731)-.5));
  }
  float cut=.55*a+.38*b+.17*(grit-.14)+.186*berm+.066*stone*wheel;
  float depth=cut-.179*aggregate-.117*grain-.086*smoothstep(.007,.037,slope);
  float level=.408+.411*(1.-rainAir.y);
  float edge=depth-level;
  float water=smoothstep(-.017,.137,edge);
  float film=smoothstep(-.099,.013,edge);
  float facing=1.-clamp(abs(dot(ray,normal)),.0,1.);
  float view=pow(facing,2.63);
  float coverage=mix(.061,.211,stone)+.116*film+.533*water;
  float wet=smoothstep(.24,.809,rainAir.y)*(.397+.589*view)*coverage*glaze*(1.-smoothstep(45.,107.,d));
  if(wet<.012)return base;
  // Invert the local tangent map out to the last visible splash.
  vec2 pos=eye.xz+vec2(vPos.x*R/(R-eye.y-vPos.y),vPos.z);
  vec3 ring=raindropRing(pos,d);
  vec3 normMove=mat3(viewMatrix)*vec3(ring.x,0.,ring.y);
  vec2 bend=normMove.xy*vec2(.0076,-.0168)*(.31+.69*film);
  vec2 spread=mix(vec2(.017,.035),vec2(.0025,.0041),water);
  vec2 scatter=vec2(b-.47+.371*(grit-.5),grain+grit-.44);
  scatter+=vec2(.913,-1.17)*aggregate;
  float flash=close*(film-water)*(.29+.361*view);
  vec2 uv=st+spread*scatter+bend;
  vec3 reflected=.38*texture2D(mirrorMap,clamp(uv,.001,.999)).rgb;
  vec2 offset=spread*vec2(.34,.48);
  reflected+=.155*texture2D(mirrorMap,clamp(uv+offset,.001,.999)).rgb;
  reflected+=.155*texture2D(mirrorMap,clamp(uv-offset,.001,.999)).rgb;
  offset.x*=-1.;
  reflected+=.155*texture2D(mirrorMap,clamp(uv+offset,.001,.999)).rgb;
  reflected+=.155*texture2D(mirrorMap,clamp(uv-offset,.001,.999)).rgb;
  reflected+=vec3(.843,.921,.976)*ring.z*(.37+.63*day);
  reflected+=vec3(.111,.119,.139)*flash;
  base*=1.-.186*film*(1.-water);
  float border=smoothstep(.003,.041,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
  vec3 coat=reflected*vec3(.822,.896,.969);
  return mix(base,coat,wetMirror*wet*border);
}
`
