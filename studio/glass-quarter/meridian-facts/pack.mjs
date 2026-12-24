import {readFileSync as load,writeFileSync as write} from 'node:fs'
const html=load('album.html','utf8').replace(/\{\{([\w.-]+)\}\}/g,(_,tag)=>tag==='data'?load('data.json','utf8'):tag.endsWith('mp3')?'data:audio/mpeg;base64,'+load(tag,'base64'):'data:image/jpeg;base64,'+load('../meridian2/guide/plates/'+tag+'.jpg','base64'))
write('Meridian-Secrets.html',html)
