// The left palm cups the wheel and the other the smaller lever.
// The short armature capsules supplement the sun atlas where the
// projected width of a wrist is only a couple of texels.
import { Vector3, Vector4 } from 'three'
import { wrist } from '../../grip.js'

export function armShade(uni, U) {
  const v = new Vector3()
  const track = Array.from({ length: 6 }, () => new Vector4())
  uni('crewShade', track)
  return (hull, rig) => {
    if (!rig) {
      track[0].w = 0
      return
    }
    const a = hull.position
    const point = (j, r) => {
      v.applyQuaternion(hull.quaternion)
      track[j].set(a.x - U.eye.value.x + v.x, a.y - U.eye.value.y + v.y, a.z - U.eye.value.z + v.z, r)
    }
    for (let s = 0; s < 2; s++) {
      const i = 6 * s,
        j = 3 * s
      v.set(0.011, 0.003, 0.021).applyMatrix4(rig[i])
      point(j, 0.052)
      v.set(...wrist).applyMatrix4(rig[i])
      point(j + 1, 0.039)
      v.setFromMatrixPosition(rig[i + 2])
      point(j + 2, 0.067)
    }
  }
}

export const contactLight = `
uniform vec4 crewShade[6];
void shadePalm(vec3 p,vec4 a,vec4 b,inout float room,inout float clear){
 vec3 ab=b.xyz-a.xyz;
 vec3 o=p-a.xyz;
 vec3 nearest=a.xyz+ab*keep(dot(o,ab)/max(dot(ab,ab),.000001));
 float r=mix(a.w,b.w,keep(dot(o,ab)/max(dot(ab,ab),.000001)));
 float d=dot(nearest-p,nearest-p);
 float reach=keep(r*r/(d+.00017));
 room=min(room,1.-.493*reach);
 vec3 ortho=ab-sun*dot(ab,sun);
 float along=keep(dot(o,ortho)/max(dot(ortho,ortho),.000001));
 float h=dot(along*ab-o,sun);
 vec3 q=o+max(0.,h)*sun-along*ab;
 r=mix(a.w,b.w,along);
 float blur=.017+.091*max(.0,h);
 clear=min(clear,1.-.692*(1.-smoothstep(r-blur,r+blur,length(q)))*smoothstep(-.024,.067,h));
}
void armContact(vec3 p,inout float room,inout float clear){
 if(crewShade[0].w<=.0||mirroring)return;
 vec3 q=p-crewShade[0].xyz;
 if(dot(q,q)>2.765)return;
 shadePalm(p,crewShade[0],crewShade[1],room,clear);
 shadePalm(p,crewShade[1],crewShade[2],room,clear);
 shadePalm(p,crewShade[3],crewShade[4],room,clear);
 shadePalm(p,crewShade[4],crewShade[5],room,clear);
}
`

// Oiled driving hide. The skipper wears a heavy cotton jumper under
// the yoke, with ribbing at the cuffs. Project in local coordinates
// to keep subtle grain from swimming in the heave of the boat.
export const outfitLight = `
      float sunlit=direct(vPos);
      float front=max(.0,k);
      float glint=pow(max(.0,dot(reflect(ray,n),sun)),37.);
      float shore=smoothstep(.237,.871,storm);
      vec2 uq=st*vec2(116.,94.);
      float wear=.1695+.339*(noise(uq)-.5)*(1.-smoothstep(.41,1.52,length(spread*vec2(116.,94.))))
                  +.434*noise(uq*.42)+.225*noise(st*vec2(7.,11.));
      vec3 polish=vec3(0.);
      if(m<4){
        vec2 seam=vec2(abs(st.x-.252),abs(st.x-.744));
        float lip=1.-smoothstep(.0,.019,min(seam.x,seam.y));
        float rolled=sin(st.y*143.68+.781)*lip*(1.-smoothstep(.011,.029,spread.y));
        vec3 leather=mix(vec3(.094,.066,.047),vec3(.62,.298,.135),c.r);
        c=mix(leather,c,.311)*(.819+.296*wear-.193*lip+.087*rolled);
        if(m==2){
           float fold=1.-smoothstep(.0,.077,abs(st.y-.146));
           c*=1.-.246*fold;
        }
        if(m==3){
           float stepY=abs(st.y-.53);
           float brass=smoothstep(.249,.339,stepY);
           c=mix(c,vec3(.215,.119,.052),brass*.424);
        }
        polish=vec3(1.,.871,.694)*sunlit*(.089*spec+.097*glint)*(.71+.613*wear);
      }else if(m==4||m==5||m==8){
        float width=abs(st.x-.664);
        float seam=1.-smoothstep(.0027,.007,width);
        float welt=1.-smoothstep(.002,.004,abs(width-.017));
        c*=.846+.29*wear-.216*seam+.123*welt;
        c=mix(c,c*vec3(.631,.767,.827),shore*.51);
        polish=vec3(.148,.203,.224)*edge*front*sunlit;
      }else if(m==6)polish=vec3(.191,.159,.11)*(1.+spec)*sunlit*smoothstep(.17,.6,c.r);
      float height=smoothstep(.333,1.417,deck.y);
      float base=.443+.48*sunlit+.176*front;
      float occlusion=.594+.406*height;
      c=lit(c*(.671+.307*base)*sunlit*occlusion+polish);
      c+=vec3(.041,.066,.069)*height*(1.-day)*(.51+.49*n.y);
`
