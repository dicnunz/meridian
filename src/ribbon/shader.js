import { pageStart, walkBase } from './pages.js'
// A fragment on a developed street looks up its cut in a two-level
// sparse directory. Vertex and bridge programs can discard this path.
export const walkMask = `
int footWord(int index){
  ivec4 entry=atlasEntry(index>>1);
  return atlasWord((index&1)==0?entry.rg:entry.ba);
}
int lanePage(int segment){
  int page=footWord(${pageStart * 2}+(segment>>4));
  if(page==0)return 0;
  int at=${pageStart * 2}-page;
  int mask=footWord(at);
  int unit=1<<(segment&15);
  if((mask&unit)==0)return 0;
  int prior=mask&(unit-1);
  // Rank in the occupancy mask. WebGL 2 has no bitCount intrinsic.
  prior-=(prior>>1)&21845;
  prior=(prior&13107)+((prior>>2)&13107);
  prior=(prior+(prior>>4))&3855;
  int offset=(prior+(prior>>8))&31;
  return footWord(at-1-offset);
}
vec2 walkStation=vec2(0.,-1.);
vec2 laneCut(int at,float t,bool bank){
  int segment=(at-${walkBase})>>1;
  int both=lanePage(segment);
  int cut=bank?both>>8:both&255;
  float w=cut==0?-1.:cut==255?1.:cut<128?t-float(cut)/128.:float(cut-127)/128.-t;
  return vec2(float(segment&127)+t,w);
}
`
