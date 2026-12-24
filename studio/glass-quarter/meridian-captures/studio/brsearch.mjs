export default async function(st,base='0',n='20'){
const data=await st.ev(([base,n])=>{
 const score=[]
 const T=c.motorway.traffic
 for(let a=+base;a<+base+(+n);a++){
   const seed=.02+6.922731*a
   T.reset()
   brTry(seed)
   const swaps=[.382,2.67,9.18,11.88,14.68]
   const out=[],crossed=new Map()
   const times=[],moved=[]
   let slow=62,peak=0,end=0,passes=0,risk=0,brake=0,density=0
   tick(60*17.5,1/60,(t,i)=>{
    hold('w');hold('ShiftLeft');hold('a',swaps.some((v,j)=>(j<2||j===4)&&v<=t&&t<v+.17));hold('d',swaps.some((v,j)=>j>=2&&j<4&&v<=t&&t<v+.17))
    const lane=p.assist?.lane??2
    if(lane!==moved.at(-1)) moved.push(lane)
    if(t>8)slow=Math.min(slow,p.v)
    end=p.v;peak=Math.max(peak,p.v)
    if(p.braking)brake++
    if(!(i%4))for(let j of T.local.near){
     if(!j.same||j.car.dir!==1||Math.abs(j.gap)>45)continue
     if(Math.abs(j.gap)<8&&Math.abs(j.lateral)<2.12)risk++
     const id=j.car.uid
     const prev=crossed.get(id)
     if(prev<0&&j.gap>=0&&Math.abs(j.lateral)<5.73){passes++;times.push(+t.toFixed(2))}
     if(prev>0&&j.gap<=0&&Math.abs(j.lateral)<5.73){passes--;times.push(-t.toFixed(2))}
     crossed.set(id,j.gap)
     if(j.gap<0&&j.gap>-32)density++
    }
   })
   score.push({seed:+seed.toFixed(5),s:Math.round(peak+end+slow+passes*16+moved.length*4-brake*.115-risk*18+density*.046),pass:times,run:moved.join(''),peak:Math.round(peak*3.6),slow:Math.round(slow*3.6),end:Math.round(end*3.6),risk,brake,density})
 }
 keys.clear()
 return score.sort((a,b)=>b.s-a.s)
},[base,n])
console.log(JSON.stringify(data.slice(0,7)))
}
