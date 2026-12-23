// Vector lettering, a measured plan and working gauge faces for the
// waterworks. All details in the pumping-station display are original.
import {legend} from '../../src/works/legend.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pseudo} from '../../src/works/casting.js'
const dir='qa/works/print'
mkdirSync(dir,{recursive:true})
const rng=pseudo(702357)
let svg=''
const cream='#e7dabe',brass='#c19e60',buff='#d6bd8c',pale='#e0d7b6',char='#252626',navy='#123736',verm='#943628',black='#172425',green='#205046'
const roman='Nimbus Roman', serif='C059',grotesk='Nimbus Sans Narrow',mono='Nimbus Mono PS',bold='URW Bookman'
const add=s=>{svg+=s}
const group=(x,y,ang=0,scale=1)=>add('<g transform="translate('+x+' '+y+') rotate('+ang+') scale('+scale+')">')
const end=()=>add('</g>')
const path=(d,stroke=char,width=2,fill='none',attrs='')=>add('<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" '+attrs+'/>')
const line=(x,y,u,v,c,w=1,attrs='')=>path('M'+x+','+y+'L'+u+','+v,c,w,'none',attrs)
const box=(x,y,w,h,fill='none',stroke='none',sw=0,r=0)=>add('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" rx="'+r+'"/>')
const circle=(x,y,r,stroke=char,sw=2,fill='none')=>add('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+stroke+'" stroke-width="'+sw+'" fill="'+fill+'"/>')
function letters(x,y,s,label,col=char,font=grotesk,weight='bold',spacing=0,align='middle',extra=''){
 label=label.replace(/&/g,'&amp;').replace(/</g,'&lt;')
 add('<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="'+col+'" font-family="'+font+'" font-weight="'+weight+'" font-size="'+s+'" letter-spacing="'+spacing+'" '+extra+'>'+label+'</text>')
}
function section(name,base,fn){
 const [x,y,w,h]=legend[name]
 add('<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" overflow="hidden">')
 box(0,0,w,h,base)
 fn(w,h)
 add('</svg>')
}
function border(w,h,col,k=19,weight=5){
 box(k,k,w-2*k,h-2*k,'none',col,weight,Math.min(h*.074,28))
}
function double(w,h,col){
 border(w,h,col,17,6);border(w,h,col,32,1.88)
 for(let s of [1,-1])for(let t of [1,-1]){
  let u=s>0?63:w-63,v=t>0?63:h-63
  circle(u,v,9,col,3)
  circle(u,v,3,col,1,col)
  line(u+s*21,v,u+s*76,v,col,2)
  line(u,v+t*21,u,v+t*58,col,2)
 }
}
function seal(x,y,r,c,b=navy){
 group(x,y,0,r/120)
 circle(0,0,119,c,4,b);circle(0,0,108,c,1.7)
 for(let j=0;j<60;j++){
   group(0,0,j*6)
   line(0,-106,0,j%5===0?-94:-101,c,j%5===0?3:1.08)
   end()
 }
 circle(0,0,91,c,2)
 path('M-73 19C-33 3 -27 46 6 24C37 1 46 21 74 15M-66 35C-32 21 -26 61 6 40C33 22 45 37 66 31M-49 52C-27 42 -16 73 8 55Q36 38 49 48',c,5)
 path('M-66 4Q-59 -50 0 -50Q58 -50 66 4M-31 10L-17 -44L0 8L17 -44L31 10',c,6.4)
 for(let i=-4;i<=4;i++){
   group(0,0,i*17)
   line(0,-61,0,i%2===0?-79:-71,c,3.75)
   end()
 }
 end()
}
function flower(x,y,scale,colour){
 group(x,y,0,scale)
 for(let i=0;i<4;i++){
  group(0,0,i*90)
  path('M0 -2 Q-14 -13 0 -29 Q14 -13 0 -2Z','none',0,colour)
  end()
 }
 circle(0,0,4,colour,2,colour)
 end()
}
section('header',navy,(w,h)=>{
 double(w,h,brass)
 seal(227,h*.5,151,brass)
 seal(w-227,h*.5,151,brass)
 for(let s of [-1,1]){
   line(w/2+s*314,92,w/2+s*822,92,brass,3)
   line(w/2+s*352,100,w/2+s*769,100,brass,1)
   line(w/2+s*511,353,w/2+s*883,353,brass,3)
   flower(w/2+s*944,353,.554,brass)
 }
 letters(w*.5,108,53,'M E R I D I A N',brass,roman,'bold',9)
 letters(w*.5+6,295,141,'HAVEN WATER & POWER','#010f12',roman,'bold',7)
 letters(w*.5,289,141,'HAVEN WATER & POWER',cream,roman,'bold',7)
 letters(w*.5,371,47,'MUNICIPAL PUMPING STATION',buff,grotesk,'bold',11)
})
section('office','#2d413c',(w,h)=>{
 double(w,h,cream)
 letters(w/2,142,56,'ENGINEER’S',brass,serif,'bold',8)
 letters(w/2,339,176,'OFFICE',cream,serif,'bold',16)
})
section('seal','#bda97d',(w,h)=>{
 double(w,h,'#493523')
 seal(358,384,263,'#4f3a25','#bda97d')
 letters(1304,179,68,'DEPARTMENT OF',navy,serif,'bold',18)
 letters(1304,338,135,'WATERWORKS',navy,roman,'bold',8)
 line(705,396,1908,396,navy,5);line(760,406,1853,406,navy,2)
 letters(1304,535,98,'HAVEN INTAKE',verm,serif,'bold',6)
 letters(1304,642,53,'NORTH SHORE    •    DISTRICT IV',char,grotesk,'bold',6)
})
for(let i=0;i<4;i++)section('pump'+(i+1),i===2?'#51392a':'#142f2c',(w,h)=>{
 double(w,h,brass)
 letters(385,115,51,'MERIDIAN',buff,serif,'bold',7)
 letters(387,253,117,'P U M P',cream,roman,'bold',5)
 letters(387,313,31,'HAVEN   •   EAST BANK',brass,grotesk,'bold',5)
 line(679,54,679,330,brass,4);line(688,54,688,330,brass,1.5)
 letters(828,295,295,String(i+1),cream,roman,'bold',-3)
})
section('plan','#20435c',(w,h)=>{
 let ink='#d9dec7',thin='#7c98a3'
 for(let i=0;i<143;i++)line(0,i*8,w,i*8,'#294c64',.71)
 for(let i=0;i<223;i++)line(i*8,0,i*8,h,'#294c64',.71)
 border(w,h,ink,21,2)
 box(48,48,w-96,h-96,'none',ink,3)
 letters(92,111,41,'MUNICIPAL WATERWORKS   •   ENGINE HOUSE',ink,grotesk,'bold',3,'start')
 letters(w-92,111,32,'HAVEN    /    04 — 189',ink,mono,'normal',2,'end')
 line(47,142,w-48,142,ink,2)
 const measure=(x,y,w,str)=>{
  line(x,y,x+w,y,ink,1)
  for(let n of [x,x+w]){line(n,y-11,n,y+14,ink,1.5);line(n-3,y+4,n+4,y-5,ink,2)}
  letters(x+w/2,y-6,15,str,ink,mono)
 }
 group(137,189)
 for(let i=0;i<8;i++){
  const x=i*212
  box(x-12,100,24,329,'none',ink,2)
  box(x-20,133,40,7,'none',ink,1)
  line(x,27,x,464,thin,1.4,'stroke-dasharray="7 6"')
  if(i===7)break
  measure(x,29,212,'7200')
  path('M'+(x+25)+' 399 v-181 a81 81 0 0 1 162 0 v181',ink,2)
  for(let j=0;j<8;j++)line(x+25+20.25*j,217,x+25+20.25*j,392,thin)
  for(let j=0;j<8;j++)line(x+25,217+22*j,x+187,217+22*j,thin)
  for(let j=0;j<=8;j++)line(x+106,217,x+106+81*Math.cos(j*Math.PI/8),217-81*Math.sin(Math.PI*j/8),thin)
 }
 for(let i=0;i<3;i++)line(-27,413+i*8,1510,413+i*8,ink,2)
 box(-15,74,1515,27,'none',ink,2)
 for(let i=0;i<142;i++)line(i*10.68-12,74,i*10.68-7,101,thin)
 for(let i=0;i<4;i++){
   group(316+283*i,317)
   box(-107,82,214,15,'#20435c',ink,2)
   for(let s of [-1,1]){
     box(83*s-6,-109,12,191,'#20435c',ink,2)
     box(s*92-31,-106,62,9,'#20435c',ink,1)
     line(s*89,-63,s*14,-128,ink,3)
   }
   box(-107,-135,214,21,'#20435c',ink,2)
   box(-39,-194,78,57,'#20435c',ink,3)
   circle(0,0,88,ink,4,'#20435c')
   circle(0,0,79,ink,1)
   for(let j=0;j<10;j++)line(0,0,79*Math.cos(j*Math.PI/5),79*Math.sin(j*Math.PI/5),ink,5)
   circle(0,0,13,ink,3,'#20435c')
   circle(0,0,6,ink,2)
   end()
 }
 measure(0,461,1484,'50400')
 end()
 letters(w/2,718,25,'LONGITUDINAL SECTION   A – A',ink,grotesk,'bold',5)
 for(let i=0;i<4;i++){
   const x=92+i*216
   box(x,778,192,226,'none',thin,2)
   circle(x+96,890,62,ink,2)
   for(let j=0;j<24;j++)circle(x+96+54*Math.cos(j*Math.PI/12),890+54*Math.sin(j*Math.PI/12),3.5,ink,1)
   box(x+28,876,136,26,'none',ink,2)
   line(x+96,785,x+96,996,thin,1.5)
   letters(x+96,822,16,'SECTION  '+(i+1),ink,mono)
 }
 box(1012,774,668,248,'none',ink,2)
 for(let i=0;i<4;i++)line(1012,824+i*49,1680,824+i*49,ink,1.7)
 line(1173,774,1173,1022,ink,2)
 line(1571,774,1571,1022,ink,2)
 for(let i=0;i<5;i++){
   letters(1032,805+i*49,19,['CONTRACT','DRAWN','CHECKED','APPROVED','REVISION'][i],ink,mono,'normal',0,'start')
   letters(1202,805+i*49,21,['EAST BANK    № 2816','V. HOLLIS','R. ELLIS','C. ADLER','INLET BEARING'][i],ink,mono,'normal',1,'start')
   letters(1621,807+i*49,20,['48','A','B','C','4'][i],ink,mono)
 }
})
function ledger(w,h,s){
 const inks='#493b2c'
 border(w,h,inks,20,3)
 seal(w*.5,113,65,inks,'#d7c693')
 letters(w*.5,251,55,s?'NIGHT SHIFT':'LUBRICATION LOG',inks,serif,'bold',3)
 letters(w*.5,298,26,s?'ENGINE HOUSE   •   WATCH ROSTER':'PLANT   04     —     CROSSHEADS  &  JOURNALS',char,mono,'normal',2)
 for(let i=0;i<14;i++)line(61,349+46*i,w-61,349+46*i,inks,i===1?4:1.32)
 for(let x of [61,213,527,813,w-61])line(x,349,x,947,inks,1.64)
 const names=['T. RUSK','M. OKADA','L. KIM','R. BELL','A. FORD','E. REYES','D. LEE','V. HOLLIS']
 const notes=['Filters','East bank','Main shaft','South line','Glands','West bank','Intake','Runout','Lower bay','Motor room']
 for(let i=0;i<=12;i++){
   const x=[136,371,665,918]
   const t=s?['DATE','ENGINEER','WATCH','STATION']:['DATE','LOCATION','LEVEL','MECHANIC']
   const d=(i+6)+' APR'
   const row=s?[d,names[(i+5)%8],i%2?'18–00':'00–06',notes[(i+1)%10]]:[d,notes[(i+3)%10],['12.2','11.8','9.1','10.0','10.3'][i%5]+' oz',names[(i+2)%8]]
   for(let j=0;j<4;j++)letters(x[j],381+i*46,25,(i?row:t)[j],i?s?'#263749':'#433e35':inks,i?'Nimbus Mono PS':grotesk,i?'normal':'bold',.4)
 }
 group(922,978,-8)
 box(-114,-39,228,74,'none',verm,6,11)
 letters(0,13,31,'CHECKED',verm,grotesk,'bold',3)
 end()
 letters(76,1043,21,'W.P. 17 – B              SHIFT SUPERVISOR',inks,mono,'normal',1,'start')
}
section('schedule','#d8c899',(w,h)=>ledger(w,h,true))
section('service','#d7c9a5',(w,h)=>ledger(w,h,false))
function instrument(i,w,h){
 group(256,256)
 const ink=i===3?cream:'#27231c',face=i===3?'#192526':'#e4d6b5'
 circle(0,0,250,ink,3,face)
 circle(0,0,232,ink,2)
 for(let j=0;j<=100;j++){
   group(0,0,-137+2.74*j)
   line(0,-219,0,j%10===0?-180:j%5===0?-191:-203,j>82?verm:ink,j%5===0?4:2)
   if(j%10===0){
    group(0,-146,137-2.74*j)
    letters(0,11,i===2?30:33,String(Math.round(j*[1.6,2.0,.3,1][i])),ink,grotesk)
    end()
   }
   end()
 }
 for(let j=0;j<9;j++){
   group(0,0,90+j*2.81)
   line(0,-224,0,-217,verm,11)
   end()
 }
 letters(0,-72,21,'H. W. & P.',ink,serif,'bold',1)
 letters(0,71,20,['P S I','° C','R P M','L E V E L'][i],ink,mono)
 letters(0,143,21,'MARLOW',ink,serif,'bold',1)
 letters(0,172,15,'No. '+(aSerial(i)),ink,mono,'normal',1)
 circle(0,0,32,ink,2)
 end()
}
function aSerial(i){return 34821+i*1907}
for(let i=0;i<4;i++)section('dial'+i,i===3?'#192526':cream,(w,h)=>instrument(i,w,h))
// The auxiliaries are on their own two three-phase boards. A wide
// moving-iron arc, instrument class and a pair of recessed fixing screws
// distinguish these from the brass steam gauges in the hall.
for(let k=0;k<3;k++){
 const ink=k===1?'#ede4ce':'#201f1b'
 const base=k===1?'#1d2624':k===0?'#eadfc8':'#edd8ab'
 section('dial'+(5+k),base,()=>{
   group(128,128)
   circle(0,0,123,ink,2)
   circle(0,0,117,ink,1)
   const max=k===1?500:100
   for(let n=0;n<=50;n++){
     const a=-128+256*n/50
     group(0,0,a)
     const accent=n>=(k===1?45:43)?(k===1?'#ff995a':verm):ink
     line(0,-111,0,n%10===0?-88:n%5===0?-94:-101,accent,n%10===0?2.8:n%5===0?2:1.24)
     if(n>=43)line(0,-114,0,-112,accent,5.8)
     if(n%10===0){
       group(0,-74,-a)
       letters(0,5.2,16.7,String(n*max/50),ink,grotesk,'bold',-.31)
       end()
     }
     end()
   }
   letters(0,-22,27,['A','V','kW'][k],ink,serif)
   circle(0,0,14,ink,1.7)
   letters(0,40,12,'H. W. & P.',ink,roman,'bold',.64)
   letters(0,57,10.7,'CLASS 1.5',ink,grotesk,'normal',.92)
   for(let side of [-1,1]){
     circle(side*32,88,4.5,ink,1.8)
     line(side*32-2,87,side*32+2,89,ink,1.2)
   }
   line(-16,77,16,77,ink,1)
   letters(0,93,14,k===2?'3~':'~',ink,serif,'bold')
   end()
 })
}
for(const [i,name] of ['AUX.  01','AUX.  02','BUS   A','BUS   B','AUX.  03','AUX.  04'].entries()){
  section('feed'+i,i===2||i===3?'#292823':cream,()=>{
     const fg=i===2||i===3?'#e2c79b':'#292823'
     letters(106,30,23.5,name,fg,grotesk,'bold',3.1)
     for(let x of [17,195]){
       circle(x,21,4.2,fg,1.61)
       line(x-1.6,19,x+1.6,23,fg,1.22)
     }
  })
}
section('clock','#e0d8bb',()=>{
 group(512,512)
 circle(0,0,492,char,6);circle(0,0,474,char,3)
 for(let i=0;i<60;i++){
   group(0,0,i*6)
   box(i%5?-3:-9,-463,i%5?6:18,i%5?19:48,char)
   if(i%5===0){
    group(0,-360,-i*6)
    letters(0,34,101,String(i?i/5:12),char,roman)
    end()
   }
   end()
 }
 letters(0,-182,38,'M E R I D I A N',char,roman,'bold',2)
 letters(0,211,27,'H A V E N',char,serif)
 seal(0,77,54,char,'#e0d8bb')
 end()
})
section('tag','#c3a05e',(w,h)=>{
 double(w,h,'#563d1f')
 letters(w*.5,132,63,'MARLOW  &  CO.',char,serif,'bold',4)
 letters(w*.5,194,35,'ENGINEERS    •    FOUNDERS',char,grotesk,'bold',6)
 line(114,226,w-114,226,char,3)
 letters(w*.5,298,56,'DUPLEX COMPOUND',char,roman,'bold',2)
 letters(w*.5,357,36,'WATER  SERVICE     No. 2194',char,mono)
 letters(w*.5,428,34,'CONTRACT   2816   /   H–4',char,grotesk,'bold',3)
})
section('warning','#d8bc6e',(w,h)=>{
 border(w,h,char,22,12)
 box(44,44,936,157,char)
 letters(512,169,128,'CAUTION','#e3c76a',grotesk,'bold',23)
 letters(512,326,91,'MOVING MACHINERY',char,grotesk,'bold',4)
 letters(512,428,62,'KEEP HANDS CLEAR',char,grotesk,'bold',11)
})
const names={gallery:'UPPER GALLERY',exhaust:'DISCHARGE',workshop:'WORKSHOP',outfall:'EAST OUTFALL',exit:'EXIT',high:'HIGH VOLTAGE',phone:'TELEPHONE',historic:'LAKE INTAKE No. 4',name:'HAVEN   •   IV',closed:'OUT OF SERVICE'}
for(let [key,label] of Object.entries(names)){
 const danger=key==='high'||key==='closed',exit=key==='exit'
 const fg=exit?'#e6efdc':key==='name'?brass:cream
 const bg=danger?verm:exit?'#1b5a3b':key==='historic'?black:navy
 section(key,bg,(w,h)=>{
   border(w,h,fg,17,5)
   for(let s of [43,w-43])circle(s,h/2,6,fg,2,fg)
   const size=Math.min(h*.59,w/Math.max(1,label.length*(key==='historic'?.82:.726)))
   letters(w*.5,h*.5+size*.347,size,label,fg,key==='name'||key==='historic'?serif:grotesk,'bold',size*.054)
 })
}
section('swl','#d09d3d',(w,h)=>{
 border(w,h,char,8,4)
 letters(70,38,24,'S.W.L.',black,grotesk,'bold',2)
 line(16,46,124,46,black,2)
 letters(70,111,73,'8t',black,grotesk,'bold',3)
})
section('danger','#dbb363',(w,h)=>{
 path('M 20 109 L 70 21 L 120 109 Z',black,6)
 path('M74 42 L56 73 H68 L62 97 L84 64 H72 Z',black,1,black)
})
section('oil',navy,(w,h)=>{
 border(w,h,buff,9,3)
 letters(70,38,19,'HAVEN',buff,grotesk,'bold',2)
 letters(70,88,51,'OIL',cream,grotesk,'bold',3)
 letters(70,116,18,'No. 27',buff,serif,'bold',1)
})
section('water',verm,(w,h)=>{
 border(w,h,cream,9,3)
 letters(70,83,72,'H',cream,grotesk,'bold')
 letters(70,113,18,'HYDRANT',cream,grotesk,'bold',1)
})
// Unused bits of paper outside the four circular pressure dials.
// The rings are drilled right through so these digits are registered
// on the stationary disc, not stamped on the moving finger wheel.
for(let k=0;k<10;k++){
  const n=String((k+1)%10)
  section('number'+n,cream,(w,h)=>{
     circle(32,32,28,buff,2)
     letters(32,47,42,n,char,grotesk)
  })
}
section('exchange',cream,()=>{
 circle(32,32,29,verm,1.34)
 letters(32,23,10,'HAVEN',char,grotesk,'bold',.54)
 line(10,26,54,26,char,1.2)
 letters(32,43,17,'0284',char,mono)
 letters(32,53,9,'OFFICE',char,grotesk)
})
for(let [k,txt] of ['A 1','B 2','C 3','D 4','E 5'].entries()){
 section('stock'+k,navy,()=>{
    box(4,4,56,56,'none',brass,2)
    letters(32,23,11,'BAY',cream,grotesk,'bold',2)
    letters(32,47,25,txt,cream,grotesk)
 })
}
const all='<svg width="4096" height="4096" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4096 4096">'+svg+'</svg>'
writeFileSync(dir+'/marks.svg',all)
execFileSync('inkscape',[dir+'/marks.svg','--export-filename='+dir+'/marks.png','--export-width=4096'])
execFileSync('ffmpeg',['-loglevel','error','-y','-i',dir+'/marks.png','-c:v','libwebp','-quality','94','-compression_level','5','assets/plates.webp'])
execFileSync('convert',['assets/plates.webp','-resize','1168x1168',dir+'/read.jpg'])
