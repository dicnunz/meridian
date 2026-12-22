import { smooth } from '../../land.js'
// Emerge from the underside of the jaw, then blend into the extended
// neck before it disappears through the shirt. The paired muscle bellies
// run from just behind the ear to the top of the breastbone.
const ridge = (d, r) => Math.exp(-(d * d) / (r * r))
export function throat(B, start, build) {
  const pos = B.pos
  for (let k = start * 3; k < pos.length; k += 3) {
    const x = pos[k],
      y = pos[k + 1],
      z = pos[k + 2]
    if (y > 0.028 || y < -0.149) continue
    const bare = smooth(-0.132, -0.075, y) * (1 - smooth(-0.018, 0.028, y))
    const h = smooth(-0.107, -0.026, y),
      centre = 0.006 - 0.017 * h
    const az = Math.atan2(Math.abs(x), z - centre)
    const t = smooth(-0.142, 0.061, y)
    const angle = 0.124 + 1.317 * t
    const side = az - angle
    const w = build ? 0.00206 : 0.00311
    const muscle = w * (ridge(side, 0.208) - 0.412 * ridge(side - 0.396, 0.21))
    const hollow = -0.00234 * ridge(az, 0.32) * ridge(y + 0.127, 0.026)
    const larynx = (build ? 0.00083 : 0.00419) * ridge(az, 0.287) * ridge(y + 0.043, 0.0162)
    const span = bare * (muscle + hollow + larynx)
    pos[k] += span * Math.sign(x) * Math.sin(az)
    pos[k + 2] += span * Math.cos(az)
  }
}
export const neckLight = `
// Sample neck pigment continuously through the duplicated UV edge.
if(id==9.&&pt.y<.043){
   float y=pt.y;
   float light=1.-smoothstep(-.009,.043,y+.53*max(.0,pt.z-.046));
   float centre=.006-.017*smoothstep(-.107,-.026,y);
   float angle=atan(pt.x,pt.z-centre+1.e-7);
   float az=abs(angle);
   float line=.124+1.317*smoothstep(-.142,.061,y);
   float d=az-line;
   float band=exp(-17.27*d*d);
   float groove=exp(-20.1*(d-.341)*(d-.341));
   float front=1.-smoothstep(.61,1.62,az);
   float seed=identity.z*4.197+identity.y;
   vec2 st=vec2(.057*angle,y);
   float wav=noise(st*61.+seed);
   float small=noise(st*193.+seed);
   float grain=noise(st*912.+seed);
   float mole=fleck(st*198.,seed,pixel*143.)*smoothstep(.542,.91,wav);
   float freckle=fleck(st*263.,seed+3.21,pixel*168.);
   float track=y+.0037*wav+.0043*sin(angle+1.71*identity.z)+.000717*small;
   float rings=sin(211.*track+.43*identity.x+1.52*noise(st*54.));
   float wrinkle=smoothstep(.938,.998,rings)*front*smoothstep(-.121,-.081,y)*(1.-smoothstep(-.03,-.004,y));
   float scale=portraitPatch(vec2(angle,y),vec2(.0,-.049),vec2(.265,.019));
   float hollow=portraitPatch(vec2(angle,y),vec2(.0,-.121),vec2(.217,.027));
   float neck=.058*(wav-.5)+.047*(small-.5)+.036*focus*(grain-.5);
   neck+=.079*band-.08*groove-.178*hollow+.058*scale;
   neck-=focus*(.042*wrinkle*(.15+wav)+.049*freckle+.119*mole);
   float turned=1.-smoothstep(.84,2.63,az);
   float cloth=.036+.223*smoothstep(.066,.155,-y);
   float crown=.74*exp(-abs(y+.027)*17.);
   neck-=cloth+.092*crown+.094*(1.-turned);
   result*=1.+light*(neck+vec3(.034,-.022,-.016)*front);
   float oil=.047*pow(sheen,18.)+.019*scale;
   result+=light*oil*vec3(.917,.852,.821)*fill;
}
`
