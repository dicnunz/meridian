// The joiner moves on the exact pitch circle. Carry the seam, the
// rubbed stripe and all 636 stitches round both pulleys at that speed.
// UV.x stays unwrapped at the join so anisotropic filtering sees the
// same gradient through it as along the rest of the belt.
import {belt} from './wattPlan.js'
import {M} from './material.js'
export const dress=`
 if(pigment.a==${M.belting.id}.){
    int unit=int(floor((p.z+19.2)/9.6));
    wTex.x-=crankState[unit].z*${(12/belt.L).toFixed(11)};
 }
`
export const stitches=`
 if(code==${M.belting.id}){
    vec2 rate=vec2(53.,10.46);
    vec2 d=rate*(abs(dx)+abs(dy));
    float contrast=1.-smoothstep(.152,.84,max(d.x,d.y));
    float crosswise=abs(uv.y-.5);
    float edge=.5-crosswise;
    vec2 at=vec2(fract(uv.x*rate.x)-.5,(edge-.067)*rate.y);
    vec2 segment=vec2(max(.0,abs(at.x)-.267),at.y);
    float width=.059+dot(d,vec2(.224));
    float thread=(1.-smoothstep(.07-width,.07+width,length(segment)))*contrast;
    float holes=(1.-smoothstep(.051,.169+width,length(vec2(abs(at.x)-.33,at.y))))*contrast;
    vec2 grain=vec2(uv.x,uv.y*.164);
    vec4 nap=textureGrad(worksScan,vec3(grain,6.),dx*vec2(1.,.164),dy*vec2(1.,.164));
    vec3 wax=textureGrad(worksScan,vec3(uv*vec2(4.,.72),18.),dx*vec2(4.,.72),dy*vec2(4.,.72)).xyz;
    float pressed=1.-smoothstep(.256,.48,crosswise);
    float rub=pressed*smoothstep(.131,.663,luminaire(nap.rgb));
    float wear=1.-smoothstep(.0,.04,edge);
    vec3 dye=wPaint.rgb*(.683+.836*luminaire(nap.rgb)+.158*wear);
    dye*=1.-.323*rub-.414*holes;
    dye=mix(dye,vec3(.474,.301,.157),thread);
    vec2 n=(wax.xy-.5)*.193+vec2(.0,.19*sign(uv.y-.5))*wear;
    n.y+=at.y*thread*2.33;
    return Skin(dye*dye,normalize(frame*vec3(n,1.)),.523-.191*rub+.116*thread,.0,.0,.967-.174*holes);
 }
`
