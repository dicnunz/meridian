import {readFileSync} from 'node:fs'
export function footprint(){
  const m=Object.fromEntries(readFileSync('/sys/fs/cgroup/memory.stat','utf8').trim().split(/\n/).map(v=>v.split(' ')))
  return Math.round((+m.anon+(+m.shmem)+(+m.kernel)-(+m.slab_reclaimable))/1048576)
}
export async function free(page,reserve=850){
 const before=footprint()
 if (before>15950-reserve){
  await page.requestGC().catch(()=>{})
  const after=footprint()
  console.log('pressure',before,'to',after,'MiB')
  if(after>16384-reserve)throw Error('deliberate break for memory, relaunch camera session')
 }
}
