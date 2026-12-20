import {Vector3} from 'three'
import {poseJoint} from '../hiking.js'
import {clamp} from '../land.js'
import {present} from './neighbours.js'
const at=new Vector3()
// The folding umbrella occupies the left hand. The right thumb closes
// over the leather loop before the pose is copied into the crowd palette.
export function leadHand(obj,d,t) {
 const m=obj.userData.joints
 const a=obj.rotation.y,c=Math.cos(a),s=Math.sin(a)
 const x=d.x-obj.position.x,z=d.z-obj.position.z
 const look=clamp(x*c-z*s,-1,1)
 const pull=clamp(Math.hypot(x,z)-.71)
 const motion=Math.sin(d.phase*6.283+1.263)*d.speed
 const swing=.092*Math.sin(t*3.745)+.036*motion
 at.set(-.191,.433,.009).applyMatrix4(m[0])
 poseJoint(m,9,at.x,at.y,at.z,.046-.327*pull+swing,-.022,-.148+.084*look)
 at.set(0,-.303,0).applyMatrix4(m[9])
 poseJoint(m,10,at.x,at.y,at.z,-1.193+.25*pull+swing,.184+.56*look,.058)
 at.set(0,-.259,0).applyMatrix4(m[10])
 poseJoint(m,11,at.x,at.y,at.z,-.914+.163*pull+swing,.244+.56*look,.074)
 at.set(.027,-.081,.008).applyMatrix4(m[11]).multiply(obj.scale)
 d.grip.x=obj.position.x+at.x*c+at.z*s
 d.grip.y=obj.position.y+at.y
 d.grip.z=obj.position.z+at.z*c-at.x*s
 m.grasp=1
 present(d)
}
