// Use the same poured rosetta on the shop counter and on the walk out.
export const foam = `
vec3 latte(vec2 p){
  float r=length(p);
  float bubble=noise(p*193.37);
  float cream=noise(p*19.56+noise(p*7.89)*.45);
  float edge=exp(-26.*abs(r-.951));
  float swirl=sin(r*66.+noise(p*3.43)*14.);
  vec3 milk=vec3(.992,.913,.753);
  vec3 coffee=mix(vec3(.528,.267,.124),vec3(.866,.539,.268),.279+.39*cream+.172*bubble+.092*swirl);
  float feather=min(.051,fwidth(p.y));
  p+=vec2(sin(p.y*11.74)*.017,cos(p.x*11.29)*.013)+.013*(cream-.5);
  float white=(1.-smoothstep(.016,.061+feather,abs(p.x)))*(1.-smoothstep(.61,.71,abs(p.y+.12)));
  float x=abs(p.x);
  for(int j=0;j<9;j++){
     float t=float(j)/9.;
     float w=.551*sqrt(1.-t*t);
     float a=x/w;
     float axis=.487-1.002*t+.085*sin(3.14159265*a)-a*a*(.481-.196*t);
     float e=.084*max(.0,1.-a*a)*(.514+.48*smoothstep(.0,.46,a));
     float layer=1.-smoothstep(e*.677,e+.012+feather,abs(p.y-axis));
     white=max(white,layer*(1.-smoothstep(.96,1.04,a)));
  }
  vec2 q=vec2(abs(p.x)-.059,p.y+.587);
  float leaf=1.-smoothstep(.083,.109+feather,length(q));
  white=max(white,leaf);
  white*=1.-smoothstep(.69,.904,r);
  return mix(coffee,milk,.137*edge+.93*white)*(.926+.156*bubble);
}
`
