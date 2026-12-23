import {tail} from './bounds.js'
// The old wash tiles on either side of the weir are pigmented clay.
// The pattern changes handedness on opposite banks. The border stops
// at each gangway and carries through the return at its terminal tile.
export const inlaidWalk=`
#ifdef POLISHED
// Sixteen scanned half-metre flags. Draw a different stone, rotation
// and firing per square. Sample across the measured grout centres.
// Rotate surface derivatives, relief and the eye ray with the grain.
mat2 selectFlag(vec2 q,out vec2 origin,out vec2 stretch,out float firing){
 vec2 index=floor(q*4.);
 float serial=floor(16.*grit(index+.3796));
 firing=grit(index+vec2(-13.71,6.87));
 int i=int(mod(serial,4.)),j=int(serial*.25);
 const float x[5]=float[5](.0,237.5,476.,716.5,960.);
 const float y[5]=float[5](.0,241.,481.,720.,960.);
 origin=vec2(x[i]+x[i+1],y[j]+y[j+1])*(1./1920.);
 stretch=vec2(x[i+1]-x[i],y[j+1]-y[j])*(1./240.);
 float side=grit(index+3.375);
 float across=side>.5?-1.:1.;
 float vertical=fract(2.*side)>.5?1.:-1.;
 return fract(4.*side)>.5?mat2(across,.0,.0,vertical):mat2(.0,across,vertical,.0);
}
float edgeBand(float d,float r,float aa){
 return 1.-smoothstep(r-aa,r+aa,d);
}
float inlay(vec2 qWorld,float grain,float stain,float pit,vec2 bump,float aa,
   inout vec3 base,inout vec3 normal,inout float roughness,inout float occl){
 float offset=qWorld.x-${(tail.left+tail.right)*.5};
 float crossway=abs(offset)-${(tail.right-tail.left)*.5};
 float f=crossway-.468;
 if(abs(f)>.205+aa||aa>.077)return .0;
 float z=abs(qWorld.y);
 float end=min(24.8-z,min(min(z,abs(z-9.6)),abs(z-21.6))-1.2);
 if(end< -aa)return .0;
 float axis=sign(offset);
 float across=abs(f);
 float coverage=edgeBand(max(across,.2-end),.2,aa);
 float wear=crease(qWorld*vec2(2.51,2.87));
 float swirl=qWorld.y+axis*.00176*(.6-stain);
 // A decorated pair of 20 cm squares. Each was laid separately.
 vec2 pos=vec2(swirl,crossway-.268);
 vec2 tile=floor((pos+.00039)/.2);
 float serial=grit(tile+.926*axis);
 vec2 placement=vec2(serial,grit(tile+19.47))-.5;
 vec2 t=fract((pos+.00039)/.2)*.2-.1;
 float g=.1-max(abs(t.x),abs(t.y));
 float noise=crease(pos*93.14);
 // The decorated strips replace the flags under them. Do not carry
 // the 50 cm grid through the smaller joints of the inlay.
 vec2 grid=abs(fract(qWorld*2.)-.5);
 float lineVoid=smoothstep(.451,.487,max(grid.x,grid.y));
 grain=mix(grain,.441+.229*noise,lineVoid);
 bump*=1.-.827*lineVoid;
 float chips=pow(max(.0,1.221-noise-.47*grain),4.);
 float n=crease(vec2(qWorld.x+qWorld.y*.143,qWorld.y-.311*qWorld.x)*57.);
 float nick=.00088+.00078*serial+.00215*chips;
 float healthy=smoothstep(nick-.48*aa,nick+.0019+.76*aa,g);
 float scuff=.44*wear+.28*stain+.16*grain+.12*n;
 float corner=.1-min(abs(t.x),abs(t.y));
 float rim=1.-smoothstep(.003,.022+.033*chips,corner);
 float pock=min(n*.8+.41*grain,noise*.559+.263*wear+.183*grain);
 float erosion=smoothstep(.167,.371,pock+.149*(pit-.5)+.196*(serial-.5)-.131*rim);
 erosion*=smoothstep(.158,.392,scuff+.251*pit-.179*chips);
 vec3 iron=vec3(.109,.158,.144),cream=vec3(.846,.777,.584);
 vec3 honey=vec3(.644,.43,.173),green=vec3(.197,.374,.344);
 vec3 field=mix(green,vec3(.219,.341,.382),.5+.286*axis);
 float narrow=min(end, .2-across);
 // A pair of glazed lines tied by a running wave, in earth pigments.
 float u=swirl*15.707963*axis+.0054*placement.x;
 float crest=.0651*sin(u);
 float edge=f+.0024*placement.y+.0017*(grain-.5);
 float d=abs(edge-crest);
 float line=edgeBand(d,.044,aa);
 vec3 clay=mix(field,iron,line);
 clay=mix(clay,cream,edgeBand(d,.036,aa));
 clay=mix(clay,field*.831,edgeBand(d,.015,aa));
 clay=mix(clay,honey,edgeBand(d,.0052,aa));
 // Ochre droplet in each hollow. Fine dark keyline in the glaze.
 vec2 shell=vec2(t.x,.094+sign(crest)*edge);
 float l=length(vec2(shell.x,abs(shell.y*.927)+.51*abs(shell.x)));
 vec2 petal=vec2(abs(shell.x),shell.y);
 float stem=length(vec2(petal.x*2.76,petal.y-.005));
 vec2 barb=petal-vec2(.015,-.003);
 float dart=length(vec2((barb.x-.56*barb.y)*2.18,barb.y*1.47));
 float bead=min(stem,dart);
 clay=mix(clay,iron,edgeBand(l,.052,aa));
 clay=mix(clay,cream,edgeBand(bead,.033,aa));
 clay=mix(clay,honey,edgeBand(bead,.017,aa));
 clay=mix(clay,iron,edgeBand(narrow,.054,aa));
 clay=mix(clay,cream,edgeBand(abs(narrow-.042),.0057,aa));
 clay=mix(clay,honey,edgeBand(abs(narrow-.024),.0093,aa));
 clay=mix(clay,field*.814,edgeBand(narrow,.011,aa));
 // A repair might be a plain square from a different firing.
 clay=mix(clay,mix(green*.712,vec3(.359,.353,.283),wear),step(.969,serial));
 clay*=.519+.336*grain+.323*scuff+.136*placement.y+.137*n;
 float glaze=healthy*erosion;
 float lace=(1.-smoothstep(.009,.028,aa));
 vec3 bare=mix(vec3(.248,.213,.181),base*.967,.617*erosion+.216*wear);
 vec3 tiling=mix(bare*(.697+.437*n),clay,glaze);
 tiling=mix(vec3(.367,.376,.286)*(.8+.26*grain),tiling,lace);
 base=mix(base,tiling,coverage*(.832+.121*serial));
 occl*=1.-.29*coverage*(1.-glaze)*lace;
 vec2 lip=abs(t.x)>abs(t.y)?vec2(0.,sign(t.x)):vec2(sign(t.y)*axis,.0);
 float flake=edgeBand(abs(g-.0032),.0014,aa*.51+.0007)*lace;
 vec2 slope=bump*.398+.019*placement+.146*lip*flake+.066*lip*chips;
 vec3 shape=normalize(vec3(slope.x,1.,slope.y));
 normal=normalize(mix(normal,shape,.951*coverage));
 roughness=mix(roughness,.433+(.264*(1.-glaze))+.096*(serial-.5),coverage);
 return coverage;
}
#endif
`
