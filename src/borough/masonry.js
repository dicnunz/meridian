export const ironwork = `
vec3 sewer(vec3 c,vec2 u,vec2 a,float rough,float d){
 // Slotted drain across the last 30 cm of the gutter.
 vec2 row=vec2(mod(u.x+6.684,16.681)-8.34,u.y-.237);
 if(abs(row.x)<.6&&abs(row.y)<.35){
    float outer=smoothRect(row,vec2(.414,.191),a);
    float throat=smoothRect(row,vec2(.361,.147),a);
    float grille=max(paintLine(row.y,.016,a.y),repeatLine(row.x,.029,.067,a.x));
    vec3 steel=vec3(.259,.229,.197)*(.918+.37*rough);
    vec3 gap=mix(vec3(.061,.066,.058),steel,grille);
    float lip=paintLine(abs(row.y)-.173,.011,a.y);
    c=mix(c,mix(steel+.092*lip,gap,throat),outer);
 }
 return c;
}
vec3 manhole(vec3 c,vec2 u,vec2 a,float rough,float d){
 float r=length(u);
 if(r>.655)return c;
 float aa=max(.005,max(a.x,a.y));
 float cover=paintLine(r,.377,aa);
 float area=paintLine(r,.475,aa);
 float edge=paintLine(r-.343,.01,aa);
 float rim=paintLine(r-.358,.008,aa);
 vec3 iron=vec3(.263,.249,.217)*(.918+.421*rough);
 c=mix(c,vec3(.174,.163,.141)*(.79+.552*rough),area*.526);
 if(cover>.0){
   vec2 b=mat2(.841,.541,-.541,.841)*u;
   float groove=max(repeatLine(b.x,.018,.068,aa),repeatLine(b.y,.016,.067,aa));
   float ring=max(paintLine(r-.172,.014,aa),paintLine(r-.309,.013,aa));
   float ridges=1.-smoothstep(.221,.236,r);
   float mark=smoothRect(b,vec2(.122,.039),vec2(aa));
   float grip=paintLine(length(abs(b)-vec2(.269,.026)),.024,aa);
   vec3 metal=iron*(1.21-.49*edge-.151*groove-.66*grip-.183*mark);
   metal+=vec3(.058,.053,.041)*(rim+ring);
   c=mix(c,metal,cover);
 }
 return c;
}
`
export const sidewalk = `
float honey(vec2 u,vec2 a){
 vec2 local=fract(u*15.)-.5;
 float ring=length(local);
 float mask=1.-smoothstep(.168,.278,ring);
 return (.216-.93*local.y+.068*local.x)*mask*(1.-smoothstep(.016,.113,max(a.x,a.y)));
}
vec3 footpath(vec2 u,vec2 a,float width,float ramp,float rough,float large,float d){
 float gutter=abs(u.y-.221);
 float rim=1.-smoothstep(.219-a.y*.5,.23+a.y*.5,u.y);
 float inner=max(u.y-.202,.0);
 float count=floor((width-.218)/.83+.41);
 vec2 repeat=vec2(1.278,(width-.224)/max(1.,count));
 vec2 slab=vec2(u.x+mod(floor(inner/repeat.y),2.)*.639,inner);
 vec2 tile=floor(slab/repeat);
 vec2 grid=(fract(slab/repeat)-.5)*repeat;
 float unit=hash(tile);
 vec2 grout=.5*repeat-abs(grid);
 float split=max(paintLine(grout.x,.0081,a.x),paintLine(grout.y,.0091,a.y));
 float bevel=max(paintLine(grout.x-.013,.011,a.x),paintLine(grout.y-.014,.011,a.y));
 vec3 colour=mix(vec3(.476,.493,.473),vec3(.648,.621,.561),unit*.61+large*.39);
 float ore=1.-smoothstep(12.,37.,d);
 float flaw=hash(tile*1.54+8.112)>.8?paintLine(abs(u.x-floor(u.x/1.278)*1.278)-.672+.41*u.y+.141*rough,.008,a.x+a.y)*ore:0.;
 colour*=.921+rough*.473+large*.114-.291*split+.059*bevel*sign(grid.y)-.215*flaw;
 vec3 curb=vec3(.639,.623,.583)*(.89+large*.157+.68*rough-.381*repeatLine(u.x,.019,1.072,a.x));
 colour=mix(colour,curb,rim);
 float groove=paintLine(gutter,.014,a.y);
 colour*=1.-.258*groove-.267*exp(-27.*u.y);
 if(ramp>.981&&u.y<1.186){
   vec2 teeth=vec2(u.x,u.y-.62);
   float seam=max(repeatLine(teeth.x,.016,.31,a.x),repeatLine(teeth.y,.016,.31,a.y));
   vec3 gold=vec3(.818,.581,.218)*(.961+.67*rough+.081*large-.26*seam+honey(u,a));
   colour=mix(colour,gold,paintLine(teeth.y,.341,a.y));
 }
 return colour;
}
`
export const stationSetts = `
vec3 sett(vec2 u,vec2 a,float rough,float large,float type,float flags,float d){
 float w=abs(u.y);
 if(type==13.){
    float key=mod(floor((w+.067)*5.8),2.)*.163;
    float gap=max(repeatLine(u.x+key,.013,.318,a.x),repeatLine(w+.067,.012,.174,a.y));
    vec3 brick=mix(vec3(.453,.416,.348),vec3(.328,.317,.281),hash(floor(vec2((u.x+key)/.318,w/.174))));
    brick*=.887+.212*large+.652*rough-.241*gap;
    brick*=1.-.23*exp(-7.2*abs(w-.731));
    float bed=paintLine(w-.731,.119,a.y);
    brick=mix(brick,vec3(.14,.131,.121),bed);
    float strip=paintLine(w-.731,.039,a.y);
    return mix(brick,vec3(.52,.52,.49),strip);
 }
 if(type==14.){
    float crown=smoothstep(.683,.695,w)*(1.-smoothstep(.756,.786,w));
    float bond=repeatLine(u.x,.016,9.1,a.x);
    float cut=paintLine(w-.669,.025,a.y);
    vec3 rail=mix(vec3(.228,.186,.136),vec3(.616,.609,.552),crown);
    return mix(rail*(.984+.161*rough-.291*bond),vec3(.048,.042,.034),cut);
 }
 if(type==15.){
    vec3 c=texture2D(grass_ground,u*.187).rgb*vec3(.652,1.024,.624);
    return c*(.9+.21*large);
 }
 if(type==16.){
    vec3 c=vec3(.609,.597,.542);
    float line=repeatLine(u.x,.02,1.073,a.x);
    c*=1.+.147*(large-.5)+.41*rough-.19*line;
    c=mix(c,vec3(.941,.729,.19)*(.97+honey(u,a)+.274*rough),paintLine(w-1.846,.19,a.y));
    return mix(c,vec3(.224,.287,.246),paintLine(w-3.892,.089,a.y));
 }
 return vec3(.324,.311,.28)*(.85+rough);
}
`
