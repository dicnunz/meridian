export const scene={
 name:'basil',title:'Good Boy, Basil',url:'visit=dog',fps:60,width:2080,duration:16.5,preroll:.56,
 cuts:[],samples:[0,.5,1,1.31,1.55,2.13,2.54,2.87,3.0667,3.3,3.67,4.2,4.9,5.31,6.23,7.45,8.2,8.91,9.65,10.75,11.85,12.8,13.51,14.23,15.55,16.46],
 setup(){
   keys.clear()
   if(p.pastime)tap('x')
   p.now=52
   c.landAtActivity({key:'dog',code:'D24',hour:16.1})
   light(16.04,0,62)
   draw()
   tap('x')
   if(!p.pastime?.fetch)throw Error('Could not meet Basil')
   tick(44)
   if(!p.pastime.fetch.loft)tap('l')
   return [state(),p.pastime.fetch.d.name]
 },
 control(i,t,dt){
   if(i)move(dt)
   const m=p.pastime.fetch
   if(i===25)event('Space',true)
   if(i===59)event('Space',false)
   if(i===440)tap('r')
   if(i===647)tap('g')
   if(i===810)tap('p')
   if(i===208&&!(m.early&&m.phase==='back'))throw Error('Missed catch')
   if(i===529&&m.phase!=='paw'||i===699&&m.phase!=='treat'||i===876&&m.phase!=='pet')throw Error('Missed command at '+i)
   if(i===968&&m.returns!==1)throw Error('Check ball')
   return [m.phase,m.returns,m.early,Math.round(m.flight*100),Math.round(m.range*100),m.d.name]
 }
}
