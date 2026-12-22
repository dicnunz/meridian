// Civic water poster, the opening-day paper and a naturalist's plate.
export function printshop(p){
 const {random,pick,rect,disk,line,path,place,end,title,draw}=p
 const sans='Nimbus Sans Narrow',roman='Nimbus Roman',book='URW Bookman',serif='C059'
 const lake='2c807d',sea='124864',black='15333d',cream='f0d49c',white='ffedc7',
 red='bc4425',orange='d8752b',peach='e5965a',ink='2b3029',paper='f2dfb8'
 draw('pool',cream,(w,h)=>{
    rect(27,27,586,842,sea)
    disk(334,363,220,peach)
    for(let i=0;i<11;i++)line('M57 '+(272+i*29)+'H583',cream,i*.45+1)
    path('M28 392 Q101 402 163 350 Q192 331 261 342 Q312 349 331 340 C450 293 478 363 613 236 V701H28Z',red)
    path('M28 398 Q250 334 329 379 C453 416 557 298 613 312 V551 H28Z',black)
    for(let j=0;j<5;j++){
      path('M28 '+(454+j*23)+' Q222 '+(367+j*21)+' 328 '+(384+j*32)+' T612 '+(331+j*21)+' V672H28Z',j%2===0?orange:red)
    }
    path('M27 427 Q155 390 303 448 Q444 495 612 387 V795H27Z',black)
    for(let i=0;i<24;i++){
      const y=434+6*i
      line('M32 '+y+'Q155 '+(y-34)+' 303 '+(y+14)+' Q444 '+(y+55)+' 606 '+(y-43),i%5===0?lake:sea,4)
    }
    path('M308 194 Q283 269 224 327 C162 405 228 486 305 487 C404 488 448 404 383 318 Q336 261 322 194Z',white,sea,9)
    path('M319 232 Q315 269 265 330 C193 399 253 481 338 466 C404 455 413 378 364 324 Q329 271 319 232Z',lake)
    path('M311 299 Q279 322 257 371 C251 387 243 379 247 363 Q266 314 311 299Z',white)
    disk(251,399,10,cream)
    for(let s of [-1,1]){
       place(314+s*214,631,s*13,s,1)
       line('M0 0Q-64 -134 -17 -368',white,6.8)
       for(let i=0;i<6;i++){
         const y=-133-i*37,x=-28-6*Math.cos(i*.727)
         for(let t of [-1,1]){
           place(x,y,11+t*i*.6,t,1)
           path('M1 11 Q-35 5 -46 -51 Q-5 -43 1 11Z',cream,sea,1)
           line('M-32 -31L-61 -87',cream,2.7)
           end()
         }
       }
       path('M4 -12 Q-91 -70 -121 -207 Q-66 -161 4 -12 M0 0 Q81 -95 67 -204 Q29 -144 0 0',orange)
       end()
    }
    rect(32,591,575,244,black)
    title(320,90,39,'THE NEXT HARVEST',cream,sans,'bold',8.9)
    title(320,155,62,'STARTS HERE',white,sans,'bold',7.3)
    title(320,699,95,'SAVE WATER',cream,sans,'bold',1.4)
    title(320,748,31,'MEND A LEAK THE DAY IT STARTS',white,sans,'bold',1.21)
    line('M86 774H552',peach,2)
    title(320,807,16,'HAVEN VALLEY   •   WATER & POWER BOARD',cream,sans,'bold',2.66)
    rect(47,47,546,801,null,cream,2)
 })
 function paragraph(lines,x,y,width,size=12,font=roman){
    const max=width/(size*.46)
    for(let input of lines){
       let text=''
       const flush=()=>{
         const n=Math.min(width-.3,text.length*size*.468)
         title(x+n*.5,y,size,text,ink,font,'normal',0,'textLength="'+n.toFixed(1)+'" lengthAdjust="spacingAndGlyphs"')
         y+=size*1.144
         text=''
       }
       for(let word of input.split(' ')){
          if(word.length+text.length+1>max)flush()
          text+=(text?' ':'')+word
       }
       if(text)flush()
       y+=size*.35
    }
    return y
 }
 function station(){
   const wash='dcc59e',smoke='887963',cafe='4b4639'
   rect(0,0,371,206,wash)
   for(let i=0;i<160;i++){
     let x=random()*271,y=random()*184
     line('M'+x+' '+y+'h'+(14+random()*86),smoke,.5)
   }
   path('M0 89Q55 49 165 93T371 66V205H0Z',smoke)
   path('M38 111L150 79L294 51L353 81V165L138 198L38 153Z',cafe)
   path('M37 112L89 71L291 46L142 108Z',ink)
   path('M125 113L295 46L345 89L351 169L125 199Z',smoke)
   for(let j=0;j<7;j++){
     place(42+12*j,122+j*1.12,0,.728+j*.037,1)
     path('M0 36V5Q5 -12 10 5V39Z',ink)
     line('M1 14h7M5 1v21',wash,1.24)
     end()
   }
   for(let j=0;j<7;j++){
     place(144+22*j,113-4*j,0,1.44-.071*j,1.431-.089*j)
     path('M-5 43V9Q2 -9 8 9V42Z',cafe)
     path('M-4 41V9Q2 -6 7 9V41Z',ink)
     for(let k of [8,15,21,28,35])line('M-3 '+k+'h9',wash,1)
     line('M2 5V40',wash,1)
     end()
   }
   disk(305,93,21,ink,wash,1)
   disk(305,93,17,smoke,wash,1)
   for(let k=0;k<12;k++){place(305,93,k*30);line('M0 0V17',ink,1.76);end()}
   path('M294 167V117H335V162Z',ink)
   path('M0 171Q108 186 259 175T370 165V206H0Z',cafe)
   for(let j=0;j<250;j++){
      line('M'+random()*352+' '+(182+random()*23)+'h'+(random()*14),pick([smoke,wash,ink]),1)
   }
   for(let x of [39,255,345])line('M'+x+' 187V28m-13 8h26',ink,3)
   line('M0 44Q37 53 39 35Q147 79 255 36Q311 59 345 36',ink,1.18)
   for(let j=0;j<102;j++)rect(0,j*2,371,.43,ink)
 }
 draw('paper',paper,(w,h)=>{
   rect(19,18,w-38,2,ink)
   title(320,76,61,'The Haven Record',ink,book,'bold',-.2)
   rect(22,83,596,4,ink)
   rect(22,109,596,2,ink)
   title(319,103,12,'VOL. XLII     No. 79       •       FRIDAY, OCTOBER 9       •       FINAL EDITION       •       TEN CENTS',ink,roman,'bold',.47)
   title(320,168,58,'WATER AT LAST',ink,roman,'bold',4.16)
   title(321,196,19,'First lift reaches the ridge as families line the aqueduct',ink,serif,'bold',-.64)
   rect(26,210,588,1,ink)
   rect(30,219,381,212,ink)
   place(33,222,0,1.008,1)
   station()
   end()
   title(218,446,10.7,'The lake station on Thursday, shortly before the first cylinder turned.',ink,roman,'normal',0)
   title(218,466,11,'ILLUSTRATION   BY   L.   STONE',ink,roman,'bold',1.6)
   line('M422 219 V855 M219 482 V855 M29 479 H410',ink,.978)
   title(520,243,21,'A long climb',ink,serif,'bold')
   title(520,265,13,'By Ruth Waller',ink,roman,'bold')
   const upper=paragraph([
    'A silver thread no wider than a finger was the first sign. It crept along the concrete, touched the foot of a little boy and in a moment covered the floor of the basin.',
    'By noon yesterday the reservoir on the ridge stood nearly four feet deep. A second gate will be opened at the end of the week.',
    'The arrival of the water was greeted from the hill by a single long note on the old mill whistle. Many of those who heard it had been on the shore for the laying of the first stone.',
    'Six years have passed since the crews began work at opposite ends of the valley.'
   ],438,291,166,13.38)
   line('M438 693 H605 M438 696 H605',ink,1.2)
   title(521,722,18,'AT THE QUAY',ink,roman,'bold')
   const lower=paragraph(['The afternoon ferry will call at the east steps until the unloading of the final length of pipe is complete. The lower road is again clear to traffic.'],438,745,167,12.1)
   const left=paragraph([
    'At the lake the scene was a quiet one. The watch engineer set a small glass on a timber bench. Then he turned the brass handle through half a circle.',
    'The flywheel moved so slowly at first that its weight seemed certain to carry it back. At the second stroke it gathered speed. The floor began to tremble under our feet.',
    '“We have heard it in our sleep for years,” said the man beside me. “It is a good deal quieter in the flesh.”',
    'The glass on the bench had not moved. A crowd of fitters came down from the gallery and joined us at the outlet.'
   ],34,500,171,12.74)
   const middle=paragraph([
    'Three of the engines are now available for use. The fourth is to be held in reserve while the men finish their trials and make the final adjustments to the valves.',
    'At the upper end of the long main, the allotment holders brought their children down to the bank. Baskets and an occasional folding chair were passed along the line.',
    'For the first time in two seasons there will be water for a late sowing on the western fields. Fifty acres of winter greens have already been promised to the market.',
    'There is a new sound on the ridge this morning.'
   ],234,500,175,12.81)
   if(upper>690||Math.max(lower,left,middle)>861)throw Error('Press columns '+[upper,lower,left,middle])
   rect(28,861,584,3,ink)
   title(320,881,9,'PRINTED AND PUBLISHED AT MILL LANE, HAVEN RIDGE',ink,roman,'bold',1.8)
 })
 draw('trees','e5d6ad',()=>{
   const pine='244037',olive='879042',lichen='65743d',bay='4c6137'
   rect(21,23,598,850,null,pine,2)
   rect(26,28,588,840,null,pine,1)
   title(320,54,12,'FIELD NOTES    •    LAKESHORE SERIES    •    PLATE VII',pine,serif,'bold',1.35)
   line('M57 71H583',pine,1.34)
   title(320,118,41,'Ivy of the East Bank',pine,roman,'bold',.35)
   title(320,146,16,'HEDERA HELIX',pine,serif,'normal',3.1)
   line('M76 696 C94 544 352 540 311 330 Q312 221 502 201','71582d',10)
   line('M74 698 C90 545 348 537 307 330 Q310 219 502 198',pine,3.2)
   for(let j=0;j<74;j++){
      place(308+130*Math.cos(j*.419)+42*random(),470+183*Math.sin(j*.419)+82*random(),j*6)
      path('M-2 0L2 -9L4 4Z',olive)
      end()
   }
   function ivy(x,y,s,a,fg){
      place(x,y,a,s)
      line('M0 67 Q-3 27 0 0',pine,4)
      path('M0 0 Q-15 25 -71 32 Q-63 10 -48 -14 Q-69 -20 -91 -43 Q-39 -42 -27 -60 Q-33 -93 0 -149 Q36 -99 25 -60 Q48 -40 91 -43 Q67 -17 44 -14 Q65 14 71 32 Q15 25 0 0Z',fg,pine,2.84)
      path('M0 -1 Q-21 26 -66 29 Q-48 19 -36 -12 Q-69 -26 -79 -39 Q-44 -30 -12 -55 Q-29 -77 0 -144Z',bay)
      for(let k of [-1,1]){
       place(0,0,0,k,1)
       line('M0 9 V-136 M1 -8 Q31 -35 78 -39 M2 -8Q25 8 62 24 M0 -44L19 -70 M0 -82L15 -101 M38 -31L42 -41 M53 -34L47 -24','b5ad62',2.6)
       for(let j=0;j<14;j++){
         let z=-11-8*j
         line('M2 '+z+'l12 -13','a4a059',.92)
       }
       end()
      }
      end()
   }
   for(let cell of [[368,215,.676,-52,lichen],[307,271,.863,-78,olive],[339,314,1.04,54,bay],
    [248,387,1.13,-69,lichen],[348,448,1.04,27,olive],[261,533,1.17,106,bay],
    [164,524,.748,-33,olive],[106,618,.68,-41,lichen],[175,622,.687,122,bay],
    [452,239,.648,70,lichen],[469,544,.61,-18,olive]])ivy(...cell)
   for(let [x,y] of [[502,440],[449,582],[241,253]]){
      for(let k=0;k<22;k++){
        const a=k*2.399,b=8.56*Math.sqrt(k)
        place(x,y,a*57.29)
        line('M0 12L0 '+(-b),pine,2)
        disk(0,-b,7.4,black,pine,1)
        disk(3,-b+2,2,'a7a284')
        end()
      }
   }
   line('M58 731H582',pine,1.34)
   title(320,760,19,'Leaves and fruit, one half natural size',pine,roman,'normal',.3)
   title(320,790,14,'Juvenile climbers clothe the stone piers above the outfall.',pine,serif,'normal')
   title(320,813,14,'Older flowering branches bear the dark fruit in winter.',pine,serif,'normal')
   title(320,847,10,'HAVEN   •   NATURAL HISTORY SOCIETY',pine,sans,'bold',2.8)
 })
 draw('filing','522e24',()=>{
   for(let i=0;i<8;i++)rect(2,51+i*107,124,6,cream)
   place(76,445,-90)
   rect(-308,-51,616,77,'412821')
   title(0,8,33,'ENGINEERS’ LEDGER   •   VOL. VI',cream,serif,'bold',1)
   end()
 })
}
