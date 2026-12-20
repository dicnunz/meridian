// The long faces use a whole number of modules from seam to seam.
// Coordinates in the fragment shader are in 92 m bays along the line
// and real metres across the tracks. The local geometry uses the same
// pitch, so bands remain in register as the detail range changes.
import { Uint8BufferAttribute } from 'three'
import { Batch } from '../batch.js'
import { rings } from '../viaduct.js'
import { C } from '../land.js'
export function spans(coarse) {
  const count = coarse ? 128 : 256
  const run = C / count
  const n = 1024 / count
  const b = new Batch()
  for (const z of rings) {
    for (let i = -count / 2; i < count / 2; i++) {
      b.origin(i * run, 1030, z)
      for (let j of [-52, 52]) {
        b.quad(
          [0, -19, j],
          [run, -19, j],
          [run, 16.5, j],
          [0, 16.5, j],
          0x98a9b4,
          22,
          n,
          35.5,
          j === 52 ? 1 : 0.81,
        )
      }
      b.quad([0, 15, -52], [run, 15, -52], [run, 15, 52], [0, 15, 52], 0x606e76, 21, n, 104)
      b.quad([0, -18.93, -52], [run, -18.93, -52], [run, -18.93, 52], [0, -18.93, 52], 0x53636e, 23, n, 104)
    }
  }
  const g = b.build()
  // Reuse the structural steel shader. The long ringing deck is already
  // registered in world coordinates and does not move with the grade.
  const fixed = new Uint8BufferAttribute(new Uint8Array(g.attributes.position.count * 4), 4)
  for (const k of ['spring', 'survey', 'livery']) g.setAttribute(k, fixed)
  return g
}
export const trackSurface = `
float trimLine(float r,float w,float aa){
   float px=max(.022,aa*.546);
   return (1.-smoothstep(w-px,w+px,abs(r)))*min(1.,w*1.28/px);
}
vec3 ringDeck(float m,vec2 q,vec3 c){
   vec2 size=max(fwidth(q),vec2(.000014));
   float k=1.-day;
   float y=q.y;
   float outside=abs(y-52.);
   float u=fract(q.x*4.);
   float x=abs(u-.5);
   float width=size.x*4.;
   float fade=(1.-smoothstep(.14,.91,width))*(1.-smoothstep(6.,27.,size.y));
   float glare=.0;
   float edge=.0;
   float shine=.0;
   if(m==21.){
      // Tracking strip and the two sleepers under the passing train.
      float track=abs(outside-23.);
      float band=1.-smoothstep(6.5-size.y*.5,7.8+size.y*.5,track);
      float tie=trimLine(fract(q.x*32.)-.5,.087,size.x*32.);
      float bed=trimLine(outside-23.,9.,size.y);
      c*=.948-(.283+.121*tie)*band-.086*bed;
      c+=vec3(.321,.343,.349)*trimLine(track-6.,.46,size.y);
      c+=vec3(.327,.241,.074)*trimLine(track-8.6,.226,size.y);
      c*=.924+.068*step(.19,x);
      glare=trimLine(outside-34.,.28,size.y);
      edge=trimLine(outside-1.57,.153,size.y);
   }
   if(m==22.){
      // Slotted edge of the truss. A strip along the walkway stays
      // visible from the farms below even when the local rail is gone.
      float rib=trimLine(x,.063,width);
      float slope=trimLine(x-.52*clamp((y-7.)/22.,0.,1.),.042,width+.044*size.y);
      float louvre=trimLine(fract(y*.556)-.5,.247,size.y*.556);
      float side=trimLine(y-17.61,11.88,size.y);
      float border=trimLine(y-31.42,3.2,size.y)+trimLine(y-5.25,1.96,size.y);
      float structure=mix(.894,.58+.117*fade*(.5-louvre),side);
      c*=structure-.26*border+.226*fade*max(rib,slope)*side;
      c*=1.-.243*trimLine(y-28.4,1.08,size.y);
      c+=vec3(.32,.12,.031)*trimLine(y-29.,.4,size.y);
      edge=trimLine(y-7.53,.336,size.y);
      glare=trimLine(y-5.58,.743,size.y);
      shine=trimLine(y-29.01,.167,size.y);
   }
   if(m==23.){
      float channel=trimLine(outside-24.31,4.88,size.y);
      float spine=trimLine(outside-16.79,2.09,size.y);
      float edgeBeam=trimLine(outside-44.58,8.16,size.y);
      float vent=trimLine(fract(y*.726)-.5,.233,size.y*.726);
      float girder=trimLine(x,.104,width);
      float mark=trimLine(x-.074,.02,width);
      float rack=trimLine(fract(2.*u)-.5,.187,width*2.);
      c*=.92-.37*spine-.23*channel-.143*edgeBeam;
      c*=1.+fade*(.132*mark-.261*girder+.193*channel*(rack-.5));
      c+=vec3(.094,.107,.122)*(.47-vent)*(1.-smoothstep(.2,1.83,size.y));
      c+=vec3(.176,.079,.021)*trimLine(outside-6.73,.84,size.y);
      c*=.75+.25*smoothstep(1.,18.,outside);
      edge=trimLine(outside-18.13,.41,size.y);
      shine=trimLine(outside-33.28,.781,size.y)*mix(.39,trimLine(x-.254,.137,width),fade);
      glare=trimLine(outside-48.6,.36,size.y);
      if(size.y<1.41&&size.x<.058){
         vec2 panel=q*vec2(3.,.03125);
         vec3 plate=wallTexture(panel,.0,1.);
         c*=mix(vec3(1.),.414+plate,1.-smoothstep(.126,1.39,size.y));
      }
   }
   c+=.163*edge*vec3(.637,.826,.861);
   vec3 lamps=vec3(.287,.712,.796)*edge+vec3(1.,.711,.392)*glare+vec3(1.,.404,.164)*shine;
   float f=m==23.?.661:m==21.?1.023:.876;
   vec3 colour=lit(c)*f;
   colour+=lamps*(.233+.762*k);
   return colour;
}
`
