// Fine surface response in the face chart, shared by all near actors.
export const skinLight = `
    float room=smoothstep(.027,.074,pt.z);
    float head=smoothstep(-.013,.051,pt.y);
    float nose=portraitPatch(q,vec2(.001,.086),vec2(.013,.016));
    float bridge=portraitPatch(q,vec2(.002,.113),vec2(.0074,.023));
    float cheeks=portraitPatch(q,vec2(.042,.093),vec2(.022,.019));
    float chin=portraitPatch(q,vec2(.0,.032),vec2(.02,.012));
    float brow=portraitPatch(q,vec2(.031,.145),vec2(.025,.011));
    float orbit=portraitPatch(q,vec2(.031,.122),vec2(.023,.012));
    float temple=portraitPatch(q,vec2(.053,.12),vec2(.014,.011));
    float forehead=portraitPatch(q,vec2(.016,.161),vec2(.04,.017));
    float bags=portraitPatch(q,vec2(.033,.109),vec2(.019,.0061));
    vec2 chart=fract(tex*vec2(4.,3.))*vec2(512.,1024.);
    float age=step(.5,fract(tex.x*2.));
    float blush=step(.5,tex.x);
    float seed=identity.x+identity.z*14.;
    // The lips share a vertical atlas island. Both borders follow
    // the viseme as the lips part and the corners rise into a smile.
    float u=abs(chart.y-510.32)/24.95;
    float lipWidth=.742+.258*blush;
    float natural=blush*(.774+.22*identity.w);
    float cupid=mix(1.069,2.31,natural);
    float bow=(u-.234)*5.7;
    float roll=387.-15.69*lipWidth+(12.61*lipWidth)*u*u-cupid*exp(-bow*bow);
    float returnLine=389.+14.64*lipWidth-u*(3.5+8.824*u)*lipWidth;
    float edgeLine=max(max(roll-chart.x,chart.x-returnLine),24.*(u-.96));
    float aa=min(2.34,pixel*592.);
    float lips=room*(1.-smoothstep(-4.6+.86*natural-aa,2.7+aa,edgeLine));
    float rim=room*(1.-smoothstep(.21,1.56+aa,abs(edgeLine-1.09)));
    float lower=lips*smoothstep(389.,395.,chart.x);
    float seam=lips*(1.-smoothstep(.69,7.23,abs(chart.x-388.446)));
    float tint=.327+.136*identity.z+.407*natural;
    float blood=room*(.48*nose+.526*cheeks+.29*chin+.21*orbit+.13*brow);
    float freckles=.0,grain=.0,soft=.0,whiskers=.0,beard=.0,pore=.0,fine=.0;
    float groove=.0,line=.0;
    vec3 detail=n;
    #ifndef ECONOMY
    if(focus>.018){
      vec2 base=chart.yx*vec2(.000731,-.00058);
      float cloud=noise(plane*136.+seed)-.5;
      grain=noise(base*1228.+seed+cloud*.671)-.5;
      float freckleArea=room*(.75*cheeks+.57*nose+.25*chin);
      freckles=freckleArea*fleck(plane*236.,seed,pixel*159.)*(.161+.24*(.5+.5*identity.x));
      // A shorter, finer spatial band is kept for a glancing highlight.
      // Fade it out over its own footprint well before undersampling.
      fine=1.-smoothstep(.000088,.00031,pixel);
      vec2 rot=mat2(.841,.54,-.54,.841)*base;
      float grain2=noise(rot*2198.+seed+grain*.791)-.5;
      vec2 cells=rot*2065.+vec2(seed+grain*.445,cloud*1.29);
      vec2 tile=floor(cells);
      vec2 o=fract(cells)-.254-.491*vec2(hash(tile),hash(tile+4.17));
      float pit=dot(o,o);
      pore=exp(-pit*47.)*hash(tile+.832);
      vec2 radial=chart.yx-vec2(510.31,388.4);
      radial.x*=1.-.0124*abs(radial.y);
      float kink=noise(radial*vec2(.833,.22));
      float split=sin(radial.x*5.437+3.57*kink+1.33*sin(radial.x*.914))+.693*grain;
      groove=lips*(.903*smoothstep(.261,1.,split)*(.341+.693*kink)+.371*grain2);
      soft=focus*(.038*grain+.056*cloud+.043*fine*grain2-.072*pore*fine-.056*groove);
      // Shape variants occupy one column each. Follow the jaw, break
      // the line around the mouth and keep the five-o'clock tint local.
      if(tex.x<.5){
        float collar=(1.-smoothstep(.048,.082,q.y))*(1.-smoothstep(.057,.079,q.x));
        float jaw=(.076-.42*q.x+.093*abs(q.x-.023))+.011*(cloud-.081);
        float border=1.-smoothstep(jaw-.014,jaw+.006,q.y);
        float reach=smoothstep(.006,.033,q.y)*(1.-smoothstep(.051,.078,q.y));
        float density=smoothstep(-.547,.819,identity.y+.074*identity.z);
        beard=room*density*max(collar*border,.493*reach)*(1.-smoothstep(.076,.66,lips));
        whiskers=beard*(.196*fleck(plane*461.,seed,pixel*315.)+.107*noise(vec2(plane.x*1394.,plane.y*794.)));
        // Each guide tuft carries a much finer coat of short hairs in
        // the same chart. Their rake changes above the mouth.
        float pile=clamp((9.-materialTint.w)*22.22,.0,1.);
        pile*=(1.-smoothstep(.088,.105,q.y))*room*(1.-.85*lips);
        float spread=1.-smoothstep(.00021,.00083,pixel);
        vec2 comb=chart.yx-vec2(510.31,389.);
        float upper=(1.-smoothstep(29.,39.,abs(comb.x)))*(1.-smoothstep(-9.,1.,comb.y));
        float rake=sign(comb.x)*mix(-.087,.734,upper);
        float across=comb.x-rake*comb.y+.641*cloud+.376*sin(comb.y*.42);
        vec2 silk=vec2(across*2.83,comb.y*.26)+seed;
        float split=noise(silk)+.617*noise(silk*1.713+sin(silk.y));
        float vein=.616+.384*noise(comb*vec2(.714,.159));
        soft+=pile*(-.19+.114*cloud+.192*grain+.673*spread*(split-.814)*vein);
        whiskers*=1.-.719*pile;
        beard=max(beard,pile*.39);
      }

      float ageLines=.079+.32*age+.19*expression.w+.097*identity.y;
      float lift=forehead*ageLines*(.26+1.17*noise(q*vec2(53.,121.)));
      float wave=q.y*929.+.314*sin(q.x*224.)+3.17*noise(vec2(q.x*69.,q.y*59.))+q.x*79.+identity.w;
      float crease=sin(wave-.471*cloud);
      float smile=sin(1619.*(q.y-.114)+.437*sin(q.x*771.)+q.x*511.);
      line=room*(smoothstep(.809,1.,crease)*lift+smoothstep(.663,1.,smile)*temple*ageLines*(.48+expression.y));
      float relief=.000036*grain+.000066*cloud+.000023*fine*grain2-.000072*fine*pore-.000095*groove-.000164*line;
      // Height derivatives in metres. The tangent basis changes with
      // expression, so a highlight rolls around the glabella and cheeks.
      vec3 sx=dFdx(vPos),sy=dFdy(vPos);
      vec3 r1=cross(sy,n),r2=cross(n,sx);
      float det=dot(sx,r1);
      vec3 slope=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2);
      detail=normalize(n-slope*(.696*focus/max(abs(det),1.e-11)));
    }
    #endif
    // Melanin changes the diffuse response more than the oil film.
    float litArea=fill*(.6+.4*head);
    result*=1.+head*(soft+vec3(.063,-.046,-.037)*blood-.874*focus*freckles*vec3(.71,1.,1.17));
    result*=1.-focus*(vec3(.153,.107,.068)*beard+whiskers+.129*line);
    result*=1.-bags*room*vec3(.067,.089,.053);
    result*=1.+tint*lips*vec3(.096,-.061,-.019)-vec3(.121,.172,.142)*seam;
    result+=head*room*vec3(.02,.014,.023)*orbit*fill;
    result+=litArea*room*((.025+.019*natural)*rim*(1.-seam)+.013*lower)*vec3(.882,.602,.47);
    float scale=day*(1.-.69*storm);
    float shine=max(.0,dot(detail,normalize(key+cam)));
    float across=max(.0,dot(detail,normalize(cam+vec3(-.17,.751,.31))));
    float crown=max(.0,dot(detail,normalize(cam+sun)));
    float depthFilm=.14+.691*nose+.38*cheeks+.44*bridge+.34*forehead+.25*chin+.23*brow;
    float oil=(.776+.166*identity.y+.074*blush+.563*storm)*room*depthFilm;
    float scatter=edge*edge*(.58+.42*max(.0,dot(n,key)));
    float sheenLight=litArea*(.935+1.01*soft)*(1.-.64*orbit);
    float hot=(.101*pow(shine,29.)+.059*pow(across,24.)+scale*.173*pow(crown,76.))*oil;
    float broad=.026*pow(shine,11.)+.035*max(.0,dot(detail-n,key));
    result+=sheenLight*((hot+broad)*vec3(1.,.949,.896)+scatter*vec3(.152,.082,.061));
    result+=sheenLight*room*vec3(.043,.032,.03)*cheeks*max(.0,n.y);
    float balm=.261+.193*natural+.131*identity.x;
    float gloss=pow(across,48.)+.87*pow(shine,51.)+.598*pow(crown,106.)*scale;
    float glossMask=balm*(.272*lips+.861*lower)*(.981-.738*groove)*(1.-.64*seam);
    result+=fill*glossMask*vec3(1.,.961,.941)*gloss*.174;
    result+=lips*room*fill*vec3(.023,.009,.014);
    result+=head*vec3(.131,.03,.017)*smoothstep(.063,.078,q.x)*max(.0,dot(-n,sun))*day;
`
