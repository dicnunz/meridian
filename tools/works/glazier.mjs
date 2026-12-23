// Rose over the head of the lake. Design units are centimetres. Rays
// and true came align with the twenty-four survey hours in mason.js.
// Cut the long pieces into lengths a glazier could actually handle.
import {drawing} from './drawing.mjs'
import {writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
function wheel(p){
 const {add,disk,path,line,place,end,random,pick}=p
 const lead='172129',iron='222934'
 const honey=['eead4a','e79435','fcc561','cf7633','ffd788']
 const milk=['faffef','fdf6d9','ecfeff','f1f1d5','fff2cb','ecf7ed','fffde5']
 const calcedony=['69c4b6','409d9f','9ed0cb','4c9194','448693','418893']
 const blue=['285470','337886','3b607b','577993','245273']
 const peach=['df7450','ba4d32','aa4231','ec8258','ac503d']
 const clear=['d3f4f8','abdedf','b5d5e3','d7eceb','e9f3dd']
 const glass=(d,color,w=1.34)=>path(d,Array.isArray(color)?pick(color):color,lead,w)
 const pin=(x,y,r,c,w=1.18)=>disk(x,y,r,Array.isArray(c)?pick(c):c,iron,w)
 const addMoon=(x,y,r,c)=>{
   pin(x,y,r,c,1.61)
   line('M'+(x-.62*r)+' '+(y+.31*r)+'q'+(-.21*r)+' '+(-.71*r)+' '+(.87*r)+' '+(-.98*r),'fffad3',.95,'opacity=".78"')
   line('M'+(x-.31*r)+' '+(y+.7*r)+'q'+(.77*r)+' '+(.18*r)+' '+(1.02*r)+' '+(-.81*r),lead,1.23,'opacity=".54"')
 }
 place(480,480,0,960/824)
 pin(0,0,408,'374e52',2.8)
 pin(0,0,390,'dfb059',1.71)
 pin(0,0,383,'226480',2.41)
 pin(0,0,370,'d7833a',1.81)
 pin(0,0,363,'dfe1be',1.64)
 pin(0,0,308,'6bbed1',1.94)
 pin(0,0,295,'ddb24a',1.31)
 pin(0,0,286.5,'abc7cc',2.37)
 pin(0,0,202.3,'366077',1.8)
 pin(0,0,132,'fcca68',2.5)
 for(let i=0;i<24;i++){
   const gold=i%2===0
   const cut=i%3===0
   const card=i%6===0
   place(0,0,i*15+7.5)
   // Outer watch, each boss with two side lights.
   glass('M-49.9,-379.8 Q-25,-388 0,-383.3 L0,-374 Q-29,-367 -49,-370.4 Z',gold?honey:calcedony)
   glass('M49.9,-379.8 Q25,-388 0,-383.3 L0,-374 Q29,-367 49,-370.4 Z',gold?honey:calcedony)
   glass('M-50,-372 Q-35,-360 -43,-352 Q-25,-362 -27,-370 Q-41,-385 -50,-372Z',peach)
   glass('M0,-384L12,-373L0,-362L-12,-373Z',card?milk:gold?calcedony:honey)
   glass('M-47.2,-359 Q0,-366.5 47.2,-359 L40.9,-310.9 Q0,-317.35 -40.9,-310.9Z',i%2?calcedony:clear)
   for(const sign of [-1,1]){
      place(0,0,0,sign,1)
      glass('M1,-361 C14,-356 17,-338 38,-339 Q44,-343 46.9,-359 Q19,-365 1,-361Z',gold?calcedony:blue)
      glass('M2,-360 Q17,-352 25,-338 C31,-329 42,-337 43,-329 Q22,-328 13,-316 Q13,-335 2,-360Z',milk)
      glass('M0,-315 Q29,-310 41,-325 L40,-310 Q21,-309 0,-308Z',gold?calcedony:blue)
      glass('M-2,-339 L21,-337 Q13,-316 0,-314Z',honey,.87)
      glass('M41,-343 C30,-336 24,-347 30,-351 Q40,-355 41,-343Z',gold?peach:honey,1.16)
      end()
   }
   addMoon(0,-338.6,20.3,gold?honey:peach)
   if(i%2){
      glass('M0,-358 Q3,-342 17,-338.5 Q3,-337 0,-320 Q-2,-334 -17,-338.5 Q-3,-343 0,-358 Z',honey,.96)
      addMoon(0,-338.6,6.79,milk)
   }
   // Reed and feather lancets, returning through a curved jewel.
   const sky=card?clear:cut?milk:gold?clear:milk
   glass('M-39.7,-301 Q1,-305 39.7,-301 L37.7,-287 Q1,-290 -37.7,-287Z',gold?honey:milk)
   glass('M-37.1,-282.7 Q0,-289.9 37.1,-282.7 L26.2,-199.1 Q0,-203.2 -26.2,-199.1Z',sky)
   for(const sign of [-1,1]){
      place(0,0,0,sign,1)
      glass('M36.9,-282 Q16,-277 19,-255 Q24,-239 10,-225 Q24,-230 32,-251Z',gold?calcedony:clear)
      glass('M36.9,-282 C29,-265 25,-250 32,-241 L35,-265Z',gold?blue:calcedony,1.1)
      glass('M0,-285.6 Q16,-286 37,-282 Q18,-282 10,-256 L3,-263Z',gold?honey:calcedony)
      glass('M1,-205 Q20,-227 31,-230 Q19,-210 26,-200Z',gold?blue:clear)
      glass('M3,-218 Q24,-244 32,-246 C22,-232 29,-224 3,-218Z',gold?clear:milk)
      glass('M0,-242 Q15,-252 13,-268 C22,-242 14,-237 0,-229Z',gold?milk:honey,1.26)
      end()
   }
   glass('M0,-284 Q-14,-249 0,-222 Q14,-249 0,-284Z',gold?milk:clear,1.57)
   addMoon(0,-215,cut?9.6:6.75,card?peach:honey)
   // Curved horizon over a ring of white water.
   glass('M-26.1,-199 C-19,-204 19,-204 26.1,-199 L17.45,-132 Q0,-135 -17.45,-132Z',gold?clear:milk)
   for(const sign of [-1,1]){
     place(0,0,0,sign,1)
     glass('M0,-166 C5,-181 3,-185 10,-202 L26,-199 Q17,-195 12,-179 Q12,-169 0,-166Z',gold?calcedony:clear)
     glass('M0,-134 Q8,-149 19,-153 L17,-131 Q8,-128 0,-134Z',gold?honey:calcedony)
     end()
   }
   glass('M0,-138 Q-18,-167 0,-199 Q18,-167 0,-138Z',gold?milk:honey)
   addMoon(0,-167,5.816,gold?honey:clear)
   // Central rays.
   glass('M-14.98,-113 Q0,-118 14.98,-113 L4,-29 L-4,-29Z',cut?peach:honey)
   glass('M-14.98,-113 Q0,-117 14.98,-113 L10,-76 L0,-65 L-10,-76Z',cut?honey:milk)
   glass('M0,-109 C5,-95 12,-91 0,-76 C-12,-91 -5,-95 0,-109Z',cut?peach:honey,1.28)
   glass('M0,-42 L9,-69 L0,-63 L-9,-69Z',gold?milk:honey,1.022)
   end()
 }
 // Hand-painted shading and air bubbles near the edge of those cuts.
 for(let i=0;i<1988;i++){
   const d=36+Math.sqrt(random())*355,theta=random()*Math.PI*2
   const x=Math.sin(theta)*d,y=Math.cos(theta)*d
   const r=.17+random()**4*1.091
   add('<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+(.64*r)+'" style="fill:#'+pick(['101321','ffffc8','fefce3','7e4334'])+';opacity:'+(.28+.238*random())+';"/>')
 }
 pin(0,0,28,'cb6336')
 end()
}
const p=drawing({},5821)
wheel(p)
const dir='qa/works/tmp/oriel'
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/window.svg',p.output(960))
execFileSync('inkscape',[dir+'/window.svg','--export-filename='+dir+'/window.png','--export-background=#142123','--export-width=2880'])
execFileSync('ffmpeg',['-v','error','-y','-i',dir+'/window.png','-vf','scale=960:960:flags=lanczos','-c:v','libwebp','-quality','97','-compression_level','5',dir+'/window.webp'])
execFileSync('convert',[dir+'/window.webp','-resize','760x760',dir+'/window.jpg'])
if(process.argv.includes('install'))copyFileSync(dir+'/window.webp','assets/rosette.webp')
