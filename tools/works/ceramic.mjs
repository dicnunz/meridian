import {flight} from './heron.mjs'
// Bands of reflected sunlight, the canal terraces and the viaduct
// crossing to the winter gardens above the lake at Haven.
export function ceramic(p){
 const {add,random,pick,rect,disk,line,path,place,end,draw,title}=p
 const ink='143639', teal='125456', dark='203f3a', chalk='f5e0ac', sand='dcc48e', cream='ffecb9',
 ivory='ecce86',yellow='eda944',deep='193e47',red='a94325',sienna='a6522e',slate='396465',
 lake='49857e',green='77784c',leaf='596843',amber='ce7536',copper='d7904b',sky='669694', haze='a4b491'
 function plumes(x,y,s,a){
  place(x,y,a,s)
  const u=pick([green,teal,dark,leaf])
  line('M0 0 C-3 -72 -48 -243 12 -403',u,6)
  for(let k=0;k<6;k++){
    const d=k%2===1?1:-1
    place(-7-k*4,-27-k*52,d*5,d,1)
    path('M0 0 Q-36 -79 -101 -153 Q-24 -115 1 -21Z',pick([teal,lake,green,leaf,sand,slate]),ink,3)
    line('M0 0 Q-40 -99 -78 -131',ink,2)
    end()
  }
  place(9,-392,18)
  rect(-11,-83,22,96,pick([amber,yellow,sienna]),ink,3,11)
  line('M-5 -73 l0 71',sand,3)
  line('M0 -82 l0 -17',ink,4)
  end()
  end()
 }
 function wave(y,amp,height,fill,c,phase){
   let d='M-57 '+y
   for(let x=-56;x<2220;x+=103)d+='L'+x+' '+Math.round(y+Math.sin(x*.005+phase)*amp+random()*7)
   path(d+'V'+(y+height)+'H-55Z',fill,c,2)
 }
 function arch(x,y,h,d){
    place(x,y,0,d)
    rect(0,-7,132,h,ink)
    path('M1 0H131V'+h+'H110V70C110 4 23 4 23 70V'+h+'H1Z',sienna)
    path('M1 0 H130V13H1Z M1 15 H21 V'+h+'H1Z',copper)
    line('M122 60 C123 -10 15 -13 15 60',ivory,5)
    rect(-9,-9,150,7,yellow)
    rect(-6,-16,143,7,deep)
    end()
 }
 function shores(){
   path('M-15 402 Q180 461 322 491 Q617 570 955 574 Q1561 580 2080 364 L2091 791 H-15Z',sand)
   path('M-15 442 Q546 641 995 613 Q1594 598 2080 439 L2081 802 H-15Z',haze)
   for(let i=0;i<206;i++){
    const x=random()*2048,q=(x-1006)/1060
    const y=639-145*q*q+26*random(),w=random()*49+8,h=13+random()**2*64
    rect(x,y-h,w,h+6,pick([amber,sienna,haze,slate,green]))
    rect(x,y-h,w*.48,h+8,sand)
    rect(x,y-h-2,w,3.2,ink)
    for(let j=0;j<3;j++)rect(x+2+j*w/5,y-h+6,2,5,dark)
   }
   path('M-67 512Q390 614 948 635 Q1665 645 2082 493 V809H-67Z',slate)
   for(let i=0;i<58;i++){
     const x=random()*2070
     const y=724-Math.pow((x-1017)/1006,2)*149
     const h=44+random()**2*103,d=13+random()*36
     rect(x,y-h,d,h,ink)
     rect(x+.146*d,y-h+3,.497*d,h-8,teal)
     rect(x+.21*d,y-h-7,.66*d,9,green)
     for(let j=1;j<h/16;j++)rect(x+.162*d,y-h+11*j,.234*d,3,pick([ivory,sky,dark]))
   }
   for(let i=0;i<9;i++)arch(1142+i*109,615-i*10,213,.84)
   line('M1135 607 L2141 517',ink,18)
   line('M1135 605 L2141 515',ivory,8)
   for(let j=0;j<12;j++){
     const x=1179+j*73,y=594-j*6.5
     rect(x,y-22,69,20,deep)
     rect(x+3,y-21,65,7,red)
     rect(x+2,y-6,67,3,amber)
     for(let k=1;k<7;k++)rect(x+10*k,y-13,6,5,sand)
   }
 }
 function water(){
  path('M0 694 Q582 680 982 713 Q1336 746 2048 692 V1152H0Z',deep)
  wave(719,13,503,lake,copper,1)
  for(let j=0;j<5;j++)wave(752+j*74,26,420,[sky,lake,slate,teal,ink][j],null,j*.93)
  for(let j=0;j<890;j++){
    const y=718+random()*381,x=random()*2048,h=1.7+random()*4
    const glare=Math.abs(x-806)<random()*363
    const k=glare?pick([yellow,copper,sand,cream]):pick([slate,teal,sky,haze,lake,ink])
    const len=8+random()**3*127
    line('M'+x+' '+y+'q'+len*.343+' '+(-h*1.147)+' '+len+' 0',k,h)
  }
  for(let [x,y,s] of [[480,757,1.34],[1651,841,.79],[387,936,1.7],[1323,894,1.192],[1404,961,.713]]){
    place(x,y,0,s)
    path('M-37 0H52L34 11H-22Z',dark)
    path('M7 -87 L-24 -11 L7 -8 Z',chalk)
    path('M11 -75 L38 -5 L12 -10 Z',pick([amber,red,ivory]))
    line('M8 2V-89',ink,2)
    line('M-30 13Q-4 9 53 15L106 15',cream,2)
    end()
  }
 }
 function edging(){
    rect(10,10,2028,1132,null,ink,42)
    rect(44,44,1960,1064,null,ink,34)
    rect(29,29,1990,1094,null,yellow,7)
    rect(62,62,1924,1028,null,ivory,5)
    for(let s of [1,-1]){
      place(s===1?0:2048,0,0,s,1)
      for(let j=0;j<26;j++){
        const x=82+j*37
        path('M'+(x-12)+' 46l12 -7 12 7 -12 7Z',j%3===0?copper:sand)
        path('M'+(x-12)+' 1106l12 -7 12 7 -12 7Z',j%3===0?copper:sand)
      }
      for(let j=0;j<27;j++){
        const y=91+j*37
        path('M46 '+(y-12)+'l7 12 -7 12 -7 -12Z',j%3===0?copper:sand)
      }
      for(let y of [64,1088]){
        disk(65,y,29,ink,ivory,4)
        disk(65,y,18,red,yellow,2)
        path('M65 '+(y-13)+'l8 13 -8 13 -8 -13Z',sand)
      }
      end()
    }
 }
 draw('tide',sky,()=>{
   add('<defs><linearGradient id="ash" x2="0" y2="1"><stop offset="0" stop-color="#357876"/><stop offset=".66" stop-color="#e4b06c"/><stop offset="1" stop-color="#f6db9d"/></linearGradient></defs>')
   rect(0,0,2048,720,'url(#ash)')
   for(let i=0;i<77;i++){
     const x=random()*2048,y=122+random()*427
     line('M'+x+' '+y+'h'+(56+random()*522),pick([sky,haze,sand,lake,copper]),2.4+random()*6)
   }
   place(806,568)
   for(let i=-14;i<=15;i++){
     place(0,0,i*6.43)
     path('M-7 -211L-24 -1393L24 -1393L7 -211Z',pick([sand,ivory,chalk]),null,0,'opacity=".34"')
     end()
   }
   for(let [r,c] of [[423,ivory],[409,copper],[405,ivory],[386,'e48136'],[349,'ed953e'],[304,yellow],[273,'f3be55'],[218,'f7d985'],[183,cream]])disk(0,0,r,c)
   for(let i=-15;i<=15;i++){
     place(0,0,i*6)
     rect(-2,-400,4,i%5===0?23:11,sienna)
     end()
   }
   end()
   for(let [x,y,s] of [[0,236,1.32],[1644,417,1.08],[1364,368,.83],[296,349,.443]]){
      place(x,y,0,s)
      path('M0 0 L22 -11 Q31 -14 92 -16 Q108 -35 127 -39 Q133 -54 155 -58 C177 -68 214 -52 217 -34 Q234 -43 247 -23 L340 -7 L437 0Z',sand)
      line('M12 11 H311 M134 20 H521',chalk,4)
      end()
   }
   shores();water();flight(p)
   for(let [x,y,s] of [[148,330,.97],[335,251,.541],[298,288,.718],[1699,219,1.18],[1720,298,.936],[1797,315,.621],[1820,253,.741]]){
     place(x,y,0,s)
     path('M-51 -17 Q-21 -20 -1 1 Q11 -15 63 -10 Q26 -8 1 12 Q-22 -8 -51 -17Z',ink)
     end()
   }
   for(let s of [1,-1]){
    place(s===1?0:2048,0,0,s,1)
    for(let i=0;i<14;i++)plumes(49+i*25,1122,1.05-random()*.43+i*-.019,8+random()*35)
    for(let i=0;i<9;i++)plumes(171-i*19,1106,1.4-random()*.57,random()*19-9)
    end()
   }
   path('M-8 1086Q488 1097 688 1051 Q1118 1148 1640 1007L2027 1031V1142H1Z',ink)
   line('M213 1082Q536 1090 687 1068 Q995 1130 1657 1018',lake,8)
   title(1486,1074,17,'E. ASH   •   HAVEN','cdb680','Nimbus Roman','bold',4.5)
   edging()
 })
}
