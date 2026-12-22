// Specular lobe for small turned objects. The angular coordinate of
// each lathe panel rounds the reflection through the facet boundary.
// Tall panes, the overhead strip and the amber floor are local sources.
// This shares the existing solid pass and needs no further textures.
export const glaze = `
void polish(float finish,vec2 uv,inout vec3 c,inout vec3 light) {
   vec3 eye=normalize(vPos);
   vec3 g=cross(dFdx(vPos),dFdy(vPos));
   vec3 n=g*inversesqrt(max(1.e-25,dot(g,g)));
   float a=uv.x*(1.-smoothstep(.19,.73,fwidth(uv.x)));
   n.xz+=a*vec2(n.z,-n.x)-.492*(a*a)*n.xz;
   vec3 r=reflect(eye,n);
   vec2 slope=vec2(r.x*.619 + r.z*.813,r.y);
   float edge=pow(clamp(1.+dot(n,eye),.0,1.),3.);
   float soft=max(.019,min(.421,length(fwidth(r))*.704));
   float bar=1.-smoothstep(.041,.059+soft,abs(slope.x-.433));
   float lantern=1.-smoothstep(.0,.081+soft,abs(r.y-.748));
   float horizon=1.-smoothstep(.0,.193+soft,abs(slope.x+.363));
   float flare=max(.0,(bar+.45*horizon)*(1.-smoothstep(.2,.75,abs(r.y-.23)))+.68*lantern);
   vec3 glint=vec3(.69,.75,.733)*(bar+edge*.49)+vec3(1.,.741,.469)*(lantern+.29*horizon);
   float nearby=1.-smoothstep(18.,38.,length(vPos));
   float scale=.25+.75*nearby;
   glint*=scale/(1.+soft*4.);
   float relief=noise(uv*vec2(231.,149.))-.5;
   if(finish==920.){
     // A thicker optical path around the rim catches the pale window twice.
     c*=.719+.312*smoothstep(-.72,.29,r.y)+.143*relief+.114*edge;
     c=mix(c,vec3(.669,.862,.891),.273*edge);
     light+=.834*glint+vec3(.27,.305,.324)*scale*(.15+.293*flare+.272*edge);
   }else if(finish==921.){
     c*=.937+.139*relief+.067*smoothstep(-.54,.611,r.y);
     light+=.267*glint+vec3(.169,.143,.114)*flare*nearby;
   }else{
     c*=.618+.342*smoothstep(-.51,.196,r.y)+.113*relief+.189*edge;
     light+=mix(glint*c,glint,.177)*1.07+vec3(1.,.736,.415)*c*(.161+.294*nearby*flare);
   }
}
`
