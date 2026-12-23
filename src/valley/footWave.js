// The heel creates the first short negative pressure wave. The ball
// of the foot bears weight a little later, then a finer ring expands
// as the toe lifts. Each displacement decays as it spreads.
export const wetReach=5
export const wetTrail=`
uniform int wakeCount;
uniform vec4 heelMark[${wetReach}],toeMark[${wetReach}];
vec3 bootRing(vec2 p,float t,float strength,float d){
   if(t<.0||t>.714)return vec3(.0);
   float r=length(p);
   float front=.038+.528*sqrt(t);
   float width=.013+.014*t+.00074*d;
   float x=(r-front)/width;
   float edge=exp(-x*x);
   float hollow=(x+1.731);
   float tail=exp(-hollow*hollow);
   float outward=x*2.177*edge-hollow*1.616*tail;
   float gain=strength*(1.-smoothstep(.0,.714,t));
   return vec3(p*(outward/max(r,.016)),.111*edge+.063*tail)*gain;
}
vec3 soleWaves(vec2 p,float d){
   if(wakeCount==0||d>9.)return vec3(.0);
   vec2 rel=p-eye.xz;
   rel.x-=round(rel.x/(229376.*hitSpan))*(229376.*hitSpan);
   vec3 q=vec3(.0);
   for(int j=0;j<${wetReach};j++){
     if(j>=wakeCount)break;
     vec4 heel=heelMark[j];
     vec2 dx=rel-heel.xy;
     if(dot(dx,dx)>.553)continue;
     vec4 toe=toeMark[j];
     float t=heel.z;
     float heelToToe=.061*(1.-toe.w*.8);
     vec3 a=bootRing(dx+.081*toe.xy,t,heel.w,d);
     vec3 b=bootRing(dx-.077*toe.xy,t-heelToToe,.867*heel.w,d);
     vec2 twist=vec2(-toe.y,toe.x)*toe.z;
     vec3 c=bootRing(dx-.108*toe.xy-.033*twist,t-.231,.473*heel.w,d);
     q+=a+b+c;
   }
   return q*(1.-smoothstep(3.7,9.,d));
}
`
