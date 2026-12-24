const fs=require("node:fs")
const {contact}=require('./contact.cjs')
const {manifest,temp}=require('./presentation.cjs')
const folders=['PressA','PressB','PressC']
const maps=Object.fromEntries(folders.flatMap(batch=>require('./plan/'+batch+'.json').items.map(it=>[batch+'/'+(it.id||it.use.split('/')[1])+'.png',it.use+'.jpg'])))
const shots=manifest('final')
for(let v of shots)if(!fs.existsSync(temp+'/'+v.image))v.image=maps[v.image]
contact(temp+'/delivery/Meridian Screenshots',shots,temp+'/checks/choices.jpg',{preview:true})
