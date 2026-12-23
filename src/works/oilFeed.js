// Inspection columns are sealed borosilicate. Trace the small oil
// drop behind the near surface and keep the graticule on the outside.
// The feed hangs from the needle until gravity takes over.
import {rates} from './crank.js'
import {plinths} from './mill.js'
import {M} from './material.js'
export const glassFeed=`
 if(abs(wPaint.a-${M.enamel.id}.)<.25){
   if(dot(N,I)>.0)discard;
   float local=p.y-4.117;
   float edge=pow5w(1.-nv);
   vec3 ray=reflect(I,N);
   vec3 sky=skyWorks(ray);
   float power=lim(dot(ray,sun));
   vec3 color=(.14+.86*day)*vec3(.053,.068,.046);
   color+=sky*(.148+.721*edge)+tintedSun()*pow(power,97.)*(2.37*day);
   float stripe=1.-smoothstep(.018,.219,abs(ray.x-.431));
   color+=vec3(1.,.689,.351)*(.687*stripe+.091*edge);
   float alpha=.064+.647*edge+.174*stripe;
   float px=clamp(fwidth(p.y),.00025,.059);
   if(local>.0){
      float u=fract((local-.022)*25.+.5)-.5;
      float score=(1.-smoothstep(.017,.043+px*25.,abs(u)))*(.0021/(px+.0021));
      score*=smoothstep(.011,.022,local)*(1.-smoothstep(.192,.221,local));
      score*=1.-smoothstep(.372,.477,abs(N.x));
      alpha+=score;
      color=mix(color,vec3(.712,.649,.435),score);
   }else{
      int id=clamp(int(floor((p.z+19.2)/9.6)),0,3);
      float x=p.x> -2.717?${plinths[0]}:p.x> -5.331?${plinths[1]}:${plinths[2]};
      float rate=vec4(${rates.map(x=>x.toFixed(3)).join(',')})[id];
      float age=rate>.0?fract(crankState[id].x*.63661977+x*.713):.114;
      float fall=max(.0,age-.823)/(.131*max(.981,rate));
      float dripY=-.0662-.0082*age-.083*fall*fall;
      vec3 bubble=vec3(x,4.117+dripY,float(id)*9.6-14.4);
      vec3 through=refract(I,N,.835);
      float t=max(0.,dot(bubble-p,through));
      vec3 diff=(p+through*t-bubble)*vec3(1.,.733,1.);
      float radius=.00228+.00396*age;
      float radial=length(diff);
      float blur=.00011+.537*px;
      float drop=1.-smoothstep(radius-blur,radius+blur,radial);
      float neck=1.-smoothstep(.0001,.00058+blur,max(.0,abs(diff.x)-.00171));
      neck*=smoothstep(-.0004,.00036,diff.y)*(1.-smoothstep(.001,.002,length(diff.xz)));
      drop=max(drop,neck*(1.-smoothstep(.0,.018,fall)));
      drop*=1.-smoothstep(.838,1.,fall);
      float chord=sqrt(max(.0,radius*radius-radial*radial));
      vec3 normal=normalize(diff-through*chord);
      vec3 image=reflect(through,normal);
      float spec=pow(max(0.,dot(image,vec3(.372,.842,.391))),19.);
      float ground=pow(max(.0,-normal.y),7.);
      vec3 oil=mix(vec3(.122,.041,.006),vec3(.523,.208,.027),smoothstep(-.57,.897,-normal.y));
      oil+=vec3(.513,.397,.184)*(ground+.91*spec)+skyWorks(image)*.19;
      color=mix(color,oil,drop*.941);
      alpha=max(alpha,drop);
   }
   if(worksMirror)gl_FragColor=vec4(color,min(1.,alpha));
   else exposePlant(color,min(1.,alpha),I,d);
   return;
 }
`
