import {once} from 'node:events'
import {createReadStream,statSync} from 'node:fs'
import {createServer} from 'node:http'
export async function serve(root,files){
  const allowed=new Map([['/',root],...files.map((file,i)=>['/clip'+i+'.mp4',file])])
  const listener=createServer((req,res)=>{
    if(req.method!=='GET'&&req.method!=='HEAD'||!allowed.has(req.url)){res.writeHead(404);res.end();return}
    const name=allowed.get(req.url),data=statSync(name)
    const {size}=data
    const span=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
    const start=span?Number(span[1]):0
    const end=span&&span[2]?Math.min(Number(span[2]),size-1):size-1
    const head={'Accept-Ranges':'bytes','Cache-Control':'no-store','Content-Type':name===root?'text/html; charset=utf-8':'video/mp4','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; media-src 'self'"}
    if(start<0||start>end||end>=size){res.writeHead(416,{...head,'Content-Range':'bytes */'+size});res.end();return}
    if(span)head['Content-Range']='bytes '+start+'-'+end+'/'+size
    head['Content-Length']=String(end-start+1)
    res.writeHead(span?206:200,head)
    if(req.method==='HEAD'){res.end();return}
    const datafile=createReadStream(name,{start,end})
    datafile.on('error',()=>res.destroy());res.on('close',()=>datafile.destroy());datafile.pipe(res)
  })
  listener.listen(0,'127.0.0.1');await once(listener,'listening');listener.unref()
  return {base:'http://127.0.0.1:'+listener.address().port+'/',close:()=>listener.close()}
}
