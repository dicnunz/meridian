// Break the silhouette along clusters of leaves. The pattern belongs
// to each twig and card, so a panning shot cannot reveal an ordered
// grid fixed to the display. A small overlap bridges the open areas
// below the new canopy as the old tree gives up its last branches.
const threshold = `
  // Two oblique coordinates preserve detail across the leaf height.
  float density=.0;
  for(int stepNo=0;stepNo<2;++stepNo){
    vec2 f=fract(knots);
    f*=f*(3.-2.*f);
    vec4 cell=mod(floor(knots).xyxy+vec4(31.,43.,32.,44.),289.);
    vec4 m=cell.xzxz*(cell.yyww+.153)+cell.yyww*.13;
    vec4 h=fract((fract(m*.0737)+.1073)*(m*.1287+4.1347));
    density+=mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)*(stepNo==0?.641:.359);
    knots=knots*1.97+5.87;
  }`
export const crownChange = `
  if(kind<.0){
    if(fade>.869)discard;
  }else if(fade>.001){
    vec2 knots=thicket.xy+thicket.z*vec2(.618,-.776);
    ${threshold}
    float hold=smoothstep(.122,.853,density);
    if(fade>.041+.958*hold)discard;
  }`
export const change = `
  if(fade<.999){
    if(fade<=.001)discard;
    vec2 knots=fract(leaf.xy*vec2(4.,3.))*vec2(243.,297.)+climate.xy*11.;
    ${threshold}
    if(fade<=.927*smoothstep(.163,.882,density))discard;
  }`
export const quick = `
  if(tile.a<.36)discard;
  ${change}`
