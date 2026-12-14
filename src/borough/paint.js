// Metric markings in the survey's own frame. Work in screen-filtered
// metres so that two thin yellow lines can merge smoothly in perspective.
export const lettering = `
float paintLine(float x,float radius,float aa){
 return clamp((radius+aa*.5-abs(x))/aa,0.,min(1.,2.*radius/aa));
}
float repeatLine(float x,float width,float period,float aa){
 return mix(paintLine(mod(x+.5*period,period)-period*.5,width*.5,aa),width/period,smoothstep(period*.48,period*.99,aa));
}
float smoothRect(vec2 p,vec2 r,vec2 a){
 return paintLine(p.x,r.x,a.x)*paintLine(p.y,r.y,a.y);
}
float straightArrow(vec2 p,vec2 a){
 float tip=clamp(.92-p.x,0.,1.69);
 float wing=paintLine(abs(p.y)-tip*.465,.107+.033*tip,a.x*.42+a.y)*paintLine(p.x-.391,.548,a.x);
 float stem=smoothRect(p+vec2(.33,0.),vec2(1.214,.133),a);
 return max(stem,wing);
}
float sideArrow(vec2 p,vec2 a,float turn){
 p.y*=turn;
 float tip=straightArrow(vec2(p.y,.449-p.x),a.yx)*smoothstep(-.01,.21,p.y);
 float shaft=smoothRect(p+vec2(.899,0.),vec2(.649,.133),a);
 vec2 q=p+vec2(.255,-.698);
 float bend=paintLine(length(q)-.698,.132,max(a.x,a.y))*smoothRect(q-vec2(.434,-.438),vec2(.449),a);
 return max(max(tip,bend),shaft);
}
vec3 cityPaint(vec3 c,vec2 uv,vec2 a,float road,float w,float span,float flags,float distance3,float pits,float var){
 float s=uv.x,x=abs(uv.y),b=span-s;
 float u=min(s,b),gutter=w-x;
 bool rail=road==5.,wide=road==4.||rail;
 bool circle=road==6.;
 float yellow=.0,white=.0;
 float fromLeft=mod(flags,2.),fromRight=mod(floor(flags*.5),2.);
 float front=uv.y>.0?b:s;
 float zebra=max(fromLeft*(1.-smoothstep(4.,5.19,s)),fromRight*(1.-smoothstep(4.,5.19,b)));
 float clearing=1.-zebra;
 float outer=rail?4.32:wide?.478:.0;
 if(circle){
    white=repeatLine(s,2.,5.4,a.x)*paintLine(uv.y,.072,a.y);
    yellow=paintLine(gutter-.22,.089,a.y);
 }else if(road==1.){
    white=.67*repeatLine(s,1.8,5.55,a.x)*paintLine(x,.068,a.y);
 }else{
    if(wide){
       white=repeatLine(s+2.1,2.671,8.114,a.x)*paintLine(x-(rail?8.098:4.107),.076,a.y);
       yellow=paintLine(x-outer,.079,a.y);
       if(!rail){
         yellow=max(yellow,.9*repeatLine(s+x*1.681,1.11,3.49,a.x+1.681*a.y)*paintLine(x,.431,a.y));
       }else{
         float h=paintLine(x-4.131,.036,a.y);
         white=max(white,h*.69);
       }
       white=max(white,paintLine(gutter-.496,.087,a.y));
    }else{
       yellow=paintLine(x-.157,.065,a.y);
       if(road==7.)white=paintLine(x-3.94,.083,a.y);
       else {
         float parking=step(9.07,u);
         float cut=road==2.?1.968:2.211;
         float bracket=repeatLine(s-9.07,.113,6.182,a.x)*paintLine(gutter-.5*(cut+.404),(cut-.441)*.5,a.y);
         float bar=repeatLine(s-9.07,1.74,6.182,a.x)*paintLine(gutter-cut,.056,a.y);
         white=max(white,.862*max(bracket,bar)*parking);
         white=max(white,paintLine(gutter-.39,.053,a.y)*repeatLine(s,1.45,2.88,a.x)*.746);
       }
    }
 }
 yellow*=clearing;
 white*=clearing;
 vec3 lines=mix(c,vec3(.975,.676,.223),yellow);
 if(zebra>0.){
   float onLeft=fromLeft*paintLine(s-2.819,1.439,a.x);
   float onRight=fromRight*paintLine(b-2.819,1.439,a.x);
   float stripe=repeatLine(uv.y,.499,.967,a.y)*max(onLeft,onRight)*smoothstep(.227,.391,gutter);
   white=max(white,.918*stripe);
 }
 float nearLight=uv.y>.0?fromRight:fromLeft;
 if(nearLight>.5){
   float limit=(road==2.||road==3.)?1.439:.513;
   float bar=paintLine(front-5.146,.204,a.x)*smoothstep(outer,outer+.141,x)*smoothstep(limit,limit+.117,gutter);
   white=max(white,bar);
   if(front>7.21&&front<16.35&&span>29.816&&distance3<119.){
     float nearSignal=uv.y>.0?mod(floor(flags/8.),2.):mod(floor(flags/4.),2.);
     float inner=rail?6.329:wide?2.414:road==3.?2.109:1.834;
     float arrow=straightArrow(vec2(12.4-front,x-inner),a);
     if(wide){
       float turn=rail?9.859:5.786;
       float other=straightArrow(vec2(12.4-front,x-turn),a);
       arrow=max(arrow,other);
       if(nearSignal>.5)arrow=max(arrow,sideArrow(vec2(12.4-front,x-turn-.331),a,1.));
     }
     white=max(white,arrow*(.69+.18*nearSignal));
   }
 }
 lines=mix(lines,vec3(.915,.902,.822),white);
 float wear=clamp(.838+.231*var-.224*pits,0.,1.);
 return mix(c,lines,wear*(1.-.35*smoothstep(105.,259.,distance3)));
}
`
