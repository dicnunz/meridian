// Capture the configuration of each distinct offscreen draw *without*
// querying the driver in the middle of an otherwise asynchronous batch.
export function traceBindings() {
  const proto=WebGL2RenderingContext.prototype
  const metadata=new WeakMap(),dummies=new Map(),textures=new Map()
  const states=window.__boundFrames=[],seen=new Set()
  const options={},enabled={}
  let active=0,program=null,frame=null,depth=null,count=0
  function record(handle){
    if(handle==null)return {}
    let data=metadata.get(handle)
    if(!data)metadata.set(handle,data={id:++count})
    return data
  }
  const wrap=(name,action)=>{
    const raw=proto[name]
    proto[name]=function(...args){
      const res=raw.apply(this,args)
      action(this,res,...args)
      return res
    }
  }
  wrap('activeTexture',(gl,_,unit)=>{active=unit-gl.TEXTURE0})
  wrap('bindTexture',(gl,_,type,t)=>{
    if(type===gl.TEXTURE_2D)textures.set(active,record(t))
    else dummies.set(type,record(t))
  })
  const texture=(gl,type)=>type===gl.TEXTURE_2D?textures.get(active):dummies.get(type)
  wrap('texStorage2D',(gl,_,type,levels,format,w,h)=>{
    const tex=texture(gl,type)
    if(tex)Object.assign(tex,{levels,format,w,h})
  })
  wrap('texImage2D',(gl,_,type,level,format,w,h)=>{
    const tex=texture(gl,type)
    if(tex&&level===0)Object.assign(tex,{format,w,h})
  })
  for(const name of ['texParameteri','texParameterf'])
    wrap(name,(gl,_,type,key,value)=>{
      const tex=texture(gl,type)
      if(tex)tex[key]=value
    })
  wrap('bindRenderbuffer',(gl,_,kind,obj)=>{depth=record(obj)})
  wrap('renderbufferStorage',(gl,_,type,format,w,h)=>{
    if(depth)Object.assign(depth,{format,w,h})
  })
  wrap('renderbufferStorageMultisample',(gl,_,type,samples,format,w,h)=>{
    if(depth)Object.assign(depth,{samples,format,w,h})
  })
  wrap('bindFramebuffer',(gl,_,type,fb)=>{
    if(type!==gl.READ_FRAMEBUFFER)frame=record(fb)
  })
  wrap('framebufferTexture2D',(gl,_,type,key,which,tex)=>{
    if(frame&&type!==gl.READ_FRAMEBUFFER)frame[key]=record(tex)
  })
  wrap('framebufferRenderbuffer',(gl,_,type,key,which,rb)=>{
    if(frame&&type!==gl.READ_FRAMEBUFFER)frame[key]=record(rb)
  })
  wrap('shaderSource',(gl,_,shader,source)=>{
    if(source.includes('#define varying in'))record(shader).size=source.length
  })
  wrap('attachShader',(gl,_,p,shader)=>{
    if(record(shader).size)record(p).size=record(shader).size
  })
  wrap('getActiveUniform',(gl,value,p)=>{
    if(value?.type===gl.SAMPLER_2D||value?.type===gl.SAMPLER_2D_SHADOW){
      const programs=record(p)
      ;(programs.links??={})[value.name]=0
    }
  })
  wrap('getUniformLocation',(gl,loc,p,name)=>{
    if(loc)Object.assign(record(loc),{p:record(p),name})
  })
  wrap('uniform1i',(gl,_,loc,value)=>{
    const {p,name}=record(loc)
    if(p?.links&&Object.hasOwn(p.links,name))p.links[name]=value
  })
  wrap('useProgram',(gl,_,p)=>{program=record(p)})
  for(const k of ['enable','disable']){
    wrap(k,(gl,_,state)=>{enabled[state]=k==='enable'})
  }
  for(const k of ['frontFace','depthFunc','depthMask','colorMask','polygonOffset','blendFuncSeparate','cullFace']){
    wrap(k,(gl,_,...args)=>{options[k]=args})
  }
  const capture=()=>{
    if(!program||!(program.size>30000))return
    const key=program.id+'/'+(frame?.id??-1)
    if(seen.has(key))return
    seen.add(key)
    const bound={}
    for(const [name,unit] of Object.entries(program.links||{}))bound[name]=textures.get(unit)
    states.push(JSON.parse(JSON.stringify({id:program.id,size:program.size,bound,frame,enabled,options})))
  }
  for(const k of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced'])wrap(k,capture)
}
