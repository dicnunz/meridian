// Two live performances. Beat, key (1-based), pressure. Time is
// quantized only to the 60 Hz visual step. Native attack and decay.
const songs=[
 [[0,1,.78],[.56,4,.59],[1,6,.84],[2,5,.72],[2.76,4,.49],[3,3,.63],
 [4,1,.76],[4.52,4,.52],[5,6,.76],[5.52,7,.54],[5.76,8,.53],[6.05,6,.87],[7.23,4,.51],[7.51,3,.53],
 [8,5,.79],[9,1,.71],[9.77,2,.48],[10,3,.63],[10.5,4,.67],[11,5,.72],[11.5,6,.55],
 [12,7,.85],[13.03,5,.59],[13.52,4,.64],[14,2,.67],[15.02,4,.46],[15.78,7,.54],[16,6,.96],[16.04,1,.7]],
 [[0,1,.86],[.53,4,.46],[.78,6,.84],[1.54,5,.51],[2.02,3,.73],[2.52,4,.47],[2.77,5,.56],[3.53,2,.64],
 [4,1,.87],[4.75,4,.45],[5,6,.73],[5.5,7,.46],[5.76,8,.56],[6.5,6,.77],[7.27,5,.52],[7.5,3,.42],
 [8,2,.83],[8.54,4,.57],[8.77,7,.79],[9.5,6,.52],[10,5,.64],[10.5,4,.42],[10.75,2,.52],[11.52,4,.56],
 [12,1,.8],[12.75,4,.47],[13,2,.81],[13.78,1,.58],[14,6,.87],[14.75,5,.55],[15.5,4,.59],[16,6,.77],[16.03,1,.74]]
]
export function concertScene(id=0){
 const name=id?'moons':'fluke'
 const cards=[[[0,3],[225,0],[450,1],[675,2]],[[0,2],[180,3],[360,1],[540,0]]][id]
 const beat=id?.75:.9375
 let cursor=0,view=0
 return {name, title:id?'Sea of Moons':'Whales Over Victory Arch',url:'visit='+name,fps:60,width:2304,duration:id?14.5:17.75,
  cuts:cards.slice(1).map(([i])=>i/60),preroll:0,
  samples:[0,.57,1.46,2.85,3.98,4,4.63,5.55,6.61,7.98,8,8.93,10.72,11.91,12,12.93,14.66,15.84,16.2,17.36,18.5,19.25].map(x=>x*beat),
  setup(){
   keys.clear(); if(p.pastime)tap('x')
   p.now=id?15.78:20.84
   c.landAtActivity({code:id?'D29':'D28',key:name,hour:20.5})
   p.zoom=1;light(20.5,0,64)
   draw();tap('x')
   if(p.pastime?.concert?.id!==id)throw Error('No organ')
   if(p.pastime.concert.theme)tap('m')
   tap('h')
   cursor=view=0
   return [state(),p.pastime.concert.start]
  },
  control(i,t,dt){
   const a=p.pastime.concert
   if(i)move(dt)
   const card=cards.find(x=>x[0]===i)
   if(card)while(view!==card[1]){tap('v');view=(view+1)%4}
   const chart=songs[id]
   while(cursor<chart.length&&Math.round(chart[cursor][0]*beat*60)<=i){
     const [_,num,weight]=chart[cursor++]
     a.strike(num-1,weight)
   }
   if(Math.abs(a.elapsed-t)>.035||a.theme||a.stopped) throw Error('Concert mismatch: '+a.elapsed+' vs '+t)
   return [view,cursor,+a.time.toFixed(4),!!a.play]
  }
 }
}
