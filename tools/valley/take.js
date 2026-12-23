// Timings are seconds, distance is in local station metres. The position
// track is an aim for a stick controller. It can lose a corner, meet a
// closed door or be blocked just as it can in normal play.
export const crossing={
  seconds:30,hour:16.11,start:3.731,fov:63,weather:0,
  light:[13.14,24.212],
  aim:[
    [0,-.1184,.054],[.782,-.131,.061],[1.989,-.456,.081],
    [3.143,-.776,.136],[4.423,-.943,.088],[5.877,-.331,.08],
    [6.704,-.196,-.115],[7.695,-1.096,-.138],[8.853,-1.431,-.166],
    [9.954,-.519,-.286],[10.845,-.486,.006],[11.986,-1.553,.141],
    [12.833,-1.61,-.077],[13.963,-1.157,-.099],[14.732,-.606,-.126],
    [15.617,-.19,-.048],[16.712,-.652,-.081],[17.817,-.901,-.185],
    [18.891,-.227,-.09],[19.719,.221,.012],[21.212,.107,-.082],
    [22.811,-.055,-.055],[24.357,-.036,.042],[25.865,-.068,.036],
    [27.227,.043,-.135],[28.362,.199,-.15],[29.28,.405,.13],[30,.563,.281]
  ],
  path:[
    [0,4.53,19.42],[1.6,4.427,17.46],[3.81,3.775,12.319],
    [5.56,3.561,6.646],[7.17,3.309,.927],[7.925,2.428,.064],
    [9.722,-1.668,.012],[11.36,-6.751,.008],[13.21,-11.831,.004],
    [14.19,-13.524,-.118],[14.943,-13.692,-.646],
    [16.76,-13.606,-4.151],[18.125,-13.488,-6.386],[20.6,-13.436,-12.391],
    [22.49,-13.671,-18.681],[23.986,-14.406,-22.716],[25.214,-14.426,-25.631],
    [26.98,-14.453,-28.259],[28.19,-14.757,-29.284],[30,-14.848,-30.846]
  ]
}

// At the second engine the admission valve is actually within arm's
// reach. Approach from the right. Leave a moment to watch the spindle
// wind shut, then follow the needles as pressure falls.
export const second={
  ...crossing,
  use:[[9.675,'Stop pump',1]],
  light:[14.18,24.836],
  path:[
    [0,4.53,19.42],[1.391,4.422,17.46],[3.487,3.769,12.319],
    [5.341,3.561,6.646],[6.88,3.309,.927],[7.724,2.31,.064],
    [8.621,.102,.012],[9.475,-1.724,-.104],[10.403,-1.976,-.204],
    [11.177,-2.169,-.225],[11.706,-2.784,-.197],[12.95,-6.492,-.016],
    [14.633,-11.828,.004],[15.526,-13.524,-.129],[16.203,-13.699,-.646],
    [17.886,-13.606,-4.151],[19.089,-13.488,-6.386],[21.483,-13.436,-12.391],
    [23.301,-13.671,-18.681],[24.73,-14.406,-22.716],[25.781,-14.426,-25.631],
    [27.066,-14.453,-28.259],[28.145,-14.757,-29.284],[30,-14.848,-30.846]
  ],
  aim:[
   [0,-.1184,.054],[.682,-.131,.061],[1.859,-.456,.081],
   [2.816,-.734,.137],[3.937,-.955,.141],[5.541,-.324,-.017],
   [6.476,-.238,-.143],[7.362,-.969,-.18],[8.187,-1.106,-.287],
   [9.12,-.758,-.071],[9.729,-.474,-.347],[10.758,-.294,-.229],
   [11.442,-.156,.029],[11.936,-.101,.019],
   [13.211,-1.436,.108],[14.042,-1.616,-.072],[15.129,-1.1,-.119],
   [15.834,-.501,-.109],[16.723,-.219,-.052],[18.1,-.694,-.131],
   [18.948,-.967,-.194],[20.102,-.177,-.111],[21.096,.466,-.017],
   [21.853,.739,.042],[22.933,-.047,-.011],[24.184,-.337,-.052],
   [25.522,-.038,.018],[26.683,-.108,-.049],[27.847,.075,-.067],
   [29.278,.446,.18],[30,.576,.287]
  ]
}

export const handle={
  ...second,
  grab:true,use:[[9.9,'Stop pump',1]],
  path:[
    ...second.path.slice(0,6),[8.517,-.101,-.166],
    [9.289,-2.147,-.669],[9.696,-2.576,-.817],[10.5,-2.602,-.82],
    [11.431,-2.617,-.817],[11.903,-2.769,-.734],[12.635,-4.82,-.087],
    [13.412,-7.685,-.006],[14.634,-11.828,.004],...second.path.slice(13)
  ],
  aim:[
    ...second.aim.slice(0,9),
    [9.092,-.729,-.142],[9.564,.043,-.42],
    [9.973,.319,-.673],[10.344,.402,-.741],
    [10.926,.37,-.689],[11.403,.327,-.62],
    [11.991,.258,-.047],[12.307,.246,-.005],
    [13.489,-1.35,.114],[14.152,-1.616,-.072],
    ...second.aim.slice(16)
  ]
}

// Anticipate the turn to the instruments a fraction earlier. Filter
// only the intended stick motion, leaving the foot and eye free to
// respond to a step, a wall or the valve handle in the actual game.
export const waterworks={
  ...handle,glance:.08333333333,
  aim:handle.aim.map(row=>({
    9.092:[8.938,-.817,-.159],9.564:[9.566,.026,-.427],
    12.307:[12.258,.238,-.005],13.489:[13.548,-1.345,.114]
  }[row[0]]||row))
}
function easeLook(samples,sigma,seconds){
 const raw=track(samples)
 if(!sigma)return raw
 const taps=Array.from({length:49},(_,i)=>[(i-24)*sigma/10,Math.exp(-.5*((i-24)/10)**2)])
 return t=>{
   let x=0,y=0,s=0
   for(let [shift,w] of taps){
     let [a,b]=raw(Math.max(0,Math.min(seconds,t+shift)))
     x+=w*a
     y+=w*b
     s+=w
   }
   return [x/s,y/s]
 }
}

// Monotone Hermite interpolant for movement intentions and eye turns.
// Avoid cutting a corner through a column as a cubic cardinal spline can.
export function track(samples){
 const rows=samples.length,cols=samples[0].length
 const span=i=>samples[i+1][0]-samples[i][0]
 const slope=(i,j)=>(samples[i+1][j]-samples[i][j])/span(i)
 const tangent=samples.map((a,i)=>a.map((x,j)=>{
   if(!i||i===rows-1)return 0
   const p=slope(i-1,j),q=slope(i,j)
   if(p*q<=0)return 0
   const h=span(i),k=span(i-1),l=2*h+k,r=h+2*k
   return (l+r)/(l/p+r/q)
 }))
 return t=>{
   const i=Math.max(0,Math.min(rows-2,samples.findLastIndex(a=>a[0]<=t)))
   const h=span(i),u=Math.min(1,Math.max(0,(t-samples[i][0])/h)),v=1-u
   const a=v*v*(1+2*u),b=u*u*(1+2*v),c=u*v*v*h,d=-v*u*u*h
   const value=[]
   for(let j=1;j<cols;j++)value.push(a*samples[i][j]+b*samples[i+1][j]+c*tangent[i][j]+d*tangent[i+1][j])
   return value
 }
}

export function instructions(plan,rate){
 const steps=Math.round(plan.seconds*rate)
 const path=track(plan.path),aim=easeLook(plan.aim,plan.glance,plan.seconds)
 const list=[]
 for(let k=0;k<=steps;k++){
   const t=k/rate
   const [x,z]=path(t),[a,b]=path(t+.029),[c,d]=path(t-.029)
   const [yaw,pitch]=aim(t)
   list.push([x,z,(a-c)/.058,(b-d)/.058,yaw,pitch])
 }
 return list
}
