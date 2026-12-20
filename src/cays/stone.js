// Salt and splash patterns at the water line. Mortar and leading
// edges are filtered in real units, with softer reveals on old setts.
export const paving = `
float courses(vec2 q,float k,vec2 size,float rough){
 vec2 uv=q/size;
 float age=hash(vec2(floor(uv.y),1.073));
 uv.x+=floor(uv.y)*.5+rough*age*.662;
 vec2 t=fract(uv);
 vec2 p=min(t,1.-t)*size;
 vec2 smoothness=max(fwidth(uv)*size,vec2(.001));
 float pixel=max(smoothness.x,smoothness.y);
 float faith=1.-smoothstep(.64,3.,pixel/min(size.x,size.y));
 float key=hash(floor(uv)+k);
 float dye=hash(floor(uv)*2.633-k);
 float border=min(p.x,p.y)+rough*.11*min(.058,max(p.x,p.y));
 float seam=1.-smoothstep(.001,.0124+.56*pixel,border);
 float side=max(.0,(.5-t.x)*.96+(.5-t.y)*.54);
 float edge=band(border-.019,.011,pixel+.008);
 float lit=1.+.184*(key-.5)+.123*(dye-.5);
 return mix(1.,lit+.211*edge*side-.39*seam+.087*seam*key,faith);
}
vec3 cobbles(vec3 paint,vec2 uv,float d,float grain){
 float fine=1.-smoothstep(35.,111.,d);
 float level=1.-smoothstep(194.,417.,d);
 if(fine>.0){
   float r=courses(uv+grain*.003,7.,vec2(.533,.346),.294);
   float grout=courses(uv*vec2(1.,-1.),3.,vec2(2.665,1.73),.0);
   paint*=mix(1.,r*(.934+.066*grout)*(.651+grain*.826),fine);
 }
 if(level>.0){
   float stains=noise(uv*.48)+noise(uv*.91);
   paint*=1.+level*.17*(stains-.913);
   float growth=smoothstep(1.346,1.671,stains);
   paint=mix(paint,paint*vec3(.553,.814,.54),growth*.493*level);
 }
 return paint;
}
vec3 seawall(vec3 paint,vec2 uv,float y,float grain,float d){
 if(d<191.)paint*=courses(uv+grain*.018,17.,vec2(1.24,.547),.165);
 float streak=noise(vec2(2.317,.211)*uv);
 float scum=noise(uv*1.837);
 float wet=1.-smoothstep(.366,1.421,y+.452*streak+.239*scum);
 float ring=1.-smoothstep(.15,.673,abs(y-.63)+scum*.392);
 vec3 brine=mix(vec3(.421,.457,.315),vec3(.082,.202,.114),streak*scum);
 paint=mix(paint,brine,wet*.894+ring*.101);
 paint*=.721+.422*grain+.19*(scum-.453)+.185*streak-.31*wet;
 paint*=.733+.267*smoothstep(.023,.319,abs(y-3.139));
 return paint;
}
vec3 trunkRoad(vec3 paint,vec2 uv,float grain,float d,float mode,out float polish){
 float x=abs(uv.x),z=abs(uv.y);
 float along=mode==19.||x<z?uv.y:uv.x;
 float across=mode==19.?x:min(x,z);
 float centre=mode==19.?50.:max(x,z);
 float runoff=1.-smoothstep(3.983,4.441,across);
 float pixel=clamp(fwidth(across),.001,4.);
 float mark=1.-smoothstep(.031,.072+pixel*.46,abs(across-.055));
 float line=band(across-4.041,.069,pixel);
 float seam=band(mod(along+5.23,10.46)-5.23,.029,min(2.,fwidth(along)));
 float track=1.-smoothstep(.03,.452,abs(abs(across-2.173)-.792));
 float edge=1.-smoothstep(.153,.626,abs(across-4.131));
 float near=1.-smoothstep(68.,183.,d);
 float dirt=noise(uv*.681);
 paint*=.687+.722*grain-.091*track-.193*edge+.128*(dirt-.511);
 float zebra=step(.472,fract(across/.902))*step(across,3.898)*band(centre-7.778,1.482,.138);
 mark*=smoothstep(8.,9.1,centre)*step(.39,fract(along*.173));
 line*=smoothstep(4.57,5.2,centre);
 float strip=max(zebra,max(mark,line));
 strip*=1.-smoothstep(.089,.46,pixel);
 float chips=near*(.055+.17*(1.-dirt)+.53*(1.-smoothstep(.1,.311,grain)));
 paint=mix(paint,mix(vec3(.97,.932,.838),vec3(.98,.702,.237),mark),strip*(1.-chips));
 polish=.093*track+.641*runoff;
 return paint*(1.-.26*seam*near);
}
vec3 pantiles(vec2 uv,vec3 paint,float grain,float d){
 vec2 tiles=uv*vec2(4.315,2.868);
 float near=1.-smoothstep(.325,1.691,max(fwidth(tiles.x),fwidth(tiles.y)));
 float rim=fract(tiles.y);
 float ridge=cos(tiles.x*6.2831853);
 float tooth=1.-smoothstep(.0,.16,rim);
 float rain=hash(floor(tiles+vec2(.5,.0)));
 float moss=noise(vec2(tiles.x*.51,tiles.y*.127));
 float tone=1.+.203*ridge-.274*tooth+.252*(rain-.47);
 paint*=1.+.233*(moss-.54)+.393*(grain-.49)+(tone-1.)*near;
 return paint;
}
`
