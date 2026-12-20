// At water level a vertical wave turns the reflection by twice its slope.
// Project that ray into the unreflected view and use the depth of the
// far bank to move its image up to the correct point on the wave. The
// fallback already has a reflection of the opposite side of the cylinder.
export const harbourGlass = `
uniform bool motionHarbour,motionWater;
vec3 lakeImage(vec3 base,vec2 src,float z) {
    if(z>376.||z<.18)return base;
    float dye=texture2D(colour,src).a;
    if(dye>.85)return base;
    vec3 direction=vec3((2.*st-1.)*tanHalf,-1.);
    vec3 world=viewToWorld*direction;
    vec3 point=world*z;
    float h=point.y+eye.y-point.x*point.x/30000.;
    float level=1.-smoothstep(.126,.53+.29*storm,abs(h));
    if(level<=.0)return base;
    vec3 normal=normalize(vec3(-point.x/15000.,1.,0.));
    float angle=-dot(normal,normalize(world));
    if(angle<.0001||angle>.906)return base;
    vec3 side=world-normal*dot(world,normal);
    float wave=clamp((dye-.429)*.241,-.078,.078);
    vec3 up=normalize(normal-wave*normalize(side))*viewToWorld;
    vec3 r=reflect(direction,up);
    if(r.z>-.19)return base;
    vec2 delta=.5*(r.xy+direction.xy*r.z)/tanHalf;
    if(dot(delta,delta)<.000041)return base;
    float edge=min(edgeRoom(src.x,delta.x),edgeRoom(src.y,delta.y));
    float span=min(edge,32000./(z-32000.*r.z));
    if(span<.066)return base;
    // A projected plane intersection converges in a single step for
    // facades parallel to the sensor. Reconsider the depth for piers,
    // the moving skiff and the slanted edge of a bank.
    float t=span;
    for(int k=0;k<3;k++){
        float depth=hitDepth(src+t*delta);
        t=clamp((z/max(depth,.05)-1.)/r.z,.0,span);
    }
    vec2 uv=src+t*delta;
    vec2 rim=min(uv,1.-uv);
    float cover=smoothstep(.002,.067,min(rim.x,rim.y));
    float depth=hitDepth(uv);
    float error=abs(depth*(1.+t*r.z)-z)/z;
    float trust=1.-smoothstep(.051,1.26,min(1.26,error*min(1.,720./max(1.,depth))));
    trust*=smoothstep(.014,.165,t)*smoothstep(1.05,3.,length((uv-src)/texel));
    vec4 along=texture2D(colour,uv);
    trust*=smoothstep(.84,.994,along.a);
    if(trust<.007)return base;
    vec2 k=texel*vec2(.66,.573+.33*storm);
    vec3 image=.546*along.rgb;
    image+=.227*(texture2D(colour,uv+k).rgb+texture2D(colour,uv-k).rgb);
    image*=vec3(.834,.931,.987);
    float f=.018+.982*pow(1.-clamp(angle+.6*wave,.0,1.),3.78);
    float strength=(.12+.681*f)*cover*trust*level*(1.-smoothstep(144.,322.,z));
    strength*=1.-smoothstep(8.,13.,eye.y);
    float glint=pow(clamp(dot(normalize(viewToWorld*r),sun),0.,1.),116.);
    return mix(base,image,strength*(1.-glint*.737*day));
}
`
