import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const section=process.argv[2] || 'tour'
assert(['tour','film'].includes(section))
const root='dist/'+section
const interval=section==='film'?5:7
const read=(name)=>fs.readFileSync(path.join(root,name))
const page=read('index.html').toString()
const script=read('cinema.js').toString()
const main=fs.readFileSync(section==='film'?'dist/index.html':'dist/first/index.html','utf8')
assert.equal(main.split(section==='film'?'href="/film/"':'href="tour/"').length-1,section==='film'?3:2)
for(const [,url] of page.matchAll(/\b(?:src|href|poster)="(.*?)"/g)) {
  const target=fs.statSync(path.join('dist',new URL(url,'https://example.test/'+section+'/').pathname))
  assert(target.isDirectory()||target.size > 0, url)
}
const chapterText=read('scenes.vtt').toString()
const captions=read('english.vtt').toString()
for(const track of [chapterText,captions]) {
  assert(track.startsWith('WEBVTT'))
  assert.equal(track.match(/-->/g).length,25)
}
const links=[...page.matchAll(/<a[^>]+href="(.*?)" download="(.*?)"/g)]
for(const [,name,filename] of links){
  if (!name.endsWith('.mp4'))continue
  assert.equal(name,filename)
  const bytes=read(name)
  assert(bytes.length>0 && bytes.length < 25000000)
  assert(bytes.indexOf('moov')>0 && bytes.indexOf('moov')<bytes.indexOf('mdat'))
  console.log(filename,bytes.byteLength,createHash('sha256').update(bytes).digest('hex'))
}
class Element {
  constructor(){
    this.children=[]
    this.attrs={}
    this.events={}
    this.hidden=false
    this.scrollLeft=0
    this.scrollWidth=4000
    this.clientWidth=800
    this.paused=true
    this.readyState=1
    this.currentTime=0
  }
  addEventListener(type,fn){this.events[type]=fn}
  send(type){return this.events[type]?.()}
  setAttribute(name,value){this.attrs[name]=value}
  removeAttribute(name){delete this.attrs[name]}
  append(...nodes){this.children.push(...nodes)}
  pause(){this.paused=true}
  async play(){this.paused=false;this.send('play');this.send('playing')}
  load(){this.error=null}
  contains(){return false}
  matches(){return false}
  focus(){}
  getBoundingClientRect(){return {left:2,right:140,top:10}}
  scrollBy({left}){this.scrollLeft+=left;this.send('scroll')}
}
const nodes={}
for(const [tag,id] of page.matchAll(/<[^>]*?\bid="([^"]+)"[^>]*>/g)) {
  assert(!nodes[id])
  const el=nodes[id]=new Element()
  el.hidden=tag.includes('hidden')
  el.href=tag.match(/href="([^"]+)"/)?.[1]
  el.src=tag.match(/src="([^"]+)"/)?.[1]
}
assert.equal(nodes.download.href,nodes.film.src)
assert.equal(nodes.open.href,nodes.film.src)
const urls=new Map()
let rejectNetwork=false
const context=vm.createContext({
  document:{getElementById:id => nodes[id],createElement:()=>new Element()},
  window:new Element(),matchMedia:()=>({matches:true}),
  setTimeout,clearTimeout,AbortController,Blob,Uint8Array,
  URL:{
    createObjectURL(blob){const link='blob:test'+urls.size;urls.set(link,blob);return link},
    revokeObjectURL(url){urls.delete(url)}
  },
  fetch:async url=>rejectNetwork?new Response('Unavailable',{status:503}):new Response(read(url))
})
new vm.Script(script).runInContext(context)
const film=nodes.film
assert.equal(nodes.curtain.hidden,false)
assert.equal(film.controls,false)
nodes.curtain.onclick()
assert(film.controls && !film.paused && nodes.curtain.hidden)
assert.equal(nodes.strip.children.length,25)
nodes.more.onclick()
assert(nodes.strip.scrollLeft>0 && !nodes.back.disabled)
nodes.back.onclick()
assert(nodes.back.disabled)
for (const [i,li] of nodes.strip.children.entries()){
  const btn=li.children[0]
  const [thumb,place]=btn.children
  assert(read(thumb.children[0].src).length>1000)
  assert(chapterText.includes(place.textContent+'\n'))
  assert(captions.includes(place.textContent+'\n'))
  btn.onclick()
  assert.equal(film.currentTime,i*interval)
  film.send('timeupdate')
  assert.equal(btn.attrs['aria-current'],'true')
  assert.equal(nodes.counter.textContent,String(i+1).padStart(2,'0')+' / 25')
}
const simulateError=async () => {
  film.error={code:4}
  await film.send('error')
}
await simulateError()
assert(film.src.startsWith('blob:'))
assert.equal(film.currentTime,24*interval)
assert.deepEqual(Buffer.from(await urls.get(film.src).arrayBuffer()),read(nodes.download.href))
await simulateError()
assert.equal(film.src,nodes.small.href)
assert.equal(film.currentTime,24*interval)
rejectNetwork=true
await simulateError()
assert.equal(nodes.retry.hidden,false)
nodes.retry.onclick()
assert.equal(film.src,nodes.download.href)
assert.equal(film.currentTime,24*interval)
assert.equal(nodes.notice.hidden,true)
console.log('All 25 chapter jumps, labels, captions, local playback, smaller video, and 503 recovery pass.')
