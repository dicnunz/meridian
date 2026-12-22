// A compact set of engraving tools, shared by the hall ceramic and the
// letterpress prints hanging in the service rooms. Distances are measured
// in pixels on the untrimmed master sheet.
import {pseudo} from '../../src/works/casting.js'
export function drawing(layout,seed){
 const random=pseudo(seed)
 let source=''
 const add=s=>{source+=s}
 const rgb=(arg)=>arg?arg[0]==='#'||arg.includes('(')?arg:'#'+arg:'none'
 const path=(d,fill,stroke,w=1,extra='')=>add('<path d="'+d+'" fill="'+rgb(fill)+'" stroke="'+rgb(stroke)+'" stroke-width="'+w+'" '+extra+'/>')
 const line=(d,s,w=1,extra)=>path(d,null,s,w,extra)
 const rect=(x,y,a,b,c,stroke,w=1,rx=0)=>add('<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" fill="'+rgb(c)+'" stroke="'+rgb(stroke)+'" stroke-width="'+w+'" rx="'+rx+'"/>')
 const disk=(x,y,r,c,stroke,w=1)=>add('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+rgb(c)+'" stroke="'+rgb(stroke)+'" stroke-width="'+w+'"/>')
 const place=(x,y,degrees=0,s=1,t=s,attrs='')=>add('<g transform="translate('+x+','+y+') rotate('+degrees+') scale('+s+','+t+')" '+attrs+'>')
 const end=()=>add('</g>')
 const title=(x,y,size,msg,col,font='Nimbus Sans Narrow',weight='bold',spacing=0,attrs='')=>{
    add('<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+rgb(col)+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" letter-spacing="'+spacing+'" '+attrs+'>'+msg.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</text>')
 }
 const draw=(slot,stock,paint)=>{
   const [x,y,w,h]=layout[slot]
   add('<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" overflow="hidden">')
   rect(0,0,w,h,stock)
   paint(w,h)
   add('</svg>')
 }
 const output=(px,h=px)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+px+' '+h+'" width="'+px+'" height="'+h+'" stroke-linejoin="round" stroke-linecap="round">'+source+'</svg>'
 const pick=a=>a[Math.floor(random()*a.length)]
 return {random,pick,add,path,line,disk,rect,place,end,title,draw,output}
}
