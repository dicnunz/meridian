// Orthographic proof against the final encoded bank and the actual
// longitudinal vertex table, measured alpha loss and mean pigmentation.
import {contours} from '../../../src/works/venation.js'
import {cuts,sheetWidth as W,sheetHeight as H} from './profile.mjs'
import {execFileSync} from 'node:child_process'
import {dir} from './read.mjs'
const file='assets/underleaf.webp'
const S=179,N=S*6,divisor=cuts+2
const tex=execFileSync('ffmpeg',['-v','error','-threads','2','-i',file,'-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:20<<20})
const frame=Buffer.alloc(3*N*N,34)
const clamp=x=>Math.max(0,Math.min(1,x))
for(let id=0;id<36;id++){
 const start=id*divisor*4,info=start+4*(cuts+1)
 const origin=contours[start+2],length=contours[start+cuts*4+2]-origin
 const stats=[0,0,0],p=6+(id%6)*S,q=6+Math.floor(id/6)*S
 let actual=0,lost=0
 const m=S-12
 for(let i=0;i<m;i++)for(let j=0;j<m;j++){
    const u=(i/m-.5)*1.18,v=clamp(1-j/m)
    const k=Math.min(cuts-1,Math.floor(v*cuts)),h=v*cuts-k
    const a=start+4*k
    const left=contours[a]+(contours[a+4]-contours[a])*h,right=contours[a+1]+(contours[a+5]-contours[a+1])*h
    const x=Math.floor(W*(contours[info]+u*contours[info+2])),y=Math.floor(H*(contours[info+1]+v*contours[info+3]))
    const edge=id<4?512:256
    const ox=id<4?512*id:(id-4)%8*256
    if(x<ox||x>=ox+edge)continue
    const ix=3*(x+W*y)
    if(u<left-.062||u>right+.062||tex[ix+3*W*H+2]<94)continue
    const pt=3*(p+i+N*(q+j))
    if(u<left||u>right){lost++;continue}
    actual++
    for(let c=0;c<3;c++){
      stats[c]+=tex[ix+c]
      frame[pt+c]=tex[ix+c]
    }
 }
 console.log(id,stats.map(v=>Math.round(v/actual)).join(' '),actual,Math.round(1e4*lost/(actual+lost))/100,origin.toFixed(2),length.toFixed(2))
}
execFileSync('ffmpeg',['-v','error','-threads','2','-y','-f','rawvideo','-pix_fmt','rgb24','-s',N+'x'+N,'-i','-','-q:v','1','-frames:v','1','-update','1',dir+'/proof.jpg'],{input:frame})
