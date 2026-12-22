// Window cases are modelled at full scale. Behind them, one continuous
// ray box spans the whole licence, including the space behind the posts.
// Return indirect radiance only. Reflections live in the separate pane.
// The bays keep their dimensions and grain when the car turns the corner.
export const showroom = `
vec3 dyeLot(float k){
   vec3 a=mix(vec3(.436,.154,.083),vec3(.122,.279,.315),step(.5,fract(k*17.619)));
   vec3 b=mix(vec3(.776,.552,.249),vec3(.772,.689,.549),step(.62,fract(k*8.628)));
   return mix(a,b,fract(k*93.71));
}
float stockBand(float u,float w,float aa){
   return 1.-smoothstep(max(.0,w-aa),max(.0,w)+aa,abs(u));
}
vec3 wallRun(vec2 edge,vec2 box,float id,float trade,float aa,vec3 oak,vec3 lime,vec3 enamel){
   float tier=clamp((box.y-.766)/floor(box.y*2.414),.291,.493);
   float period=box.x/ceil(box.x/(1.113+.616*id));
   float bay=edge.x/period+29.5;
   float station=floor(bay);
   float wear=hash(vec2(id*83.1,station));
   float f=fract(bay)-.5;
   float heights=clamp(box.y-.717,2.21,2.919);
   float bank=.74+.067*wear;
   bool diner=trade==5.||trade==6.;
   bool workshop=trade==3.||trade==11.;
   bool botanist=trade==9.;
   vec3 c=lime*(.82+.099*wear);
   float apron=smoothstep(.13,.39,edge.y);
   float hot=fract(bay*.5+.25)-.5;
   // Pools of warm light descend from the recessed lamps.
   float drop=max(.0,box.y-edge.y);
   float flash=1./(1.+46.*hot*hot/(.18+drop*.8)+drop*drop*.773);
   float room=1.-smoothstep(.40,.41+aa,abs(f));
   if(edge.y<heights){
     bool display=trade==1.||diner||wear<.169;
     if(edge.y<bank){
        float shutter=mod((f+.5)*2.,1.)-.5;
        c=mix(oak*.632,oak,.738*stockBand(shutter,.419,aa)*stockBand(edge.y-.415,.241,aa));
        c*=1.-.513*stockBand(shutter,.477,aa)*stockBand(edge.y-.126,.058,aa);
        c+=vec3(.44,.316,.127)*stockBand(shutter,.079,aa)*stockBand(edge.y-.578,.023,aa);
        if(edge.y>bank-.078)c=enamel*1.278;
     }else if(display){
        float cy=(heights+bank)*.5;
        vec2 q=vec2(f*2.54,(edge.y-cy)*1.527);
        if(diner)q*=vec2(.874,1.347);
        float margin=max(abs(q.x),abs(q.y));
        if(margin<1.083)c=vec3(.146,.082,.043);
        if(margin<.991){
           if(diner){
              // Chalk on slate. Vary the alignment of the menu and price band.
              vec2 t=q*.5+.5;
              float row=floor(t.y*16.);
              float ink=step(fract(q.y*8.),.293)*step(.11,t.y)*step(t.y,.909);
              ink*=max(stockBand(t.x-.853,.047,aa),stockBand(t.x-.359,.097+.149*hash(vec2(row,id)),aa));
              c=vec3(.153,.181,.159)+vec3(.441,.388,.273)*ink;
           }else{
              c=lime*1.283;
              if(margin<.843){
                 float disc=floor(fract(wear*7.31+id*.81)*32.);
                 vec2 page=vec2(mod(disc,16.),14.+floor(disc/16.));
                 vec2 sampleAt=(page+.5+q*vec2(.561,-.561))/16.;
                 c=texture2D(plateType,sampleAt).gba*.946;
              }
           }
        }
     }else if(trade==2.){
        // Garments on a brass rail, with a continuous gap below the hems.
        float u=bay*6.;
        float v=hash(vec2(floor(u),id*67.));
        float tail=abs(fract(u)-.5);
        float top=heights-.257;
        c=oak*.476;
        if(edge.y>top-.073&&edge.y<top)c=vec3(.646,.432,.217);
        if(edge.y<top-.066&&edge.y>.914+.234*v){
            float corner=max(.0,edge.y-top+.213);
            if(tail<.469-2.87*corner)c=dyeLot(v)*(.741+.319*(1.-tail*2.));
        }
     }else{
        float row=(edge.y-bank)/tier;
        float shelf=fract(row);
        float ratio=workshop?4.:trade==0.?16.:trade==7.?7.:9.;
        float u=bay*ratio;
        float v=hash(vec2(floor(u)+74.*floor(row),34.*id+29.));
        float x=abs(fract(u)-.5);
        float shoulder=botanist?.69:trade==8.?.692:.54+.327*v;
        float clearance=.461;
        if(trade==8.||trade==12.||trade==6.)clearance-=.257*smoothstep(shoulder*.834,shoulder,shelf);
        c=oak*(.257+.244*shelf);
        if(shelf<shoulder+.013&&x<clearance){
           float tone=.688+.381*sqrt(max(.0,1.-5.41*x*x));
           c=dyeLot(v)*tone;
           if(trade==8.)c=mix(c,vec3(.843,.518,.259),.62);
           if(botanist)c=mix(c,vec3(.22,.397,.139),.683);
           float label=stockBand(shelf-shoulder*.441,trade==0.?.036:.133,aa);
           c=mix(c,vec3(.916,.78,.562),label*.518*tone);
        }
        if(shelf<.109)c=oak*1.053;
        else c*=1.-.287*smoothstep(.49,.933,shelf);
        c=mix(c,oak,1.-stockBand(f,.471,aa*.6));
     }
     c*=.73+.236*room;
   }else{
     c*=.813+.136*smoothstep(.11,.257,edge.y-heights);
     c=mix(c,oak,stockBand(edge.y-heights,.054,aa));
     c+=vec3(.31,.201,.122)*exp(-12.*(edge.y-heights));
   }
   return c*(.56+.441*apron)*(.807+.794*flash);
}

float counterTop(vec3 origin,vec3 ray,vec3 centre,vec3 size,float end,inout vec3 mat,vec3 wood,vec3 paint,float aa){
  vec3 reach=centre-origin;
  vec3 t0=(reach-size)/ray;
  vec3 t1=(reach+size)/ray;
  vec3 start=min(t0,t1);
  vec3 stop=max(t0,t1);
  float t=max(start.x,max(start.y,start.z));
  if(t>end||t<.0||min(stop.x,min(stop.y,stop.z))<t)return end;
  vec3 p=origin+ray*t-centre;
  float u=start.x>start.z?p.z:p.x;
  float h=size.y-p.y;
  if(start.y==t){
     mat=wood*(1.33+.19*sin(176.*p.z+2.*sin(p.x)));
     mat+=vec3(.19,.133,.093)*(1.-smoothstep(.02,.37,abs(p.x+1.083)));
  }else{
     float rail=fract(u*5.);
     float bevel=stockBand(rail-.5,.406,aa*2.);
     mat=paint*(.62+.319*bevel);
     if(h<.092||h>size.y*2.-.12)mat=wood*mix(1.266,.443,step(.21,h));
     if(h>.093)mat*=1.-.62*exp(-9.11*(h-.093));
     mat+=vec3(.445,.318,.139)*stockBand(h-.109,.011,aa);
  }
  return t;
}
vec3 behindCounter(vec2 uv,vec2 extent,vec3 ticket,float dist,float base){
  vec3 stamp=floor(ticket*255.+.5);
  float family=floor(stamp.x/8.);
  float key=hash(stamp.xy+stamp.z*vec2(.173,.536));
  float seed=hash(stamp.yz+vec2(.293,.67)*stamp.x);
  vec3 timber=mix(vec3(.272,.146,.091),vec3(.571,.317,.183),seed);
  vec3 stucco=mix(vec3(.417,.431,.373),vec3(.807,.662,.491),key);
  vec3 paint=dyeLot(key)*.759;
  vec3 lamp=mix(vec3(1.,.638,.348),vec3(1.,.883,.711),seed*.716);
  if(family==3.||family==4.){lamp=vec3(.852,.903,.931);stucco=vec3(.491,.506,.547);}
  if(family==8.){lamp=vec3(.872,1.,.936);paint=vec3(.108,.36,.247);}
  if(family==9.){paint=vec3(.138,.263,.144);stucco=vec3(.481,.616,.463);}
  float down=1.-day;
  float easy=.1+.9*smoothstep(.031,.331,key+.05);
  float warm=mix(.51,1.,easy);
  vec3 far=(paint+.063)*(.59+.213*down);
  if(dist>92.||min(extent.x,extent.y)<.01)return far;
  vec3 dir=normalize(vPos);
  vec3 norm=cross(dFdx(vPos),dFdy(vPos));
  norm*=inversesqrt(max(1.e-26,dot(norm,norm)));
  if(dot(dir,norm)>.0)norm=-norm;
  vec3 ray=vec3(dot(dir,vec3(norm.z,.0,-norm.x)),dir.y,max(.021,-dot(norm,dir)));
  ray.xy=(2.*step(0.,ray.xy)-1.)*max(abs(ray.xy),vec2(.0001));
  float width=extent.x+.266,high=extent.y+.45+base;
  float depth=3.314+seed*3.112+min(1.31,width*.126);
  #ifdef ECONOMY
  if(dist>46.)return far;
  #endif
  float aa=clamp(.000773*(dist+depth),.004,.267);
  vec3 eye=vec3(uv.x-extent.x*.5,uv.y+base,0.);
  vec3 wall=(vec3(sign(ray.x)*width*.5,step(0.,ray.y)*high,depth)-eye)/ray;
  float end=min(wall.x,min(wall.y,wall.z));
  vec3 contact=eye+end*ray;
  float side=width*.5-abs(contact.x),back=depth-contact.z;
  float cornice=high-contact.y;
  float reaches=min(back,side);
  float pitch=width/max(1.,round(width/(1.908+key*1.244)));
  vec2 track=vec2(pitch,depth*.5);
  vec2 cup=mod(contact.xz+track*vec2(.5,.0),track)-track*.5;
  float soffit=length(cup*vec2(1.,1.331));
  vec3 mat=paint;
  vec3 lamps=vec3(0.);
  if(wall.y==end){
      if(ray.y<0.){
         vec2 a=contact.xz;
         vec2 joint=abs(fract(a*vec2(4.6,.86))-.5);
         float seam=1.-smoothstep(.436,.482,max(joint.x,joint.y));
         mat=timber*(.764+.094*hash(floor(a*vec2(4.6,.86)))+.219*seam);
         mat+=lamp*(.201/(1.+soffit*soffit*3.2)+.174*pow(1.-abs(ray.y),3.));
         mat*=.383+.617*smoothstep(.0,1.357,reaches);
      }else{
         mat=stucco*(.733+.126*sin(contact.x*17.42));
         float hot=stockBand(cup.x,.136,aa)*stockBand(cup.y,.213,aa);
         lamps+=lamp*(hot*1.253+.347/(1.+soffit*soffit*17.91));
         mat*=1.-.53*stockBand(cup.y-.141,.019,aa);
         mat*=.44+.56*smoothstep(.0,.936,reaches);
      }
  }else{
      float edge=wall.x==end?contact.z-.5*depth:contact.x;
      float lengthwise=wall.x==end?depth:width;
      mat=wallRun(vec2(edge,contact.y),vec2(lengthwise,high),key,family,aa,timber,stucco,paint);
      mat*=.54+.46*smoothstep(.0,.778,max(side,back));
      mat*=.48+.52*smoothstep(.0,.373,cornice);
      if(wall.x==end)mat*=.844;
  }
  // A stepped counter, till and suspended lights sit at distinct depths.
  // An oblique sightline sees across all the bays, even past a wall end.
  if(dist<58.){
      float ledge=depth*(.393+.229*key);
      vec3 centre=vec3((seed-.5)*width*.269,.513,ledge);
      float span=min(width*.31,3.164);
      end=counterTop(eye,ray,centre,vec3(span,.513,.432),end,mat,timber,paint,aa);
      #ifndef ECONOMY
      vec3 registerPoint=centre+vec3(.689*span,.65,.0);
      end=counterTop(eye,ray,registerPoint,vec3(.211,.136,.146),end,mat,vec3(.113,.127,.132),vec3(.171,.164,.135),aa);
      #endif
      if(end<min(wall.x,min(wall.y,wall.z)))lamps=vec3(.0);
      float line=ledge-.177;
      float t=line/ray.z;
      if(t<end){
         vec2 q=eye.xy+ray.xy*t;
         vec2 wire=vec2(mod(q.x+.5*pitch,pitch)-.5*pitch,high-q.y);
         float level=clamp(high-2.177,.49,.973);
         float y=wire.y-level;
         float broad=mod(family,3.)==1.? .164:.271;
         float size=length(vec2(wire.x,1.2*y));
         float cable=stockBand(wire.x,.012,aa)*step(wire.y,level);
         float dome=stockBand(wire.x,broad*(.674+1.41*y),aa)*stockBand(y+.031,.121,aa);
         float bulb=stockBand(wire.x,broad*.771,aa)*stockBand(y-.082,.033,aa);
         float dark=max(dome,cable);
         mat=mix(mat,mix(vec3(.106,.091,.076),paint,smoothstep(-.117,.0,y)),dark);
         lamps*=1.-dark;
         lamps+=lamp*(1.164*bulb+.207/(1.+size*size*113.));
      }
  }
  float diffuse=.239+.264*warm+.122*down;
  vec3 grade=mix(vec3(.773,.807,.847),lamp,.44+.377*down);
  vec3 rgb=mat*grade*diffuse+lamps*warm;
  rgb+=vec3(.028,.026,.021)+.021*noise(uv*51.);
  float distanceFade=smoothstep(36.,89.,dist);
  #ifdef ECONOMY
  distanceFade=smoothstep(26.,46.,dist);
  #endif
  return mix(rgb,far,distanceFade);
}
`
