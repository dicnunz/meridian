import { tenancy } from '../valley/rental.js'
import { rooms } from './roomCards.js'
import { silvering } from './looking.js'
export const cityGlass = `
${silvering}
${rooms}
${tenancy}
vec3 roomLight(vec3 place,vec2 p,vec2 key,vec2 scale,vec3 I,vec3 N,vec3 right,float d,float open,float business,float ledge,float shade,float m) {
   vec2 windowId=floor(p)+key;
   vec2 q=fract(p);
   float choice=hash(windowId),tilt=hash(windowId+12.44);
   float r=hash(windowId+26.37);
   float dusk=1.-smoothstep(.07,.779,day);
   float occupied=mix(smoothstep(.541,.704,choice),.793+.191*choice,business);
   float awake=dusk*occupied;
   float facing=clamp(-dot(I,N),.001,1.);
   float fresnel=pow(1.-facing,4.);
   vec3 flare=reflect(I,N);
   float focusGlass=1.-smoothstep(13.,67.,d);
   float ky=noise(vec2(q.x*.527,q.y*2.715)+key);
   vec2 warp=.0083*(q-.5)*sin(6.283*q.y+3.18*tilt)+vec2(ky-.5,.21*choice-.104)*.0123;
   flare=normalize(flare+focusGlass*(right*warp.x+vec3(0.,warp.y,0.)));
   vec3 glass=facingRow(place,flare,d,choice,tilt);
   float amber=.85*step(.24,r);
   vec3 light=mix(vec3(.576,.789,.924),vec3(1.,.661,.354),amber);
   vec3 inside=lit(vec3(.133,.137,.131)*(.91+.427*tilt));
   vec3 send=light*(.473+tilt*.337);
   float turn=hash(windowId+16.31);
   float daily=day*business*(.164+.197*turn);
   float office=max(ledge,max(float(m==11.||m==22.),float(salon==13.)));
   float worker=max(float(salon>=14.),float(m==20.||m==21.));
   float shopGate=float(m==33.||m==35.||m==37.||m==38.||m==39.||m==40.||m==44.||m==45.||m==47.);
   float detailed=fast?121.:216.;
   if(d<detailed&&m>5.&&m<48.){
      vec2 slope=vec2(dot(I,right),I.y)/(facing*max(scale,vec2(.81)));
      float address=floor(hash(windowId+44.26)*16.);
      if(worker>.5)address=36.+mod(address,4.);
      else if(office>.5)address=16.+mod(address,8.);
      if(business>.5)address=23.+salon;
      if(shopGate>.5&&business>.5)address=16.+floor(8.*hash(windowId+73.186));
      vec3 room=cutaway(q,slope,address,turn,tilt,r,choice,d,facing,business,max(occupied,.51*day),shopGate);
      room=dressing(room,q,slope,windowId,key,office,business,choice,turn,d,log2(max(1.,d*.051/facing)));
      float whiteBalance=clamp(.763*tilt+.314*r-.49*office,.0,1.);
      vec3 bulb=mix(vec3(.721,.928,1.096),vec3(1.098,.748,.492),whiteBalance);
      vec3 bulbs=room*bulb*(1.041+.213*tilt+.184*business);
      float focus=1.-smoothstep(detailed*.478,detailed,d);
      vec3 daylight=lit(room*mix(.519,.827,business));
      inside=mix(inside,daylight,focus);
      send=mix(send,bulbs,focus);
   }
   float reveal=clamp(.779+.227*open,.0,1.);
   vec3 room=inside*mix(.64,1.,shade)+send*(awake+daily);
   glass*=mix(vec3(.969,.984,.967),vec3(.653,.867,.947),ledge);
   float reflection=clamp(.278+.306*ledge+.557*fresnel-.178*awake+.168*(choice-.5)-.092*business,.106,.934);
   vec3 tint=mix(room,glass,reflection);
   float high=hash(windowId+51.71);
   tint+=glass*vec3(.041,.074,.104)*(.296+.517*day);
   if(day>.012&&d<151.) {
      float glare=pow(max(.0,dot(sun,flare)),319.+359.*high);
      tint+=vec3(1.514,1.369,1.179)*glare*day*(1.-.767*storm)*shade;
      float waterStain=smoothstep(.715,.998,ky+.115*r);
      tint+=vec3(.081,.076,.063)*waterStain*focusGlass*day;
   }
   if(d<33.){
      vec2 site=p*scale;
      float dirt=noise(site*vec2(13.061,1.732));
      float drip=noise(site*vec2(54.12,5.731)+2.671*ky);
      float smear=noise(site*vec2(114.67,24.16));
      tint+=lit(vec3(.119,.127,.128))*focusGlass*day*max(0.,dirt*.546+.294*drip+.316*smear-.372);
      float wet=storm*max(0.,.511-.374*dirt-.324*drip);
      tint=mix(tint,air(flare)*.791,wet*focusGlass);
   }
   return tint*reveal;
}
`
