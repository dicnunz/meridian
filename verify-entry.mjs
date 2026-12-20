// Run the release's embedded arrival client and gallery picker with isolated DOM fixtures.
import {readFileSync as read} from 'node:fs'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'
const source=read('dist/index.html','utf8')
const logic=new Script(source.split('<script>')[1].split('</script>')[0])
class Element {
  constructor(){
    this.dataset={}
    this.attrs={}
    this.children=[]
    this.events={}
    this.hidden=false
    this.style={setProperty:(k,v)=>this.style[k]=v}
    const list=new Set()
    this.classList={toggle:(k,on)=>on?list.add(k):list.delete(k),contains:k=>list.has(k)}
  }
  setAttribute(k,v){this.attrs[k]=v}
  contains(x){return false}
  showModal(){this.open=true}
  close(){this.open=false}
  focus(){this.focused=true}
  replaceChildren(...v){this.children=v}
  remove(){this.removed=true}
  addEventListener(name,fn){this.events[name]=fn}
  append(...v){this.children.push(...v)}
  getBoundingClientRect(){return {top:1,left:1,bottom:40,right:40}}
}
function makeDoc(html){
 const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(a=>[a[1],new Element()]))
 const getElementById=x=>{assert(elements.has(x),'Missing DOM element '+x);return elements.get(x)}
 return {getElementById,createElement:()=>new Element()}
}
const photos=[...source.matchAll(/<img [^>]*src="(\/glass\/entry-[^"]+)"/g)].map(m=>m[1])
assert.equal(photos.length,4)
for(const type of ['city','farm','flight','tour','site=34&visit=fluke','site=40','error']){
 const document=makeDoc(source), get=document.getElementById
 const imgs=photos.map(src=>Object.assign(new Element(),{src}))
 const page=get('loading'),win=new Element()
 page.querySelectorAll=()=>imgs
 const direct=type.startsWith('site=')
 logic.runInNewContext({window:win,location:{search:'?'+(direct?type:'start='+type)},document,AbortController,URLSearchParams})
 const a=win.meridianArrival
 assert(a)
 assert.equal(get('arrivalList').children.length,4)
 assert.equal(get('arrivalOptions').hidden,direct)
 if(direct) {
   a.direct({name:'Our test stop',kind:'Earth'})
   assert.equal(get('arrivalTitle').textContent,'Our test stop')
   assert.equal(get('arrivalOptions').hidden,true)
 }else if(type==='error'){
   a.error('WebGL 2 unavailable')
   assert.equal(page.dataset.failed,'')
   assert.equal(get('arrivalSound').hidden,true)
   assert.match(get('loadmsg').textContent,/WebGL 2/)
   assert(!page.hidden)
   continue
 }else{
   assert.equal(a.route.id,type)
   get('arrivalList').children[2].events.click()
   assert.equal(a.route.id,'flight')
   win.events.keydown({code:'Digit2',stopImmediatePropagation(){},preventDefault(){}})
   assert.equal(a.route.id,'farm')
   win.events.keydown({code:'KeyJ',stopImmediatePropagation(){},preventDefault(){}})
   assert.equal(a.route.id,'tour')
 }
 a.stage('Rendering',9)
 assert.equal(page.style['--stages'],'9')
 a.end()
 assert(page.hidden)
 assert(!get('hud').inert&&!get('tourbar').inert)
 assert.equal(imgs.filter(x=>x.removed).length,3)
}
console.log('All four arrival cameras, selection keys, direct visits, WebGL message and handoff passed.')
const gallery=read('dist/360/index.html','utf8')
const plates=JSON.parse(gallery.split('id="photographs" type="application/json">')[1].split('</script>')[0])
const directoryFun='('+gallery.slice(gallery.indexOf('function photoIndex('),gallery.indexOf('// Standalone viewer.')).trim()+')'
const document=makeDoc(gallery),get=document.getElementById
const index=new Script(directoryFun).runInNewContext({document,URLSearchParams})
let current=0
const none=()=>{}
const {open,sheet}=index({...plates,get,here:()=>current,image:src=>({src}),number:n=>String(n),sky:()=>({yaw:.25,pitch:-.125}),engage:none,stop:none})
for(const [i,view] of plates.views.entries()){
 current=i
 open()
 const link=get('stepIn')
 assert.equal(link.hidden,false)
 assert.equal(link.href,'/?site='+(view.pin-1)+'&look='+view.slug+'&az=0.25000&el=-0.12500')
 sheet.events.keydown({key:'ArrowRight',preventDefault:none,stopPropagation:none})
 const next=plates.views[(i+1)%20]
 assert.equal(link.href,'/?site='+(next.pin-1)+'&look='+next.slug)
 sheet.close()
}
console.log('All 20 Play here links retain the current view and clear its angle on changing locations.')
