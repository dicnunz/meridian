import {floor} from '../land.js'
import {inBorough} from '../bell/survey.js'
import {streetBlocked} from '../borough/space.js'
import {walkCompanion} from './trail.js'

// Keep game actors and their closures out of the player's saved data.
const walks=new WeakMap()

export function takeAlong(p,s,d) {
  const route=walkCompanion(d,p,floor,streetBlocked,s.wait)
  walks.set(p,{s,d:route.d,route,last:p.now})
}

export function walkingDog(p,t) {
  const walk=walks.get(p)
  if(!walk)return null
  if(p.mode!=='walk'||p.pastime||p.deck||p.wet||p.lift||p.streetcar||
      p.tram||p.match||p.derby||p.pod||p.dive||!inBorough(p.x,p.z)) {
    walks.delete(p)
    return null
  }
  const now=p.now??t
  if(walk.last!==undefined&&now>walk.last)walk.route.advance(p,now-walk.last)
  walk.last=now
  if(walk.route.done){
    walks.delete(p)
    return null
  }
  return walk
}

// Placed last in the local action list, so a shop, a game or a tram always wins.
export function walkAction(p){
  const walk=walks.get(p)
  if(!walk||walk.route.returning)return null
  const name=walk.d.name
  return {
    label:'Send '+name+' home',
    use(){
      const metres=Math.round(walk.route.metres)
      walk.route.dismiss()
      return name+' is heading back to '+walk.s.plot.name+'.'+
        (metres>=10?'  You walked '+(metres>=1000?(metres/1000).toFixed(2)+' km':metres+' m')+' together.':'')
    }
  }
}
