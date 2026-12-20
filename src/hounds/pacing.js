// Frame pacing for the optional grass layer. The only things it can change
// are the vegetation radius and the milling time for the next few cells.
const {abs,ceil,max,min}=Math
export function meadowPace(){
  let previous,window=0,count=0,miss=0,stall=0,weight=0
  let low=Infinity,high=0,cap=1000/60,stable=0
  let current=1,goal=1,relief=0,penalty=0,cooldown=0
  let coarse=null,near=false,fastBaseline=false
  let budget=.68,frames=0,changes=0,settle=0,probe=0
  function reset(){
    window=count=miss=stall=weight=high=0
    low=Infinity
  }
  function observe(ms,isCoarse,relevant=true){
    const dt=ms-previous
    if(coarse!==isCoarse){
      coarse=isCoarse
      current=goal=coarse?.683:1
      relief=penalty=cooldown=stable=0
      fastBaseline=false
      settle=probe=0
      cap=1000/60
      budget=coarse?.46:.68
      reset()
    }
    if(!Number.isFinite(dt)||dt>360||dt<0){
      previous=ms
      reset()
      return
    }
    if(dt<3.2)return // reflection or auxiliary camera in the same animation frame
    previous=ms
    ++frames
    const delta=min(dt,85)
    if(near!==relevant){
      near=relevant
      reset()
      penalty=relief=0
    }
    const maxScale=coarse?.683:1
    const minScale=coarse?.339:.425
    const target=cap*1.14
    low=min(low,dt);high=max(high,dt)
    weight+=min(dt,3*cap)
    if(dt>target)miss++
    if(dt>1.78*cap)stall++
    count++
    window+=delta
    cooldown=max(0,cooldown-delta)
    settle=max(0,settle-delta)
    probe=max(0,probe-delta)
    if(window>=550&&count>=7){
      const avg=weight/count,spread=high-low
      if(avg<17.9&&miss/count<.12)fastBaseline=true
      const cadence=(!near||!fastBaseline&&changes===0)&&[20,25,1000/30,1000/24].find(t=>abs(t-avg)<.65)
      // A deliberately capped display is different from a stream of missed
      // deadlines. Learn it outside the expensive close view whenever possible.
      if(cadence&&spread<1.33){
        stable+=window
        if(stable>(near?1520:870)){
          cap=cadence
          fastBaseline=false
        }
      }else {
        stable=0
        if(low<cap*.88)cap=1000/60
      }
      if(near){
        const slow=avg>cap*1.16||miss/count>.20||stall/count>.108
        const overloaded=avg>cap*1.66||stall/count>.49
        const clean=avg<cap*1.047&&miss/count<.053&&stall===0
        if(stable>0&&cadence&&spread<1.33){
          penalty=0
          if(stable>2200)relief+=window
        }else if(slow){
          relief=0
          penalty+=window
          if((overloaded||penalty>=1020)&&settle===0){
            const next=max(minScale,goal-(probe>0?.069:overloaded?.182:.097))
            if(next!==goal)changes++
            goal=next
            cooldown=probe>0?16600:overloaded?6600:4800
            settle=790
            probe=0
            penalty=0
          }
        }else{
          penalty=max(0,penalty-2*window)
          relief=clean?relief+window:0
        }
        if(relief>=3150&&cooldown===0){
          const next=min(maxScale,goal+.062)
          if(next!==goal)changes++
          goal=next
          relief=0
          cooldown=3100
          probe=2300
        }
      }else{
        goal=min(maxScale,goal+.04)
      }
      reset()
    }
    // A slowly moving cutoff lets stems shrink back into the ground. The
    // upload radius is rounded outward, never inward past an active stem.
    current+=max(-delta*.00031,min(delta*.000071,goal-current))
    budget=(coarse?.46:.68)*max(.42,current/maxScale)
    if(dt>2.15*cap)budget*=.46
  }
  return {
    observe,
    get scale(){return current},
    get bank(){return min(1,ceil(current*16)/16)},
    get budget(){return budget},
    get target(){return cap},
    get changes(){return changes},
    get frames(){return frames}
  }
}
