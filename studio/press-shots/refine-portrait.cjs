const fs=require('node:fs')
const f='studio/press-shots/gallery.html'
let s=fs.readFileSync(f,'utf-8')
const pair=(a,b)=>{if(!s.includes(a))throw Error(a);s=s.replace(a,b)}
pair('</main>\n<main id="tiles"',` <nav aria-label="Select screenshot" id="rail"></nav>
</main>
<main id="tiles"`)
pair('@media(prefers-reduced-motion',`
#rail{display:none}
@media(max-aspect-ratio:5/6) and (min-height:510px) {
 :root {--header:clamp(62px,8.5dvh,92px);--footer:clamp(86px,11dvh,115px);--art:100vw;--rail:calc(100vw - 10vw)}
 #wrapper{justify-content:start}
 #rail{display:grid;gap:9px;grid-template-columns:repeat(4,minmax(0,1fr));width:var(--rail);max-height:calc(100dvh - var(--header) - var(--footer) - 56.25vw);padding:5px 3px max(18px,env(safe-area-inset-bottom));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
 #rail::-webkit-scrollbar{display:none}
 #rail>button{display:block;width:100%;scroll-margin:6px}
 #rail img{display:block;width:100%;height:auto;aspect-ratio:16/9}
 #rail button[aria-current=true]{outline:1.5px solid var(--brass);outline-offset:2px}
 .still #rail{display:none}
}
@media(max-aspect-ratio:5/6) and (min-height:510px) and (max-width:740px){
 :root{--footer:142px}
 #rail{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
 #bar{height:var(--footer);padding:17px 0 18px;gap:9px}
 #save .labeltxt{display:inline;font-size:13px}
 #actions{margin-left:1px}
}
@media(prefers-reduced-motion`)
pair('function show(i,anim=true){',`
const rail=$('rail');
shots.forEach((s,i)=>{
 const b=d.createElement('button');b.type='button';
 b.setAttribute('aria-label','View '+s.title);
 b.onclick=()=>show(i)
 const im=new Image;
 im.alt='';im.loading='lazy';im.src=s.thumb;b.appendChild(im);rail.appendChild(b)
})
function show(i,anim=true){`)
pair(' if($(\'tiles\').childElementCount)',` Array.from(rail.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===n)));
 if(rail.clientHeight&&anim){
  const el=rail.children[n],span=el.getBoundingClientRect(),box=rail.getBoundingClientRect();
  if(span.bottom>box.bottom-4)rail.scrollTop+=span.bottom-box.bottom+9;
  else if(span.top<box.top+4)rail.scrollTop-=box.top-span.top+9;
 }
 if($('tiles').childElementCount)`)
pair("d.querySelector('header').inert=true;", "rail.inert=true;d.querySelector('header').inert=true;")
pair("d.querySelector('header').inert=false;", "rail.inert=false;d.querySelector('header').inert=false;")
pair(".zoom{overflow:hidden}",".zoom{overflow:hidden}.zoom #collapse{opacity:1!important}")
fs.writeFileSync(f,s)
