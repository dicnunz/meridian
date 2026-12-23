import {pressLenses} from './lenses.js'
import {dressStone} from './arris.js'
import {forge} from './forge.js'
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
  if(part.spin)pressLenses(part)
  parcelSections(part)
  const {name,indices,options}=part
  const streams=options.leaf?{data:part.data}:forge(part)
  dressStone(streams,options)
  parts.push({name,indices,...streams,options})
  for(const view of [indices,streams.data,streams.ink,streams.facing]){
    if(!view)continue
    buffers.push(view.buffer)
    bytes+=view.byteLength
  }
 }
 return {parts,buffers,bytes}
}
