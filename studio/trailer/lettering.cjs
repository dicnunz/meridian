const fs=require('fs'),sharp=require('sharp')
const word=fs.readFileSync('../../src/valley/wordmark.svg','utf8').replace(/<svg [^>]*>/,'<svg width="3120" height="373" viewBox="0 -4 937 112" xmlns="http://www.w3.org/2000/svg">')
const pen={
 L:[17,'M1 0V25H17'], A:[24,'M.5 25L11 0H13L23.5 25 M4.5 16.7H19.5'],S:[19,'M17.7 3.2C11.4 -2.5 1.2 -.55 1.2 5.7C1.2 14.7 18 9.4 18 19C18 25.3 7.92 27.62 .5 21.38'],T:[22,'M0 0H22 M11 0V25'],
 B:[19,'M1 0V25H10Q18.8 25 18.8 18.45Q18.8 12.1 10 12.1H1H9Q17.4 12.1 17.4 5.88Q17.4 0 9 0Z'],O:[26,'M13 -.28 C29.8 -.28 29.8 25.28 13 25.28C-3.8 25.28 -3.8 -.28 13 -.28Z'],
 H:[21,'M1 0V25M20 0V25M1 12.1H20'],M:[27,'M1 25V0L13.5 18L26 0V25'],E:[18,'M18 0H1V25H18 M1 12H16']
}
let x=0,g=[]
for(let c of 'LAST BOAT HOME'){
 if(c===' '){x+=29;continue}
 let [w,d]=pen[c]
 g.push('<path transform="translate('+x+',0)" d="'+d+'"/>');x+=w+17
}
let namesvg='<svg viewBox="-4 -4 '+(x-17+8)+' 33" width="'+((x-17+8)*4)+'" height="132" xmlns="http://www.w3.org/2000/svg"><g stroke="white" stroke-width="2.27" stroke-linecap="square" fill="none">'+g.join('')+'</g></svg>'
async function mask(j,n){
 const {data,info}=await sharp(Buffer.from(j)).extractChannel(3).raw().toBuffer({resolveWithObject:true})
 fs.writeFileSync('lab/source/'+n+'.bin',data);console.log(n,info.width,info.height)
}
Promise.all([mask(word,'type'),mask(namesvg,'name')])
