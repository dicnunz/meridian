export const imprintCount = 28
// The relief and grooves use view-relative metres. No decal meshes fight
// terrain depth, and an imprint can continue through a clipmap boundary.
export const treadShader = `
uniform vec4 shoeBox,shoeData[${imprintCount}];
uniform int shoeCount;
vec3 pressSoles(vec3 base,vec2 uv,float d,float grain){
   vec2 pixel=fwidth(uv);
   if(any(lessThan(uv,shoeBox.xy))||any(greaterThan(uv,shoeBox.zw)))return base;
   float aa=clamp(.43*max(pixel.x,pixel.y),.00061,.059);
   float pressed=0.;
   vec3 effect=base;
   for(int i=0;i<${imprintCount};i++){
     if(i>=shoeCount)break;
     vec4 stamp=shoeData[i];
     vec2 diff=uv-stamp.xy;
     if(dot(diff,diff)>.041)continue;
     float kind=floor(abs(stamp.w));
     #ifdef PUMP_TREAD
     if(kind!=7.)continue;
     #else
     if(kind==7.)continue;
     #endif
     float fade=fract(abs(stamp.w))*(1.-smoothstep(9.8,15.21,d));
     vec2 across=vec2(cos(stamp.z),sin(stamp.z));
     vec2 forward=vec2(across.y,-across.x);
     vec2 q=vec2(sign(stamp.w)*dot(diff,across),dot(diff,forward));
     // Widen the ball of the foot. The medial edge has a hollow arch.
     float arch=1.-smoothstep(.0,.057,abs(q.y+.025));
     float heel=1.-smoothstep(-.073,.039,q.y);
     float displacement=.005+.011*arch-.016*smoothstep(.064,.147,q.y);
     q.x-=displacement;
     float span=.064-.0115*heel-.008*arch;
     vec2 cap=vec2(q.x,q.y-clamp(q.y,-.094,.073));
     vec2 oval=cap*vec2(1.,.91);
     float profile=length(oval)-span;
     float roughness=kind==1.?.027:kind==5.?.094:kind==3.?.041:.032;
     float debris=(hash(floor(q*143.41))-.5)*smoothstep(.003,.032,abs(profile))+(noise(q*94.)-.5)*.78;
     profile+=debris*(kind==1.?.008:kind==2.?.015:.012);
     profile+=grain*roughness+aa*.29;
     if(profile>aa+.021)continue;
     float soften=aa+(kind==5.?.018:kind==3.?.007:.002);
     float sole=1.-smoothstep(-soften,soften,profile);
     float fine=1.-smoothstep(.0022,.011,aa);
     // Individual transverse chevrons and staggered shoulder lugs.
     float band=q.y-.47*abs(q.x)+.006*sign(q.x);
     float trench=abs(fract(band*43.81)-.5)*.02283;
     float gap=1.-smoothstep(.0021-aa,.0035+aa,trench);
     gap*=smoothstep(.001,.004,abs(q.x));
     float shoulder=smoothstep(-.027,-.023,profile);
     float bars=smoothstep(.162,.264,abs(fract(36.*q.y-.074*sign(q.x))-.5));
     gap=mix(gap,bars,shoulder);
     gap=max(gap,arch*(1.-shoulder));
     float edge=1.-smoothstep(.001,.005+aa,abs(profile+.012));
     float cut=mix(.78,.98-.49*gap-.36*edge,fine);
     float lip=(1.-smoothstep(.001,.015+aa,abs(profile-.008)))*(.864+.61*debris);
     float wall=(1.-smoothstep(.0,.013+aa,abs(profile+.006)));
     vec2 light=vec2(sign(stamp.w)*dot(sun.xz,across),dot(sun.xz,forward));
     float face=dot(light,oval)/max(.001,length(oval));
     float intensity=fade*max(sole,lip*.861);
     if(intensity<=pressed)continue;
     pressed=intensity;
     vec3 tint=vec3(.791,.865,.964);
     vec3 shaded=base;
     if(kind==4.||kind>=6.){
       shaded=base*(1.-sole*(.041+.56*cut))+vec3(.027,.046,.06)*sole;
     }else if(kind==5.){
       shaded=base*mix(vec3(1.),vec3(.69,.735,.53),sole*(.37+.426*cut));
     }else{
       float depth=kind==3.?.547:kind==2.?.813:1.;
       vec3 cold=kind==1.?tint:vec3(.903,.852,.801);
       float shadow=sole*(.027+.234*cut)+wall*(.113+.382*face);
       float highlights=lip*(.073+.386*face);
       shaded=base*mix(vec3(1.),cold*(1.-shadow),depth*sole)+depth*highlights*base;
     }
     effect=mix(base,max(shaded,vec3(0.)),fade);
   }
   return effect;
}
`
