// Extend real-time shadows across town outside the near shadow maps.
// A box projects to a six-sided shape, the Minkowski sum of its base
// rectangle and the displacement from the light. Test its three pairs
// of parallel edges directly. Visibility uses the same town survey as
// the models, eliminating a separate neighbourhood shadow texture.
export const pitch = 23.5
export const probes = 13
export const townShadows = `
float sunBox(vec2 delta,vec2 halfSize,vec2 fall,float softness){
 vec2 inside=abs(delta+.5*fall)-(.5*abs(fall)+halfSize);
 vec2 ortho=normalize(vec2(-fall.y,fall.x));
 float cut=abs(dot(delta,ortho))-dot(halfSize,abs(ortho));
 float dist=max(cut,max(inside.x,inside.y));
 return 1.-smoothstep(-softness,softness,dist);
}
float shadePost(vec2 delta,vec2 tail,vec2 tip,float width,float blur){
 vec2 span=tip-tail;
 vec2 off=delta+tail;
 float t=clamp(-dot(off,span)/max(.01,dot(span,span)),.0,1.);
 return 1.-smoothstep(width-blur,width+blur,length(off+t*span));
}
float civicShade(vec2 p,vec2 light,float aa){
 float a=.0;
 vec2 tower=p-vec2(-21653.647,29596.5);
 if(abs(tower.x)<1380.&&abs(tower.y)<1340.){
   a=shadePost(tower,vec2(.0),light*301.,13.38,aa+1.11);
   a=max(a,shadePost(tower,light*259.,light*323.,32.,aa+4.31));
   a=max(a,.66*shadePost(tower,light*319.,light*433.,3.4,aa+3.74));
   // Eight splayed legs meet under the observation gallery.
   if(max(abs(tower.x),abs(tower.y))<668.){
     for(int k=0;k<8;k++){
       float t=float(k)*.7853981634;
       vec2 v=vec2(sin(t),cos(t));
       a=max(a,.83*shadePost(tower,-39.*v,158.*light-8.*v,3.78,aa+1.53));
     }
   }
   vec2 terminal=tower-vec2(185.,91.);
   for(float k=-1.;k<=1.;k+=2.)
     a=max(a,sunBox(terminal-vec2(0.,112.*k),vec2(62.,63.),31.*light,aa+1.33));
 }
 vec2 twin=p-vec2(38216.851,5113.5);
 if(abs(twin.x)<1340.&&abs(twin.y)<1220.){
   for(float k=-1.;k<=1.;k+=2.){
     vec2 base=twin-vec2(k*92.,.0);
     a=max(a,sunBox(base,vec2(22.6),light*289.-vec2(k*16.,.0),aa+3.87));
   }
   for(int k=0;k<2;k++){
     vec2 slab=twin+light*(100.+125.*float(k));
     a=max(a,sunBox(slab,vec2(102.,7.4),13.*light,aa+1.87));
   }
 }
 return a;
}
float townShade(vec2 p,vec2 r,float d){
 float strength=day*(1.-.851*storm)*smoothstep(62.,117.,d)*(1.-smoothstep(7510.,18430.,d));
 if(strength<.014)return 1.;
 vec2 light=sun.xz/max(.299,sun.y);
 float aa=.437+min(9.,d*.000431);
 float shade=civicShade(p,light,aa);
 #ifndef ECONOMY
 vec2 cell=floor((p-vec2(laneShift(p.y),0.))/vec2(X,Z)+.5);
 float city=textureLod(towns,(cell+.5)/64.+.5,.0).r;
 if(abs(cell.y)<32.&&city>.5&&max(abs(r.x),abs(r.y))<713.&&shade<.98){
   float ratio=length(light);
   vec2 dir=light/ratio;
   float reach=244.*ratio+27.;
   // The centre of a 30 x 32 m tower is at least 32 x 28 m
   // from the edges of its query cell. Every crossing of a tower
   // has a sample within half of the 23.5 m interval.
   for(int i=0;i<${probes};i++){
     float stepM=float(i)*${pitch};
     if(stepM>reach||shade>.983)break;
     vec2 toLight=stepM*dir;
     vec2 here=p+toLight;
     float iz=floor((r.y+toLight.y)/56.+.5);
     if(abs(iz)>6.)continue;
     float z=cell.y*Z+56.*iz;
     float lane=cell.x*X+laneShift(z);
     float ix=floor((here.x-lane)/64.+.5);
     if(abs(ix)>6.)continue;
     float slot=64.+ix+6.+(iz+6.)*13.;
     vec2 page=(cell+32.)*16.+vec2(mod(slot,16.),floor(slot/16.));
     vec3 lot=textureLod(towns,(page+.5)/1024.,.0).gba*vec3(31.875,36.42857143,255.);
     if(lot.z<1.||lot.z>=249.)continue;
     vec2 delta=p-vec2(lane+64.*ix,z);
     float along=max(0.,-dot(delta,dir));
     if(along>=258.)continue;
     float f=1.-smoothstep(184.,258.,along);
     float ht=max(1.,lot.z-4.);
     float blur=aa+.0287*along;
     vec2 size=lot.xy*(.5-.058*smoothstep(15.,71.,along));
     shade=max(shade,f*sunBox(delta,size,ht*light,blur));
   }
 }
 #endif
 return 1.-.539*strength*shade;
}
`
