const HOUR=7.728, diveIn=343, back=616
const {sin,cos,PI,hypot}=Math
export const scene={
 name:"falls",title:"Over Juniper Falls",url:"site=12",width:2496,duration:14.25,fps:60,cuts:[],preroll:.624,
 samples:[0,.58,1.3,1.84,2.32,2.72,3.01,3.33,3.68,4.16,4.53,4.92,5.17,5.41,5.58,5.68,5.74,6.04,6.64,7.29,8.02,8.66,9.16,9.91,10.18,10.31,10.54,10.83,11.26,11.72,12.42,13.12,13.77,14.22],
 setup(){
   keys.clear();if(p.pastime||p.derby)tap('x')
   p.now=64.375
   seek(12,{x:458.11,z:-25912.316,alt:0,yaw:0,pitch:.037})
   tick(44);hold('w');tick(13)
   light(HOUR,0,69)
   if(!p.wet||p.mode!=='walk')throw Error('Above the falls')
   return [state(),p.wet]
 },
 control(i,t,dt){
    p.yaw=-.282+.284*ramp(0,2.16,t)+.046*sin(PI*ease(3,5.88,t))+3.073*ramp(6.843,10.694,t)+.242*ramp(10.67,13.14,t)-.191*ramp(12.48,14.88,t)
    p.pitch=.087-.24*ramp(.075,2.71,t)-.82*ramp(2.5,4.46,t)+.457*ramp(4.32,5.565,t)+.632*ramp(5.792,7.594,t)+.688*ramp(7.79,9.56,t)-.449*ramp(9.263,10.288,t)+.152*ramp(10.346,11.483,t)-.231*ramp(11.467,14.456,t)
    s.fov=65.2+9.3*ramp(.51,4.51,t)-5.787*ramp(4.51,6.985,t)+7.16*ramp(7.1,10.17,t)-11.22*ramp(11.117,14.693,t)
    hold('w',i<478)
    hold('ShiftLeft',i>=diveIn&&i<610)
    hold('a',i>=469&&i<559)
    hold('e',!!p.dive&&i>=564&&p.y< -1.007);hold('s',i>=651)
    if(i===diveIn){
      if(!(p.splash&&p.wet))throw Error('Splash '+[p.splash,state()])
      tap('u')
      if(!p.dive||Math.hypot(p.x-458,p.z+25940)>3.2)throw Error('Dive')
    }
    if(i===back){
      if(!p.dive)throw Error('Went high')
      if(p.y<-.69)throw Error('Depth '+p.y)
      tap('u')
    }
    if(i)move(dt)
    if(i===202&&!p.spill)throw Error('Crest')
    if(i===755&&(!p.wet||p.dive||p.y<.5))throw Error('Not on the surface')
    return [+(p.x-458).toFixed(3),+p.y.toFixed(3),+(p.z+25922).toFixed(3),p.spill?1:0,p.dive?1:0,p.splash?+(p.now-p.splash).toFixed(2):null]
 }
}
