import {parcelSections} from './partition.js'
import {windowGroups} from './sight.js'
import {library} from '../archive.js'
import {stockRoom} from './locker.js'
import {verdure} from './growth.js'
import {construct} from './design.js'
import {sheet} from './sheet.js'
import {parcelLight} from './charts.js'
// Keep curve tessellation and light-chart layout off the playback thread.
export function constructPlant(packet){
 if(!packet)throw Error('Missing plant inventory')
 const bytesIn=packet instanceof Uint16Array?packet:new Uint16Array(library(packet).buffer)
 const geometry=construct().concat(stockRoom(bytesIn))
 const data=parcelLight(geometry,sheet.size,sheet.density)
 const matches=['rows','faces','area'].every(k=>data[k]===sheet[k])
 if(!matches)throw Error('Rebuild Haven irradiance before using the edited drawings')
 const parts=[],buffers=[]
 let bytes=0
 for(let part of windowGroups(verdure(geometry))){
  parcelSections(part)
  const {name,indices,data,options}=part
  parts.push({name,indices,data,options})
  buffers.push(data.buffer)
  if(indices)buffers.push(indices.buffer)
  bytes+=data.byteLength+(indices?.byteLength||0)
 }
 return {parts,buffers,bytes}
}
