export const scene={
 name:'bat',title:'Out of Larkspur',url:'visit=bat',duration:10.15,fps:60,width:2304,cuts:[8.2666667],preroll:.624,
 mask:'#hud > :not(#ballHud), #derbyExit, #followBall, #scoreStrip, #swing {display:none!important} #hitting:has(#timing:not([hidden])) #shotNote {display:none!important}',
 samples:[0,.65,1.35,1.96,2.63,2.74,2.83,2.92,3.02,3.45,4.03,5,5.75,6.61,7.34,7.8,7.95,8.07,8.19,8.26,8.28,8.65,9,10.09],
 setup(){
  keys.clear(); if(p.pastime)tap('x')
  if(p.derby)tap('x')
  p.now=36.56;seek(11)
  light(17.16,0,61)
  draw();tap('x')
  if(!p.derby)throw Error('Missing park')
  if(!p.derby.follow)tap('c')
  tick(75)
  return [state(),detail(p.derby)]
 },
 control(i,t,dt){
  hold('a',i>=6&&i<9)
  hold('w',i>=22&&i<44)
  if(i===496)tap('c')
  if(i)move(dt)
  if(i===165)tap('Space')
  const a=p.derby
  t+=1.25
  s.fov=i>=496 ? 58-9*ease(9.34,11.64,t) : 61-15*ramp(4.96,6.694,t)+22*ramp(7.74,9.778,t)
  if(i>=545&&!(a.homers===1&&a.hit?.board))throw Error('No hit')
  return [a.stage,a.follow,+a.aim.toFixed(2),Math.round(a.arc),Math.round(a.distance*10)/10,+a.ball.y.toFixed(2),!!a.hit?.board,a.homers,a.result]
 }
}
