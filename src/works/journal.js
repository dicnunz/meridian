// Reuse one canonical set of harmonic visibility coefficients on all
// four identical presses. Labels distinguish a moving journal from a
// similarly shaped stationary part. The paint may vary independently.
import * as T from 'three'
import {motionCodes} from './crank.js'
import {library} from '../archive.js'
let installed
const attributes=['underSky','firstLight','lastLight']
export function registerCurve(g,name,vertices,input){
 const kind=motionCodes.indexOf(name)
 if(kind<0||kind>5||input===false)return
 if(!input&&typeof journalData!=='undefined')input=installed??(installed=library(journalData))
 if(!input)return
 const header=new Uint32Array(input.buffer,input.byteOffset,8)
 const n=header[kind+2]
 if(header[0]!==3193614||vertices.length!==n*28||input.length!==32+12*header[1])
    throw Error('Rebuild journal illumination after changing '+name)
 let base=32
 for(let i=0;i<kind;i++)base+=header[2+i]*12
 const counts=new Int32Array(4)
 const film=new Uint8Array(12*4*n)
 const dst=new Uint32Array(film.buffer)
 const source=new Uint32Array(input.buffer,input.byteOffset+base,3*n)
 for(let i=0,j=0;i<vertices.length;i+=7){
    const station=Math.floor((vertices[i+6]+19.2)/9.6)
    const w=counts[station]++*3
    dst[j++]=source[w];dst[j++]=source[w+1];dst[j++]=source[w+2]
 }
 for(let c of counts)if(c!==n)throw Error('Unregistered journal '+name)
 const stream=new T.InterleavedBuffer(film,12)
 for(let i=0;i<3;i++)g.setAttribute(attributes[i],new T.InterleavedBufferAttribute(stream,4,i*4))
}
