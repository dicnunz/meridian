import {audioFrames} from './table.js'
self.onmessage=()=>{
 const data=audioFrames()
 self.postMessage(data,data.map(x=>x.buffer))
}
