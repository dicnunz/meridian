// Sand-cast Roman capitals, with an enamel field, brushed shoulder and
// an oxidised reveal. The front and back of every letter are closed,
// including the inner contour of the triangular counter in A.
import {ShapeUtils,Vector2} from 'three'
import {M,colour,tone} from './material.js'
import {PI,Z} from './casting.js'
import {nut} from './fittings.js'
const face=colour(M.cream,0xe8d6ab)
const bronze=colour(M.bronze,0xa5743c)
const black=colour(M.green,0x14393b)
const patina=colour(M.verdigris,0x30524c)

const letters={
 H:[[
   [0,0],[37,0],[37,5],[27,7],[27,46],[65,46],[65,7],[55,5],[55,0],[92,0],[92,5],[82,7],
   [82,93],[92,95],[92,100],[55,100],[55,95],[65,93],[65,55],[27,55],[27,93],[37,95],
   [37,100],[0,100],[0,95],[10,93],[10,7],[0,5]]],
 A:[
  [[0,0],[32,0],[32,5],[21,8],[29,31],[61,31],[70,7],[60,5],[60,0],
   [98,0],[98,5],[89,8],[53,101],[44,101],[9,8],[0,5]],
  [[32,39],[45,76],[58,39]]
 ],
 V:[[
   [0,100],[39,100],[39,95],[28,93],[54,24],[78,92],[68,95],[68,100],
   [99,100],[99,95],[90,92],[55,-1],[45,-1],[9,92],[0,95]]],
 E:[[
   [0,0],[78,0],[81,25],[75,25],[67,10],[56,8],[28,8],[28,48],[52,48],[56,36],[62,36],
   [62,67],[56,67],[52,56],[28,56],[28,92],[61,92],[71,75],[77,75],[75,100],[0,100],
   [0,95],[10,93],[10,7],[0,5]]],
 N:[[
   [0,0],[33,0],[33,5],[22,8],[22,77],[81,-1],[89,-1],[89,92],[99,95],[99,100],
   [66,100],[66,95],[79,92],[79,33],[28,100],[0,100],[0,95],[11,92],[11,8],[0,5]]]
}
const word='HAVEN'
const vector=([x,y])=>new Vector2(x*.01,y*.01)
const normal=(a,b)=>{
   const d=b.clone().sub(a).normalize()
   return new Vector2(-d.y,d.x)
}
function contours(letter){
 const outlines=letters[letter].map((pts,i)=>{
   const p=pts.map(vector)
   if(ShapeUtils.isClockWise(p)!==(i>0))p.reverse()
   return p
 })
 const contour=outlines.map(points=>points.map((v,i)=>{
    const n=points.length
    const a=normal(points[(i-1+n)%n],v),b=normal(v,points[(i+1)%n])
    const t=.0131/Math.max(.18,1+a.dot(b))
    return v.clone().addScaledVector(a,t).addScaledVector(b,t)
 }))
 const points=contour.flat()
 return {outlines,contour,points,triangles:ShapeUtils.triangulateShape(contour[0],contour.slice(1))}
}
const blocks=Object.fromEntries([...word].map(c=>[c,contours(c)]))
function cast(g,letter,x,height){
 const {outlines,contour,points,triangles}=blocks[letter]
 const place=(v,d)=>[x+v.x*height,v.y*height,d]
 for(const [i,j,k] of triangles){
   const a=place(points[i],.123),b=place(points[j],.123),c=place(points[k],.123)
   g.face(a,b,c,c,face)
   const p=place(points[i],.005),q=place(points[j],.005),r=place(points[k],.005)
   g.face(p,r,q,q,black)
 }
 for(const [j,line] of outlines.entries()){
   for(let i=0;i<line.length;i++){
     const b=(i+1)%line.length
     const p=place(line[i],.107),q=place(line[b],.107)
     const u=place(contour[j][i],.123),v=place(contour[j][b],.123)
     g.face(p,q,v,u,bronze)
     const c=place(line[i],.029),d=place(line[b],.029)
     g.face(c,d,q,p,black)
     g.face(place(contour[j][i],.005),place(contour[j][b],.005),d,c,patina)
   }
 }
}

export function harborLetters(g){
 const height=.902
 const spacing=1.153
 // Looking into the hall from the lake.
 g.yaw([-3.656,2.507,-.406],PI,()=>{
   for(let h of [.072,.814]){
     g.box(0,h,-.047,5.834,.046,.097,tone(M.iron,.582))
     g.box(0,h,-.009,5.777,.017,.032,patina)
     for(let s of [-1,1])nut(g,[s*2.879,h,.002],Z,.024,bronze)
   }
   for(let i=0;i<word.length;i++){
      const glyph=word[i]
      const width=Math.max(...letters[glyph][0].map(p=>p[0]*.01))
      cast(g,glyph,spacing*(i-2)-width*height*.5,height)
   }
   for(const side of [-1,1]){
     g.rod([3.217*side,.453,-.101],[3.217*side,.453,.012],.211,black,24,true)
     g.ring([3.217*side,.453,.014],Z,.186,.026,.046,bronze,24)
     const petal=(dir)=>[3.217*side+.126*Math.cos(dir),.453+.126*Math.sin(dir),.021]
     for(let k=0;k<4;k++)g.girder(petal(k*PI*.25),petal(k*PI*.25+PI),.026,.032,face,Z)
     nut(g,[3.217*side,.453,.039],Z,.051,bronze)
   }
 })
}
