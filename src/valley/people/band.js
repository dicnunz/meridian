// Rest the opening of each hat against the hair above the ear. A
// narrower band below the crown hides the lining when looking up, even
// where a brim turns away from the head.
import { smooth } from '../../land.js'
const fit = {
  3: [0.939, 0.951, 0.0191, 0.146, 0.0051],
  8: [0.911, 0.909, 0.0194, 0.143, -0.0094],
  13: [0.919, 0.927, 0.0181, 0.131, -0.014],
  18: [0.921, 0.934, 0.0217, 0.126, 0.0168],
  23: [0.913, 0.919, 0.0172, 0.124, -0.021],
}
export function setHat(B, id, first, rings) {
  if (!B.level || !fit[id]) return
  const [width, depth, lower, angle, tilt] = fit[id]
  const P = B.pos
  for (let i = first; i < B.nodes.length; i++) {
    const k = i * 3,
      y = P[k + 1]
    let x = P[k],
      z = P[k + 2]
    // The turned-up lip sits outside the forehead up to the fold.
    if (i - first < rings) {
      const lip = id === 8 || id === 18
      if (lip) x *= id === 18 ? 1.072 : 1.026
      if (id === 18 && z <= 0) z *= 1.069
      if (lip && z > 0.0) z *= id === 18 ? 1.107 : 1.062
    }
    const roll = 1 - smooth(0.159, 0.274, y)
    const side = smooth(0.047, 0.097, Math.abs(x)) * (1 - smooth(0.0, 0.093, Math.abs(z)))
    const easement = smooth(0.127, 0.23, y)
    P[k] = x * (width + 0.023 * easement) - (y - 0.128) * tilt
    P[k + 1] = y - lower + angle * z + tilt * x + 0.0043 * side * roll + 0.0067 * easement
    P[k + 2] = z * (depth + 0.043 * easement) - 0.041 * (y - 0.167) - 0.00087
  }
  if (B.level < 2) return
  let edge = first
  const worn = id === 18
  for (let [factor, dy, colour] of [
    [0.932, 0.00012, worn ? 0x1d3040 : 0x42342e],
    [0.83, 0.0013, 0x352c26],
    [0.701, 0.0064, 0x211b1a],
  ]) {
    const begin = B.nodes.length
    for (let i = 0; i < rings; i++) {
      const j = (i + first) * 3
      B.vertex(P[j] * factor, P[j + 1] + dy, P[j + 2] * factor, colour, 4.417)
    }
    for (let i = 0; i < rings; i++) {
      let n = (i + 1) % rings
      B.index.push(edge + i, edge + n, begin + i, begin + i, edge + n, begin + n)
    }
    edge = begin
  }
}

// Panel seams and successive rows of top stitching follow the cut
// of the brim. The pitch is in metres on the garment.
export const stitch = `
#ifndef ECONOMY
  float yoke=pt.y-.147*pt.z+.015;
  if(type<.105){
    vec2 eyelet=vec2((fract(az*6.)-.5)*.097,yoke-.224);
    float ring=length(eyelet);
    float aa=min(.00151,fwidth(ring)*.43+.00011);
    float hole=1.-smoothstep(.00131-aa,.00174+aa,ring);
    float piping=1.-smoothstep(.00022,.00085+aa,abs(ring-.00233));
    float stripe=.5+.5*cos(15.*atan(eyelet.x,eyelet.y+1.e-8));
    c*=1.-.917*hole+(.299+.477*stripe)*piping;
    float rise=abs(yoke-.172);
    float thread=1.-smoothstep(.00005,.00076,abs(rise-.0019));
    c*=1.+.33*thread*(.5+.5*sin(a*127.));
  }
  if(type>.136&&type<.142){
    float across=abs(pt.x)*.86+.47*(pt.z-.122);
    float arc=length((pt.xz-vec2(0.,.099))*vec2(.926,1.));
    float row=(arc+.00015*sin(across*32.))/.00294;
    float u=1.-smoothstep(.211,.921,fwidth(row));
    float hem=smoothstep(.058,.061,arc)*(1.-smoothstep(.081,.083,arc));
    float line=smoothstep(.337,.493,abs(fract(row)-.5));
    c*=1.+hem*u*(.283*line*(1.61*step(.34,fract(across*309.))-.48)-.099);
  }
  if(type>.109&&type<.13){
    float d=length(pt.xz*vec2(1.221,1.));
    float x=d*247.;
    float thread=smoothstep(.253,.498,abs(fract(x)-.5));
    float aa=1.-smoothstep(.263,.796,fwidth(x));
    c*=1.+smoothstep(.117,.13,d)*aa*(.287*thread-.091);
  }
  // Fine crosswise thread breaks up the broad colour bands.
  float fine=sin(711.*pt.y+73.*a)*cos(925.*pt.y-43.*a);
  c*=1.+.129*fine*(1.-smoothstep(.105,.692,fwidth(pt.y*191.)));
#endif
`
