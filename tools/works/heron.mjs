// The Waters of Haven. The bird crosses the sun in the opposite
// direction to the water in the return channel below the panel.
export function flight(p){
 const {path,line,rect,disk,place,end,pick,random}=p
 const ink='182f33',dark='17494d',lake='2a6466',blue='6e9793',chalk='f2deaf',
    bone='e8cc98',gold='d69a49',ochre='c17835',slate='436e72',cream='ffedc7',
    grey='c3be9b',mist='8ea79a',brick='a44828'
 const liner=(d,c=dark,w=3)=>line(d,c,w)
 const feather=(x,y,s,t,a,b,c,e,f=ink)=>{
   // Thin and asymmetrical, with the leading edge curled into the wake.
   const dx=a-x,dy=b-y,L=Math.hypot(dx,dy),u=-dy/L,v=dx/L
   const ax=x+t*u,ay=y+t*v,bx=x-s*u,by=y-s*v
   const cx=c+u*t*.71,cy=e+v*t*.71,ex=c-u*s*.72,ey=e-v*s*.72
   path('M'+bx+' '+by+'Q'+ex+' '+ey+' '+a+' '+b+' Q'+cx+' '+cy+' '+ax+' '+ay+'Z',f,ink,1.5)
   liner('M'+x+' '+y+'Q'+c+' '+e+' '+(a*.91+c*.09)+' '+(b*.91+e*.09),f===ink?slate:dark,1.5)
 }
 // Far wing and flight feathers below the sun.
 path('M764 552 C814 568 925 718 1042 771 Q1124 811 1468 821 Q1374 707 1166 637 L1070 560 Z',dark,ink,6)
 for(let i=17;i>=0;i--){
   const t=i/17
   const x=863+259*t,y=608+20*t
   const a=1016+438*t+26*Math.sin(2.4*t),b=780+96*Math.sin(t*2.768)-83*t
   feather(x,y,13,16,a,b,971+352*t,732-41*t,t>.72?ink:pick([dark,slate,lake]))
 }
 path('M785 567 Q930 687 1030 724 Q994 690 1005 687 Q1060 719 1122 721 L1096 700 Q1127 714 1189 713 L1184 698 L1257 690 Q1192 588 1081 560 Z',slate,ink,4.5)
 for(let i=10;i>=0;i--){
   const t=i/10
   feather(868+t*180,604,11,18,1007+t*269,691+56*Math.sin(t*3.1415),959+t*168,698,blue)
 }
 // Outstretched legs trail a little below the tail. The double joints
 // are separate from the dark primaries.
 for(let i of [-1,1]){
   place(0,12*i,i*.38)
   path('M1041 566 Q1199 550 1312 562 L1532 573 Q1574 561 1639 581 L1715 593 Q1677 597 1647 593 L1687 606 Q1645 604 1614 594 L1628 604 Q1599 596 1570 590 L1274 585 L1150 604 L1076 609Z',ink)
   path('M1199 561 L1441 574 L1542 579 L1609 582 L1574 577 L1397 569 L1292 562 Z',gold)
   disk(1310,575,13,ink)
   disk(1307,571,5,ochre)
   liner('M1630 586Q1672 592 1698 592',grey,2.6)
   end()
 }
 // Mantle, tail and the bent neck tucked into the underside.
 path('M609 417 Q631 426 636 480 Q636 503 666 509 Q695 508 725 482 C818 394 948 437 1095 472 Q1169 490 1289 499 L1241 518 L1317 527 L1264 539 L1295 553 L1188 560 L1228 580 L1154 567 Q1052 635 896 628 Q801 619 731 595 Q621 609 587 577 C555 548 575 497 550 483 Q519 466 494 470 L491 422 Z',chalk,ink,8)
 path('M692 534 C802 446 902 426 1118 493 L1257 526 L1197 537 L1241 554 L1128 546 Q936 641 783 593 L832 578 Q770 596 706 567 L749 566 Z',blue)
 path('M802 593 Q926 625 1127 556 Q1064 607 966 619 L966 607 Q897 617 802 593',slate)
 path('M607 465 Q624 467 626 484 Q633 521 663 522 Q710 512 743 490 Q717 555 661 557 Q596 566 607 465',grey)
 path('M616 484 Q629 559 691 521 Q675 554 624 565 Q602 559 595 543 Q622 546 616 484',ink)
 path('M569 483 Q579 505 582 531 Q588 579 655 585 Q616 593 594 571 Q576 559 575 536 Q575 500 541 479 Z',bone)
 for(let j=0;j<11;j++){
   place(645+j*12,586+j*1.37,7)
   path('M-9 -17 Q20 7 65 10 Q13 12 -12 -1 Z',j%5===0?blue:cream)
   end()
 }
 // Near wing. A fan of dark primaries opens above two shorter rows
 // of coverts. Put the foremost outline back over their roots.
 path('M727 510 Q746 438 824 389 Q947 333 1008 229 Q1069 158 1218 137 L1557 82 Q1550 217 1261 405 Q1062 543 876 550 Z',lake,ink,8)
 for(let i=0;i<20;i++){
    const t=i/19
    const a=1307+276*Math.sin(2.2*t+.114)+20*t
    const b=70+275*Math.pow(t,1.56)
    const x=1012+t*116,y=220+171*t
    const mx=1165+182*t,my=87+305*t
    feather(x,y,17,19,a,b,mx,my,i%5===1?dark:ink)
 }
 for(let i=0;i<11;i++){
    const t=i/10
    feather(804+193*t,423+14*t,15,17,985+t*347,558-114*t,936+235*t,511+t*12,slate)
 }
 path('M741 492 Q769 421 848 378 Q948 307 1007 227 Q1071 137 1378 90 Q1312 117 1226 163 L1355 127 L1319 152 L1392 145 Q1321 206 1306 230 L1353 213 Q1263 293 1201 324 L1293 289 Q1257 358 1198 381 L1224 383 Q1151 432 1121 432 L1147 448 Q1044 503 974 488 Q842 534 741 492 Z',mist,ink,4)
 for(let i=0;i<16;i++){
   const t=i/15,a=1327+79*Math.sin(3.58*t)-171*t*t,b=119+364*t
   feather(996+24*t,258+159*t,12,14,a,b,1152+32*t,126+354*t,i<3?grey:i<11?blue:slate)
 }
 path('M744 501 Q773 434 837 400 Q940 335 1021 228 Q1111 147 1329 108 Q1207 160 1162 234 L1256 185 Q1229 217 1163 267 L1218 251 Q1162 314 1084 336 L1140 331 Q1117 363 994 411 L1032 423 Q920 472 859 497 L814 483 L781 521 Z',grey,ink,4)
 for(let i=0;i<12;i++){
   const t=i/11
   feather(802+194*t,431-165*t,10,12,947+241*t,505-210*t,877+198*t,428-72*t,i<5?blue:mist)
 }
 path('M725 507 Q738 449 820 397 Q956 311 1000 224 Q1063 152 1300 112 Q1097 185 1057 263 Q1007 317 993 373 Q965 413 916 420 L955 426 Q885 462 830 458 L862 468 L788 483 Q759 496 735 524 Z',chalk)
 path('M757 466 Q815 415 884 371 Q951 327 1007 234 Q1058 161 1266 124 Q1085 138 1005 205 Q928 316 791 406 Z',cream)
 for(let i=0;i<5;i++)liner('M'+(799+32*i)+' '+(447-23*i)+'q58 -25 92 -65',grey,4)
 liner('M705 502 Q771 418 829 389 Q944 305 1002 222 Q1064 142 1236 116',ink,7)
 // White crown, swept crest, yellow eye and a long two-colour bill.
 path('M449 443 Q484 392 543 396 Q611 390 649 445 Q667 458 693 460 L637 462 L658 482 Q623 470 588 439 Q552 410 501 450 L498 468 Q472 471 443 460Z',cream,ink,6)
 path('M469 441 Q514 413 546 418 Q592 414 625 443 Q674 465 773 429 Q707 473 635 461 Q660 483 717 482 Q648 492 577 447 L510 459 L486 477 Z',ink)
 path('M451 440 L227 487 L466 473 L503 456 Z',gold,ink,5)
 path('M233 486 L469 457 L502 450 L455 470 Z',brick)
 liner('M236 485 L451 456 L483 456',ink,3.5)
 liner('M298 474 L443 446',chalk,3)
 disk(510,441,13.8,ink)
 disk(510,441,10.8,gold)
 disk(510,441,5.98,ink)
 disk(507.4,437.6,2.41,cream)
 line('M565 467 Q596 478 597 525',dark,4)
}
