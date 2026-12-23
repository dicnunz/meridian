// Longitudinal expansion joints follow the local chart of a winding
// road. This way the path and both verge lines are continuous when
// neighbouring buildings load on different frames or in another ward.
export const streetRibbon=`
vec3 serviceWalk(vec3 c,vec2 p,float offset,float d,float aa,float grain){
  if(walkStation.y<-.16||offset<4.24||offset>34.7||d>1060.)return c;
  float edge=clamp(aa,.012,1.74);
  float stop=walkStation.y*11.64;
  float tail=smoothstep(-edge,.11+edge,stop);
  float wear=1.-smoothstep(615.,1060.,d);
  float across=offset-4.81;
  float gutter=smoothstep(-.58,-.176,across);
  vec2 q=vec2(walkStation.x*11.2,across);
  float lawn=smoothstep(2.523,5.628,across)*(1.-smoothstep(24.,34.52,offset));
  vec3 grass=vec3(.231,.296,.136)*(.918+.234*noise(p*.16)+.587*grain);
  c=mix(c,grass,wear*lawn*tail*.463);
  if(across>5.2)return c;
  float fleck=noise(p*1.29);
  float broad=1.-smoothstep(2.997-edge,3.065+edge,across);
  float line=1.-smoothstep(.069+edge*.3,.173+edge,abs(across));
  float stone=hash(floor(q/vec2(1.6,1.51)));
  vec3 slab=mix(vec3(.477,.467,.431),vec3(.672,.646,.573),.296*stone+.241*fleck+.25*noise(p*.214));
  vec3 road=vec3(.186,.177,.159)*(1.+grain);
  float fine=1.-smoothstep(14.,47.,d);
  vec2 bevel=abs(fract(q/vec2(1.6,1.51)+.5)-.5);
  float lip=min(bevel.x,bevel.y);
  float shine=1.-smoothstep(.007,.018,lip);
  float joints=1.-smoothstep(.0007,.0071+min(.012,.187*edge),lip);
  float patina=noise(p*.419);
  slab*=.982+.526*grain+.094*(fleck-.532)+(.099*shine-.393*joints)*fine;
  vec3 ground=mix(road,slab,smoothstep(-.02-edge*.31,.01+edge*.3,across));
  vec3 kerb=vec3(.674,.652,.591)*(.897+.28*fleck+.415*grain);
  float kerf=1.-smoothstep(.002,.021,abs(fract(q.x*.9375)-.5));
  ground=mix(ground,kerb*(1.-.422*kerf*fine),line);
  ground*=1.-.428*exp(-16.*abs(across+.187))-.281*exp(-22.*abs(across-.177));
  if(d<65.){
     float chalk=groundTex(gravel_road,p,1.849).r;
     float light=1.-smoothstep(20.,65.,d);
     float stain=exp(-4.73*abs(across-3.021))+.84*exp(-3.14*abs(across-.33));
     float dark=stain*(.086+.251*patina+.413*grain);
     ground*=1.+light*(.559*(chalk-.421)-dark);
     #ifndef ECONOMY
     // Worn repairs at recurring slab joints. Packed dirt and the
     // curled leaves in the channel lead up to a cast drain cover.
     if(across<.371){
        vec2 s=vec2(mod(q.x+1.6,22.4)-11.2,across+.335);
        vec2 dxy=abs(s)-vec2(.444,.157);
        float rim=max(dxy.x,dxy.y);
        if(rim<.193){
           float trough=1.-smoothstep(-.046,.171,rim);
           float casting=1.-smoothstep(.001,.029,rim);
           float bar=1.-smoothstep(.006,.041,abs(rim+.036));
           float grate=1.-smoothstep(.127,.288,abs(fract(s.x*16.)-.5));
           float channel=1.-smoothstep(.011,.023,abs(s.y));
           vec3 iron=vec3(.216,.208,.186)*(.204+.83*max(bar,max(grate,channel))+.49*chalk);
           ground*=1.-.52*trough*fine;
           ground=mix(ground,iron,casting*fine);
        }
     }
     ground=curledLeaves(ground,p,d,patina*.831+.143,across-.103);
     if(across>1.4)ground=curledLeaves(ground,p,d,patina,across-3.31);
     #endif
  }
  ground*=1.-.15*rainAir.y;
  return mix(c,ground,broad*tail*wear*gutter);
}
`
