// A fixed section of the shore heightfield belongs to the offline solve.
// Between the two grid crossings and the apron edge the terrain is
// bilinear. Verify against the actual height map in valley/forecourt.
import {apron} from './bounds.js'
const {west,east,bottom}=apron
const westLip=.15502107338187138,eastLip=-.44540151127457545
export const split=7.019423636569236
const low=-.489659
export const endLine=50.43
export function rampElevation(x,z){
 const h=x<split?westLip+(low-westLip)*(x-west)/(split-west):
                   low+(eastLip-low)*(x-split)/(east-split)
 return h*(z-bottom)/(endLine-bottom)
}
export const sideBollards=[-19.628,14.864].flatMap(x=>[42.848,48.957].map(z=>[x,z]))
export function edgeContact(x,z,r){
 if(z<40-r||z>51+r)return false
 if((Math.abs(x-west-.142)<.147+r||Math.abs(x-east+.142)<.147+r)&&z>40.342-r&&z<50.343+r)return true
 for(let [u,v] of sideBollards)if((x-u)**2+(z-v)**2<(.182+r)**2)return true
 return false
}
