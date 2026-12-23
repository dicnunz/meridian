import { M } from './material.js'
// Typography sheet in pixels from the top left of the master. Printed
// plates use real planar surfaces, so their bevels and bolts cast shadows.
export const legend={
 header:[0,0,2752,448],office:[2752,0,1344,448],
 seal:[0,448,2048,768],
 pump1:[2048,448,1024,384],pump2:[3072,448,1024,384],
 pump3:[2048,832,1024,384],pump4:[3072,832,1024,384],
 plan:[0,1216,1776,1120],service:[1776,1216,1168,1120],schedule:[2944,1216,1152,1120],
 dial0:[0,2336,512,512],dial1:[512,2336,512,512],dial2:[1024,2336,512,512],
 dial3:[1536,2336,512,512],clock:[2048,2336,1024,1024],
 // The square corners lie outside the actual clock face. They carry
 // four high-contrast machine and maintenance plaques.
 swl:[2052,2340,140,140],danger:[2928,2340,140,140],
 oil:[2052,3216,140,140],water:[2928,3216,140,140],
 tag:[3072,2336,1024,512],warning:[3072,2848,1024,512],
 gallery:[0,2848,1024,256],exhaust:[1024,2848,1024,256],
 workshop:[0,3104,1024,256],
 dial5:[1024,3104,256,256],dial6:[1280,3104,256,256],dial7:[1536,3104,256,256],
 outfall:[0,3360,1152,352],exit:[1152,3360,768,352],
 high:[1920,3360,1024,352],phone:[2944,3360,1152,352],
 historic:[0,3712,1488,384],name:[1488,3712,1328,384],closed:[2816,3712,1280,384]
}
for(let i=0;i<6;i++)legend['feed'+i]=[1814,3106+i*42,212,42]
// Keep over 11 pixels of space to the circular instrument face. These
// labels use only the four square offcuts in the corners of each sheet.
for(let s=0;s<16;s++){
 const i=s>>2,u=s&1,v=s&2
 const name=s<10?'number'+((s+1)%10):(s===10?'exchange':'stock'+(s-11))
 legend[name]=[i*512+(u?445:3),2336+(v?445:3),64,64]
}
export const plateUV=(name,pad=3.0)=>{
 const [x,y,w,h]=legend[name]
 const u=(x+pad)/4096,v=1-(y+pad)/4096
 const r=(x+w-pad)/4096,b=1-(y+h-pad)/4096
 return [[u,b],[r,b],[r,v],[u,v]]
}
export function stamp(g,p,horizontal,vertical,name){
 g.plane(p,horizontal,vertical,M.chart,plateUV(name))
}
