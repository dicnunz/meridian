// A serviceable two-piece casting. The rectangular flange is offset on
// narrow pavements, but the slotted iron plates meet under the trunk.
// Return the open fraction so the slots can't reflect a sheet of sky.
export const ironwork = `
float wellGrille(vec2 p,float aa,float d,float pick,float pore,float grain,inout vec3 stone,inout float height) {
  vec2 q=p+vec2(.0,.174);
  vec2 edge=vec2(.771,.464)-abs(q);
  float side=min(edge.x,edge.y);
  if(side<-.126||d>59.)return .0;
  float fade=1.-smoothstep(36.,59.,d);
  float band=fade*smoothstep(-aa,aa,side);
  float rim=chaseLine(side-.017,.0141,aa);
  float lip=chaseLine(side-.029,.003,aa);
  float rib=chaseLine(side-.053,.011,aa);
  float cut=chaseLine(side-.042,.0046,aa);
  float line=chaseLine(side+.007,.009,aa);
  float split=chaseLine(p.x,.004,aa);
  float r=length(p);
  float hole=1.-smoothstep(.236-aa,.244+aa,r);
  float barrel=chaseLine(r-.261,.019,aa);
  float staple=chaseLine(r-.268,.004,aa);
  // Radial slots have rounded-off ends. A runner picks up the load
  // from the spokes on each side, with the latch beside the seam.
  float angle=atan(p.y,p.x+.00013);
  float a=angle*11.4591559;
  float t=abs(fract(a+.5)-.5)*r*.08726646;
  float radial=1.-chaseLine(t,.0067,aa);
  float inner=1.-smoothstep(.355-aa,.358+aa,r);
  float bar=chaseLine(mod(r-.162,.111)-.0555,.0085,aa);
  float halfSlot=chaseLine(mod(p.x+.024,.048)-.024,.013,aa);
  float herring=chaseLine(mod(p.y-.046,.113)-.0565,.0085,aa);
  float vent=mix(halfSlot*(1.-herring),radial*(1.-bar),inner);
  float ribs=max(max(rib,barrel),max(chaseLine(p.x,.025,aa),chaseLine(r-.356,.014,aa)));
  vent*=smoothstep(.061,.071,side)*smoothstep(.266,.283,r)*(1.-ribs);
  vec2 dw=abs(abs(q)-vec2(.694,.397));
  float seat=length(dw);
  seat=min(seat,length(abs(q)-vec2(.032,.403)));
  float cap=1.-smoothstep(.011-aa,.014+aa,seat);
  float lock=chaseLine(seat-.017,.0059,aa);
  float slit=chaseLine(dw.x+dw.y-.008,.0025,aa)*cap;
  float dull=1.-smoothstep(.007,.032,aa);
  float metal=.165+.065*pick+.061*pore+.227*grain;
  vec3 iron=vec3(.873,.967,1.)*metal;
  iron+=vec3(.094,.033,.008)*smoothstep(.55,.859,pore+.7*grain);
  iron*=1.+.41*rim+.21*rib+.34*barrel+(.71*lip+.46*staple)*dull;
  iron*=1.-max(max(split,lock),cut)*.865;
  iron=mix(iron,vec3(.037,.027,.021)*(.923+.57*grain),vent);
  iron=mix(iron,vec3(.48-.32*slit),cap*dull);
  float litter=smoothstep(.337,.491,pore*.38+grain+.113);
  vec3 soil=mix(vec3(.058,.044,.026),vec3(.294,.157,.057),litter);
  soil*=.54+1.11*grain+.23*pore;
  iron=mix(iron,soil,hole);
  stone*=1.-fade*(.53*line+.168*(1.-smoothstep(.0,.12,-side)));
  stone=mix(stone,iron,band);
  height+=band*(.0037*(rim+rib+barrel)+.004*cap-.009*max(hole,vent)-.0037*max(split,cut));
  return band*max(hole,vent);
}
`
