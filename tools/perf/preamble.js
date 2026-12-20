import assert from 'node:assert/strict'
import { shaderLibrary } from '../../src/shaderLibrary.js'
const source = `
uniform vec3 sun;
#define CALL(p) basis(p)
float removed(vec2 n){return dot(n,n);}
vec3 basis(vec3 n) {return normalize(n);}
float deep(float a){return 2.*a;}
float shade(float v){return deep(v);}
#ifdef CLIPPED
vec3 shade(vec3 p) {return p+vec3(1.);}
#endif
void helper(inout vec3 v) {
  // Do not read this as a closing brace }
  if (v.x<0.){v.x = shade(-v.x);}
}
`
const use = shaderLibrary(source)
const body = 'void main(){vec3 v=vec3(.1);helper(v);gl_FragColor=vec4(v,1.);}'
const out = use(body)
assert(!out.includes('removed'))
for (const text of [
  'uniform vec3 sun',
  'vec3 basis',
  'void helper',
  'float deep',
  'float shade',
  'vec3 shade',
  'CLIPPED',
  body,
])
  assert(out.includes(text), text)
assert.equal(use(body), out)
const quiet = use('void main(){gl_FragColor=vec4(sun,1.);}')
assert(!quiet.includes('helper') && !quiet.includes('deep'))
const original = `
#ifdef JOINT
float a(float t){
#else
float b(float t){
#endif
return t;
}
`
assert.equal(shaderLibrary(original)(body), original + body)
assert.equal(shaderLibrary(source)(body), out)
const text = shaderLibrary('float radius(float t){return t*t;}\n')('void main(){float k=1.;}')
assert(!text.includes('float radius'))
console.log({ length: source.length, compact: quiet.length, shared: out.length, body: body.length })
