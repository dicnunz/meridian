// A stopped queue used to add several whole cones of light through
// the backs of the next cars. Project the nearest broad obstruction
// into each moving beam once, then shade its soft edge in the material.
// Positions are eye relative. The displacement is taken along the
// tangent of the emitting vehicle, including grade.
const { abs, min, max } = Math
export function dip(U) {
  const poses = U.autoPose.value,
    sizes = U.roadScale.value
  for (let i = 0; i < U.beamCount.value; i++) {
    const emitter = U.beams.value[i]
    const level = U.beamHeight.value[i]
    const mask = U.beamCut.value[i]
    const fx = emitter.z,
      fz = emitter.w
    mask.set(49, 0, 0)
    for (let j = 0; j < U.autoCount.value; j++) {
      const car = poses[j],
        size = sizes[j]
      const x = car.x - emitter.x,
        z = car.y - emitter.y
      const forward = fx * x + fz * z
      if (forward < 3.43 || forward > mask.x + 7) continue
      if (size.z < 980 && abs(size.z - level.x - level.y * forward) > 1.49 + 0.034 * forward) continue
      const across = fx * z - fz * x
      const along = abs(fx * car.z + fz * car.w)
      const cross = abs(fx * car.w - fz * car.z)
      const halfWidth = size.x * along + 2.121 * size.y * cross
      if (abs(across) > halfWidth + 0.53 + 0.055 * forward) continue
      const reach = forward - (size.x * cross + 2.188 * size.y * along) - level.z
      if (reach < mask.x) mask.set(max(2.56, reach), across, min(5.9, halfWidth))
    }
  }
}
// Two near lobes join into a flat fan along the carriageway. Drop the
// upper edge to leave the windows above it. On metal keep a narrow,
// normal-dependent reflection separate from the diffuse pigment.
export const dippedLights = `
uniform vec3 beamCut[6];
vec3 trafficLight(vec3 point,vec3 surface,vec3 reflected,vec3 paint,bool body){
 vec3 flash=vec3(0.);
 if(beamCount==0||dot(point,point)>15625.)return flash;
 point.x/=max(.5,1.-eye.y/15000.);
 for(int i=0;i<6;i++){
   if(i>=beamCount)break;
   vec2 u=point.xz-beams[i].xy;
   vec2 dir=beams[i].zw;
   float station=dot(u,dir);
   vec3 levels=beamHeight[i];
   float f=station-sign(station)*levels.z;
   if(f< -12.||f>43.)continue;
   float h=point.y-levels.x-levels.y*station;
   if(abs(h)>2.24+.089*abs(f))continue;
   float across=dot(u,vec2(-dir.y,dir.x));
   float s=abs(across);
   if(s>3.41+.24*abs(f))continue;
   float range=max(0.,f-2.178);
   float head=0.;
   float tail=0.;
   if(f>2.143){
      float fan=1.-smoothstep(1.08+.065*range,2.788+.193*range,s);
      float focus=1.-smoothstep(.17+.028*range,.53+.116*range,abs(s-.686));
      float road=1.-smoothstep(.617+.014*range,1.173+.036*range,h);
      float depth=1.-smoothstep(.718+.04*range,2.224+.079*range,-h);
      float power=smoothstep(2.146,4.281,f)*(1.-smoothstep(16.,42.,f))/(1.+.0041*range*range);
      head=(.477*fan+.758*focus)*power*road*depth;
      vec3 cover=beamCut[i];
      if(f>cover.x){
          float along=max(.082,cover.x-1.926)/max(.13,f-1.926);
          float edge=abs(across*along-cover.y)-cover.z;
          float blur=.12+.726*(1.-along);
          float block=(1.-smoothstep(-blur,blur,edge))*smoothstep(cover.x,cover.x+1.31,f);
          head*=1.-.947*block;
      }
   }else if(f< -2.038){
      float d=abs(f+2.542)+1.273*abs(s-.579)+.47*abs(h-.37);
      tail=exp(-.782*d)*smoothstep(2.04,2.83,-f);
   }
   vec3 beam=head*vec3(.241,.229,.191)+tail*vec3(.148,.009,.004);
   if(body){
      if(abs(f)<2.264)continue;
      vec2 delta=dir*sign(f)*(levels.z+2.14)+vec2(-dir.y,dir.x)*sign(across)*.676-u;
      vec3 ray=normalize(vec3(delta.x,.682-h,delta.y));
      float incidence=clamp(dot(surface,ray),0.,1.);
      float polish=pow(clamp(dot(reflected,ray),0.,1.),91.);
      float lamp=1.-smoothstep(1.1,1.771,abs(h-.55));
      flash+=beam*(paint*(.074+1.14*incidence)+.014+1.62*lamp*polish);
   }else flash+=beam;
 }
 return flash*(1.-smoothstep(.0,.89,day));
}
vec3 passingLights(vec3 p){
 return trafficLight(p,vec3(0.),vec3(0.),vec3(0.),false);
}
`
