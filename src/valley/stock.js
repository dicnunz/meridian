// Allow the toe and shoulder to separate a backlit room without
// pushing bright skies or a dark exterior onto the same curve. The
// last component of the metering texture is the adapted surround.
// The log-variance estimate shares all of its taps with the meter.
export const rangeMeter=`
 float variance=max(.0,squareSum/samples-pow2log);
 float blacks=smoothstep(.069,.557,under/samples);
 float window=smoothstep(.006,.132,over/samples);
 float separation=smoothstep(.034,.376,variance);
 float range=sqrt(max(.0,window*blacks))*separation;
 float dayStock=.494+.506*range;
 float eveningStock=.147+.284*separation;
 float emulsion=mix(eveningStock,dayStock,smoothstep(.036,.757,day));
 float prior=texture2D(previousMeter,vec2(.25,.5)).a;
 float surround=mix(prior,emulsion,response);
 if(abs(emulsion-prior)>.007&&abs(surround-prior)<.00196)surround=prior+.00394*sign(emulsion-prior);
`
// First column is density into the print stage. Second is target
// brightness. The third is the slope on either side of the join.
export const response=[
 [0.,0.,.214],[.088,.029,.619],[.184,.123,1.158],
 [.341,.334,1.48],[.641,.772,1.091],[.872,.947,.534],[1.,1.,.278]
]
function plate(){
 const v=row=>'vec3('+row.map(x=>x.toFixed(5)).join(',')+')'
 let source=''
 for(let j=1;j<response.length;j++){
    const start=response[j-1],end=response[j]
    const cubic='onStock(l,'+v(start)+','+v(end)+')'
    if(j<response.length-1)source+='if(l<'+end[0].toFixed(5)+')'
    source+='return '+cubic+';\n'
 }
 return source
}
export const daylightStock=`
uniform float latitude;
float onStock(float l,vec3 a,vec3 b){
 float x=b.x-a.x;
 float t=clamp((l-a.x)/x,.0,1.);
 float h=mix(a.y,b.y,t*t*(3.-2.*t));
 return h+x*t*(1.-t)*(a.z*(1.-t)-b.z*t);
}
float transferStock(float l){
 ${plate()}
}
vec3 gradePrint(vec3 c,float light,float edge){
 float y=dot(c,vec3(.233,.685,.082));
 float v=transferStock(y);
 // Rebalance luminance first. A cool contribution from indirect sky
 // becomes visible at a low stop. Preserve the hue of the brightest
 // channel as the print approaches white.
 float deep=1.-smoothstep(.156,.451,y);
 float sun=smoothstep(.44,.769,y)*(1.-smoothstep(.848,1.,y));
 vec3 differential=c-y;
 vec3 tint=v*(deep*vec3(-.104,.034,.087)+sun*vec3(.057,.003,-.073));
 differential=differential*min(1.083,.968*v/max(y,.0001))+tint;
 float peak=max(.0,max(differential.r,max(differential.g,differential.b)));
 float low=max(.0,-min(differential.r,min(differential.g,differential.b)));
 float chroma=min(1.,min((1.-v)/max(peak,.0001),v/max(low,.0001)));
 vec3 toned=vec3(v)+differential*chroma;
 float amount=latitude*light;
 float stop=1.-.101*amount*edge;
 return mix(c,toned,amount)*stop;
}
`
