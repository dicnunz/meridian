// One colour recipe, at street and reading scale. Units stay in metres.
export const dyeColours = `
vec3 sampleDye(float sequence){
  float i=mod(floor(sequence),12.);
  if(i<1.)return vec3(.784,.341,.211);
  if(i<2.)return vec3(.189,.483,.482);
  if(i<3.)return vec3(.846,.619,.267);
  if(i<4.)return vec3(.271,.366,.487);
  if(i<5.)return vec3(.943,.852,.678);
  if(i<6.)return vec3(.462,.549,.394);
  if(i<7.)return vec3(.621,.263,.252);
  if(i<8.)return vec3(.266,.212,.193);
  if(i<9.)return vec3(.713,.448,.278);
  if(i<10.)return vec3(.239,.317,.303);
  if(i<11.)return vec3(.619,.374,.448);
  return vec3(.164,.162,.152);
}
`
export const fabricAndGrain = `
vec3 counterGrain(vec3 wood,vec2 s){
    if(facetInfo.x<facetInfo.y)s=s.yx;
    vec2 offset=vec2(dot(point.xz,vec2(.172,.613)),point.y*.513);
    vec2 grain=s*vec2(1.111,17.14)+offset;
    float d=noise(grain*.196);
    grain.y+=d*1.781;
    float v=noise(grain)+.429*noise(grain*3.971)+.24*noise(grain*11.26);
    return wood*(.729+.308*v+.067*d);
}
vec3 woven(vec3 thread,vec2 q,float layer){
    vec2 freq=q*vec2(1017.783,1143.218);
    float close=1.-smoothstep(.62,2.726,max(fwidth(freq.x),fwidth(freq.y)));
    float weft=(cos(freq.x)*.091+sin(freq.y)*.088)*close;
    float pattern=sin(q.x*12.47)*sin(q.y*15.15);
    float wool=noise(q*49.68);
    float noiseG=noise(q*191.63);
    float fibre=1.-smoothstep(.004,.014,max(fwidth(q.x),fwidth(q.y)));
    return thread*(.893+.217*wool+fibre*(.132*(noiseG-.5)+weft)+.084*layer*pattern);
}
`
export const inkAndGlaze = `
  if(m==122.) {
     colour=printFace(mark.rgb,q,sequence,gloss,emission);
  }else if(m>=123.&&m<=137.){
     vec3 pigment=sampleDye(sequence);
     float speckle=noise(plane*113.312);
     float dirt=noise(plane*51.526);
     if(m==123.||m==124.||m==126.||m==127.||m==131.||m==134.)colour*=pigment;
     if(m==123.){gloss=.565;colour*=.961+.084*speckle;}
     if(m==124.){gloss=.138;colour*=.884+.187*speckle+.11*grain;}
     if(m==125.){gloss=.753;metal=vec3(.862,.883,.937);}
     if(m==126.){gloss=.376;colour*=.871+.221*dirt;metal=pigment*1.243;}
     if(m==127.||m==135.){
        gloss=.536+.049*grain;
        float base=.987+.073*sin(153.*q.y)+.147*grain+.118*(dirt-.5);
        float bands=smoothstep(.524,.583,sin(q.y*53.848+1.4));
        colour*=base;
        colour=mix(colour,colour*vec3(.663,.77,.812),bands*.435);
     }
     if(m==128.||m==129.) {
        float bake=noise(plane*9.286+sin(sequence));
        colour*=.759+.233*bake+.166*dirt+.227*grain;
        float cut=noise(plane*133.813+bake);
        colour*=1.-.32*(1.-smoothstep(.091,.23,cut));
        if(m==128.)colour+=vec3(.18,.151,.118)*smoothstep(.643,.873,speckle);
        gloss=m==129.?.174:.056;
     }
     if(m==130.) {
        float code=mod(floor(sequence),5.);
        vec3 dye=code<1.?vec3(1.,.413,.236):code<2.?vec3(.882,.205,.153):code<3.?vec3(.974,.712,.214):code<4.?vec3(.978,.876,.718):vec3(.953,.527,.614);
        colour*=dye;
        emission=.173*colour;
        gloss=.093;
     }
     if(m==131.)colour=woven(colour,q,.0);
     if(m==132.) {colour*=.71+.541*dirt;gloss=.143;emission=.121*colour;}
     if(m==133.){
        float n=mod(sequence,9.);
        vec3 silk=mix(vec3(1.),pigment*1.117,.269);
        colour*=silk;
        gloss=.274;
        emission=colour*(n<1.?.035:.31+.067*sin(sequence));
     }
     if(m==134.){colour*=.816+.256*speckle+.192*grain;}
     if(m==136.){gloss=.317;metal=vec3(.815,.896,.957);}
     if(m==137.){
        vec2 uv=q-.5;
        float r=length(uv);
        colour=mix(vec3(.116,.284,.287),vec3(.258,.124,.256),smoothstep(.1,.5,r));
        colour*=.273+.51*smoothstep(.117,.329,r);
        float spot=pow(max(.0,1.-length((uv+vec2(.13,.17))*vec2(3.,9.))),2.);
        float ring=exp(-61.*abs(r-.326));
        emission=vec3(.613,.874,.981)*(.096*ring+.63*spot);
        gloss=.766;
     }
  }`
