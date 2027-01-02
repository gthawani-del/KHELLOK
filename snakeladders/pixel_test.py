"""Pixel parity between the CPU worker and serial renderer at matching poses."""
from test import launch,page,sync_playwright
with sync_playwright() as p:
 t=page(launch(p))
 t.evaluate("()=>$('home').close()")
 t.evaluate("""()=>{
   state.players[0].square=83;refresh();fig.click();busy=true;pos=84
   route=state.config.snakes[2];action='strike'
 }""")
 t.wait_for_function('parallelReady')
 print(t.evaluate("""async()=>{
  const changes=[]
  for(const phase of ['strike','swallow']){
   action=phase
   if(phase==='swallow')setZoom(false)
   for(const q of [.10,.36,.55,.85]){
   u=q
   const now=2400+1900*q
   paint(now)
   const before=rgba.slice()
   const [frame,,offset,angle]=actorPose(now,q,paths)
   const result=await actorJob(frame,offset,angle)
   if(!result)throw Error('Worker unavailable')
   paint(now,result)
   let count=0
   for(let i=0;i<before.length;i++)if(before[i]!==rgba[i])count++
   changes.push(count)
   recycleActor(result)
   }
  }
  if(changes.some(Boolean))throw Error('Changed pixels: '+changes)
  return changes
 }"""))

