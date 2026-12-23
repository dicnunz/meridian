// Emit one waterline expression for the two lake materials. The
// undercut and fin stay attached to the moored launch when we step off.
import { envelope } from './pattern.js'
const slope = (i) => (envelope[i + 1][1] - envelope[i][1]) / (envelope[i + 1][0] - envelope[i][0])
const number = (x) => x.toFixed(8)
const right = (a, b) => number(a) + '*max(s-(' + number(b) + '),0.)'
const stations = envelope.slice(1, -1).map(([a], i) => right(slope(i + 1) - slope(i), a))
export const hullTouch = `
  if(skiff.w>.5&&d<107.){
    vec2 delta=vPos.xz-skiff.xy;
    if(dot(delta,delta)<49.){
     float along=dot(delta,boat.xy),s=clamp(along,-2.26,4.08);
     float across=dot(delta,vec2(-boat.y,boat.x));
     // Bring the actual lake level into the tilted frame of the hull.
     float waterAt=swell.z-skiff.z-hullTrim.x*s-hullTrim.y*across;
     float shell=${number(envelope[0][1])}+${number(slope(0))}*(s+2.26)
         + ${stations.join('\n         + ')};
     float side=abs(across)-shell*clamp(.906+.238*waterAt,.746,.971);
     float edge=max(side,max(along-4.08,-2.26-along));
     float drive=max(abs(across)-.19,abs(along+2.693)-.305);
     edge=min(edge,drive);
     float gap=max(0.,edge);
     float depth=exp(-2.13*gap)*(.731+.269*exp(-6.24*gap));
     float pace=smoothstep(.68,7.63,abs(boat.z));
     float skim=smoothstep(-.147,.206,waterAt+.104*ripple);
     float suds=exp(-abs(edge-.019-.068*ripple)*17.)*(.06+.371*skim+.321*pace);
     float weight=(1.-smoothstep(72.,106.,d))*(1.-smoothstep(31.,48.,dot(delta,delta)));
     c*=1.-depth*weight*vec3(.584,.513,.471);
     c=mix(c,vec3(.676,.849,.835),suds*weight*clamp(.596+1.047*ripple,.041,1.));
    }
  }
`
