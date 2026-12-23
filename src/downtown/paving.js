// One interval of the lighting runs from each low fixture to the next.
// The rails leave a thin strip of water on the outward side of the kerb.
export const footlights = `
void walkLamp(vec2 uv,float m,inout vec3 c,inout vec3 glow){
    vec2 p=vec2(min(uv.x,1.-uv.x)*2.087,abs(uv.y-2.226));
    float kerb=1.839-p.y;
    float under=1.-.33*(1.-smoothstep(.0,.431,kerb));
    #ifndef ECONOMY
       c=surface(c,uv*vec2(2.081,1.),m==566.?51.:61.);
    #else
       c*=.84+.16*smoothstep(.0,.14,abs(fract(uv.y*(m==566.?7.22:1.586))-.5));
    #endif
    c*=under;
    float lamp=1./(.42+7.931*p.x*p.x+3.511*kerb*kerb);
    float wash=.087+.11*max(0.,1.-abs(p.y-1.522))+.413*lamp;
    float damp=rainAir.y*(.52+.24*cos(47.*uv.x+uv.y));
    glow+=vec3(1.,.69,.354)*(1.-day)*c*wash*(1.+damp);
}
`
