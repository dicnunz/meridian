// Cutout and shadow coverage read the same alpha channel at the native
// texture footprint. Mip levels represent the aggregate density of the
// frond instead of leaving sparkling pinholes over the platform.
export const leaves = `
attribute vec4 tint;
attribute vec3 roundNormal;
varying vec2 st;
varying vec3 local,curve,accent;
void main(){
 vec3 base=position;
 st=uv;
 float wind=sin(1.448*clock+.723*base.x+.568*base.z+.212*base.y);
 float draft=sin(.431*clock+base.z*.79+base.y*.13);
 float pulse=sin(3.991*clock+base.x*2.196+base.y*.818);
 base+=vec3(wind*.512+draft*.481,pulse*.091+wind*.198,draft*.336+pulse*.156)*tint.w;
 local=base;
 vec3 delta=modelMatrix[3].xyz-eye+base;
 float a=delta.x/R,s=sin(a*.5),r=R-(eye.y+delta.y);
 vPos=vec3(r*sin(a),delta.y+2.*r*s*s,delta.z);
 curve=roundNormal;
 accent=tint.rgb;
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
 placeDepth();
}`
export const frondMask = `
uniform sampler2D hothouse;
varying vec2 st;
void main(){
 if(texture2D(hothouse,st).a<.328)discard;
 gl_FragColor=vec4(0.);
}`
export const translucency = `
uniform sampler2D hothouse;
varying vec2 st;
varying vec3 local,curve,accent;
void main(){
 vec4 leaf=texture2D(hothouse,st);
 float aa=clamp(fwidth(leaf.a),.17,.489);
 if(leaf.a<.251)discard;
 float d=length(vPos);
 vec3 view=-vPos/max(.01,d);
 vec3 n=normalize(curve);
 if(dot(n,view)<0.)n=-n;
 vec3 pigment=leaf.rgb/max(.25,leaf.a);
 float masked=mirroring?.826:direct(vPos);
 float shadow=clamp((masked-.506)*2.024,.0,1.);
 float diffuse=dot(n,sun);
 float transmission=clamp(.32-diffuse,.0,1.);
 float scatter=abs(diffuse);
 float lustre=pow(max(.0,dot(n,normalize(sun+view))),25.);
 float facing=clamp(dot(n,view),.0,1.);
 float alignment=clamp(dot(-view,sun),.0,1.);
 float rim=pow(1.-facing,3.);
 float through=.31+.88*alignment;
 vec3 pigmentLight=pow(max(vec3(.012),pigment),vec3(1.18,1.119,1.132));
 float chl=dot(pigmentLight,vec3(.306,.613,.081));
 pigmentLight=mix(pigmentLight,vec3(chl),.213);
 pigmentLight*=vec3(1.064,.963,1.139);
 float heightFade=smoothstep(.683,1.691,local.y);
 float sky=.561+.148*n.y+.072*heightFade;
 vec3 bounce=vec3(.554,.486,.452)*(.257+.061*heightFade);
 vec3 baseLight=(sky*mix(vec3(.203,.352,.564),vec3(.82,1.025,1.137),day)+bounce);
 vec3 cloud=vec3(1.134,1.,.783)+gold*vec3(.218,.038,-.197);
 vec3 sunlight=cloud*(1.-.887*storm)*day;
 vec3 filterCol=mix(vec3(1.),vec3(1.38,1.15,.701)*through,transmission);
 vec3 key=sunlight*filterCol*(.147+.692*scatter)*shadow;
 vec3 c=accent*pigmentLight*(baseLight+key);
 c+=sunlight*(.167*lustre*(1.-transmission)+rim*.067)*shadow;
 c+=accent*vec3(.919,.836,.523)*pigment*rim*.237*max(.23,day);
 if(torch.w>.0){
   vec3 torchCol=lit(pigment)-mix(vec3(.125,.18,.29),vec3(1.04,1.,.94)+gold*vec3(.11,.005,-.13),day)*(1.-.34*storm)*pigment;
   c+=max(vec3(.0),torchCol)*accent;
 }
 if(eye.y>0.)c*=.754+.246*heightFade;
 finish(atmos(c,vPos),smoothstep(.247,.271+.719*aa,leaf.a));
}
`
