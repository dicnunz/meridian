// The old quarry flags, chipped blockwork and patched plaster pass
// through the same physical relief. Z records loss up to twelve mm.
// In-plane slopes are measured at the same resolution as that loss.
// The master has eight-pixel guards at each edge, including rotations.
export const fractureField=`
#if !defined(STORES) && !defined(SIDING)
vec3 fissure(vec2 field,vec2 dx,vec2 dy,vec3 eyeRay,float salt,float amount){
 float span=max(length(dx),length(dy));
 if(span>.128||amount<.014)return vec3(.0);
 vec2 id=floor(field);
 vec2 p=fract(field)-.5;
 float orient=grit(id+vec2(.851,9.371)+salt);
 vec2 turn=vec2(orient>.5?-1.:1.,fract(orient*2.)>.5?-1.:1.);
 mat2 rot=fract(orient*4.)>.5?mat2(turn.x,0.,0.,turn.y):mat2(0.,turn.y,turn.x,0.);
 float pick=floor(grit(id-vec2(17.618,62.534)+salt)*16.);
 vec2 centre=(vec2(mod(pick,4.),floor(pick*.25))+.5)*.25;
 const float pitch=224./960.;
 vec2 uv=centre+rot*p*pitch;
 float k=min(pitch,.0068/max(.0001,span));
 vec2 a=rot*dx*k,b=rot*dy*k;
 vec3 sample0=textureGrad(worksScan,vec3(uv,28.),a,b).rgb;
 float power=min(amount,1.)*(1.-smoothstep(.034,.128,span));
 #ifndef ECONOMY
 // The bottom of a cut is seen past the shoulder. Move only the cut
 // sample, so a deep notch never drags the entire stone toward its rim.
 if(sample0.z>.062&&span<.024){
    vec2 v=rot*eyeRay.xy*(.012*pitch*power/max(.241,eyeRay.z));
    vec2 trial=clamp(uv-v*sample0.z,centre-.1174,centre+.1174);
    vec3 inside=textureGrad(worksScan,vec3(trial,28.),a,b).rgb;
    float at=min(inside.b,sample0.b);
    sample0=mix(sample0,inside,(.341+.37*at)*(1.-smoothstep(.009,.024,span)));
 }
 #endif
 return vec3(transpose(rot)*(sample0.xy-vec2(128./255.))*2.025,sample0.z)*power;
}
#endif
#ifdef POLISHED
// A few dense clusters follow the crossing of a trolley over the two
// channel bridges. Adjacent flags need not have the same firing or wear.
float quarryLoss(vec2 q,vec2 dx,vec2 dy,mat3 axes,vec3 V,float grit0,float damp,float fade,
    inout vec3 base,inout vec3 normal,inout float rough,inout float cavity){
 vec2 tile=floor(q);
 float age=grit(tile+19.647);
 float traffic=1.-smoothstep(.314,1.341,abs(abs(tile.y*.5+.25)-9.6));
 float spread=crease(tile*.213+vec2(3.156,6.288));
 float damage=smoothstep(.544,.961,age*.69+spread*.518+.168*traffic);
 if(damage<.011||fade<.001)return .0;
 vec3 ray=V*axes;
 vec3 loss=fissure(q,dx,dy,vec3(ray.xy*2.,ray.z),.513,(.13+.901*damage)*fade);
 float hole=loss.z;
 float exposed=smoothstep(.006,.152,hole);
 float deep=smoothstep(.082,.582,hole);
 float stepEdge=lim(length(loss.xy)*1.637);
 float frost=stepEdge*(1.-deep);
 vec3 ochre=vec3(.413,.307,.197)*(.563+.674*grit0);
 vec3 aggregate=mix(ochre,vec3(.653,.582,.441),.14+.527*stepEdge);
 base=mix(base,aggregate,(.579+.271*age)*exposed);
 base*=1.-.661*deep+.237*frost;
 normal=normalize(normal+axes*vec3(loss.xy,0.)*1.337);
 rough=mix(rough,.782+.114*grit0,exposed);
 cavity*=1.-.691*deep-.16*exposed;
 return hole*(.329+.771*damp);
}
#endif
`
