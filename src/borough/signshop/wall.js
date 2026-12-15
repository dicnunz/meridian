import { pad, ledgers } from './conservation.js'
import { FrontSide, PlaneGeometry, DataTexture, LinearFilter, RedFormat, Vector2 } from 'three'
import { shader, uni, U } from '../../render.js'
import { lux } from '../gleam.js'
import { streetProjection } from '../bitumen.js'
import { repeat } from '../repeat.js'
import { placement } from '../placements.js'
import { commission, paintedWall } from './register.js'

const paper = `
flat varying vec3 outside;
centroid varying vec2 face;
centroid varying vec3 locationOnWall;
flat varying vec4 inventory;
`
const vertex =
  streetProjection +
  paper +
  `
attribute vec4 siting,stretch,detail;
uniform vec2 cleaning;
void main(){
   vec2 arrow=vec2(sin(siting.w),cos(siting.w));
   outside=vec3(arrow.x,0.,arrow.y);
   vec3 point=siting.xyz+position.x*stretch.x*vec3(arrow.y,0.,-arrow.x);
   point.y+=position.y*stretch.y;
   face=uv;
   locationOnWall=point;
   inventory=vec4(stretch.w,detail.y,stretch.x,detail.x);
   streetscape(modelMatrix[3].xyz-eye+point);
   // The lift parks between the wall and the tree canopy. Keep the
   // working surface clear of wind-blown branches around the cradle.
   if(abs(cleaning.x-stretch.w)<.1&&cleaning.y>.94)cabinDepth();
}`
const surface =
  paper +
  lux +
  `
uniform sampler2D signpaint,asphalt_02,strokes;
uniform vec2 cleaning;
void main(){
   float radius=length(vPos);
   float index=inventory.x;
   vec2 block=vec2(mod(index,4.),3.-floor(index*.25));
   vec3 baseCoat=texture2D(signpaint,(block+face*.997+.0015)*.25,-.38).rgb;
   bool working=abs(cleaning.x-index)<.1;
   float clean=texture2D(strokes,(block+face*.994+.003)*.25).r;
   vec2 q=face*inventory.z+index*49.;
   vec3 abrasion=texture2D(asphalt_02,q*.258).rgb;
   float grain=abrasion.g;
   float damage=.479;
   float scale=1.-smoothstep(41.,92.,radius);
   if(scale>.0){
     vec2 edge=1.-abs(2.*face-1.);
     float wear=1.-smoothstep(.0,.17,min(edge.x,edge.y));
     float seam=noise(q*vec2(6.78,.317));
     float debris=.419*noise(q*1.27)+.306*noise(q*7.3)+.182*noise(q*31.401)+.093*seam;
     damage=mix(.479,debris+.188*wear+.079*(.54-face.y)+.491*(.483-grain),scale);
     baseCoat*=1.+scale*(.078*(seam-.5)+.415*(grain-.491));
   }
   float holes=smoothstep(.675,.75,damage)*(1.-clean);
   float wax=1.-smoothstep(.65,.77,damage);
   float value=dot(baseCoat,vec3(.277,.545,.178));
   vec3 faded=mix(vec3(value),baseCoat,.67)+vec3(.091,.065,.051);
   if(working){
      vec3 chalk=mix(vec3(.293,.251,.197),vec3(.798,.732,.583),value);
      chalk*=.945+.095*wax+.31*(grain-.50);
      faded=mix(faded,chalk,cleaning.y);
   }
   vec3 paint=mix(faded,baseCoat,clean);
   vec3 p=locationOnWall;
   float shell=streetShade(p,outside,radius);
   float sunHit=clamp(dot(sun,outside),.0,1.);
   float light=.676+.485*sunHit*shell;
   float foot=p.y-inventory.w;
   float shine=1.-smoothstep(.0,18.,foot);
   float rain=1.-.182*storm;
   vec3 colour=lit(paint)*(light*rain);
   colour+=lampColour(districtLight(p.xz+outside.xz*2.),paint,.32+.59*shine);
   colour+=paint*(.084+.064*clean)*(1.-day);
   if(working){
       colour=mix(colour,paint*vec3(1.09,1.031,.968),cleaning.y*mix(.952,.416,day));
   }
   float opacity=mix(.843*mix(.807,1.,wax),.99,clean)*(1.-holes);
   if(working)opacity=mix(opacity,.985,cleaning.y);
   finish(atmos(colour,vPos),opacity);
}`
export const paintings = []
export const conservationBook = ledgers()
const side = 4 * pad
const rollerSheet = new Uint8Array(side * side)
export function liftBrush(i = -1, brightness = 0) {
  U.cleaning.value.set(i, brightness)
}
export function refreshBrush(i, pixels = conservationBook.boards[i]) {
  const x = (i % 4) * pad,
    y = (3 - (i >> 2)) * pad
  for (let j = 0; j < pad; j++) rollerSheet.set(pixels.subarray(j * pad, (j + 1) * pad), x + (y + j) * side)
  U.strokes.value.needsUpdate = true
}
export function installPaintings(stock) {
  const layer = new DataTexture(rollerSheet, side, side, RedFormat)
  layer.magFilter = layer.minFilter = LinearFilter
  layer.needsUpdate = true
  uni('strokes', layer)
  uni('cleaning', new Vector2(-1, 0))
  for (let i = 0; i < 16; i++) refreshBrush(i)
  const rows = []
  for (let b of stock) {
    for (let q of b.shape) {
      if (commission(b, q) < 0) continue
      const item = paintedWall(b, q)
      const { i, x, y, z, dx, dz, w, bottom } = item
      paintings[i] = item
      rows.push(placement(x, y, z, Math.atan2(dx, dz), i, bottom, 0, 0, 0, w, w, 1))
    }
  }
  const mural = shader(vertex, surface, { side: FrontSide, transparent: true, depthWrite: false })
  repeat(rows, [[new PlaneGeometry(1, 1), 657, 296, 0, 0]], mural, 'wall-art', { order: 0.526 })
}
