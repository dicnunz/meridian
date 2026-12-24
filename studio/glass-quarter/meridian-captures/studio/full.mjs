// One-frame reference, taken from the game canvas. Keep it separate from delivery.
export default async function full(st,label="reference",w='3840',h='2160',format="jpeg"){
 const at=st.now()
 const current=st.page.viewportSize()
 try{
    await st.size(+w,+h)
    await st.snap(label,undefined,format==='png'?0:1)
    console.log('Full frame',w,h,'elapsed',st.now()-at)
 }finally{await st.size(current.width,current.height)}
}
