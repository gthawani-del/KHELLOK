const $=id=>document.getElementById(id),names=['Ruby','Azure','Gold','Jade']
const dialog=$('settings'),button=$('roll'),message=$('msg')
const speed=()=>Number($('speed').value),wait=ms=>new Promise(r=>setTimeout(r,ms))
let state,pending=null,timer,ready=false,saveOK=true
function hud(){
 $('banner').textContent=names[state.active]+'’s turn'
 const c=state.config,i=state.active
 $('players').replaceChildren(...state.players.map((p,k)=>{
  const el=document.createElement('div')
  el.className='seat'+(k===i?' active':'');el.style.setProperty('--color','rgb('+rgb(dye(k)).map(v=>Math.round(100+v*.6)).join(',')+')')
  el.innerHTML='<span>'+(k+1)+' · '+names[k]+'</span><b>'+(k===i?pos:p.square)+'</b>'+(c.seats[k]==='human'?'Local':'CPU')+(p.available?' ◆':'')
  const icon=document.createElement('span')
  icon.className='art hero'+characterId(k)
  el.append(icon)
  return el
 }))
 $('turn').textContent=state.revision+(state.winner===null?1:0)
 $('match').textContent=c.mode+(c.mode==='Adventure'?' · '+c.difficulty:'')
 $('zone').textContent=Rules.radius(c)?'Bite range ±'+Rules.radius(c)+(c.difficulty==='Extreme'?' · 50%':''):'Exact square only'
 const next=Rules.forecast(state)
 $('forecast').textContent=next?'After round '+(Math.floor(state.revision/c.seats.length)+1)+' · Cobra '+next.from+' → '+next.to+' if clear':c.roaming?'Roaming · Every '+c.interval+' round'+(c.interval===1?'':'s'):'Fixed cobras'
 $('status').textContent=saveOK?'Saved locally':'Session only'
}
async function save(snapshot=state){
 try{await Store.save(snapshot,pending);saveOK=true}catch{saveOK=false}
}
function controls(){
 clearTimeout(timer);syncTray()
 const won=state.winner!==null,bot=state.config.seats[state.active]!=='human'
 $('setup').disabled=busy
 $('pause').disabled=busy
 button.disabled=busy||(!won&&bot)
 button.textContent=won?'Play again':busy?'Moving…':bot?'CPU turn':pending?'Keep '+pending:'Roll'
 $('redo').hidden=busy||!pending||bot
 if(!busy&&!won&&bot&&!document.querySelector('dialog[open]'))timer=setTimeout(()=>playTurn(),Math.max(360,1300/speed()))
}
function refresh(){
 pos=state.players[state.active].square;action='idle';busy=false
 hud();paint(performance.now());controls();if(state.winner!==null&&!$('home').open)celebrate()
}
async function playTurn(replace=false){
 if(busy||document.querySelector('dialog[open]'))return
 if(state.winner!==null)return newMatch(Rules.initialConfig(state))
 busy=true;controls()
 const actor=state.active,skill=state.config.seats[actor],name=names[actor]
 let d=pending??Rules.die(),discard=null
 if(pending===null&&state.players[actor].available&&skill==='human'){
  pending=d;await save();$('die').textContent=d
  message.textContent='Keep '+d+' or use your only reroll. The second result is final.'
  refresh();return
 }
 if(replace||Rules.redo(state,d,skill)){
  discard=d;d=Rules.die()
 }
 pending=null
 const result=Rules.turn(state,d,Math.random,discard)
 if(zoom){setZoom(false);paint(performance.now())}
 await save(result.state)
 $('die').textContent=discard?discard+'→'+d:d
 syncTray()
 message.textContent=name+' rolled '+d+(result.over?' · Exact roll required.':' · Heading to '+result.landed+'.')
 const pace=speed()
 const rollPause=Math.max(100,350/pace)
 const preload=(result.snake||result.ladder)&&!result.over
 const strikeDuration=Math.max(780,1900/pace)
 const bite=preload&&!result.ladder?{route:result.snake,steps:Math.ceil(strikeDuration*.03),poses:new Map()}:null
 if(!preload)await wait(rollPause)
 if(result.over)await wait(Math.max(280,700/pace))
 while(pos<result.landed){
  origin=pos;target=pos+1
  const final=preload&&target===result.landed
  if(final){
   if(result.ladder)openShot(result.ladder,true)
   else openShot([origin,result.snake[0]],false)
   action="walk";u=0;paint(performance.now())
  }
  await animate('walk',Math.max(78,(final?850:420)/pace),preload&&pos===state.players[actor].square?rollPause:0,target===result.landed?bite:null)
  pos++;hud()
 }
 let note=result.over?'stayed on '+pos:'reached '+pos
 if(result.ladder){
  route=result.ladder
  message.textContent=name+' climbs '+route[0]+' → '+route[1]
  await animate('climb',(pos===55?4500:1700)/pace)
  pos=result.top;hud();note='climbed to '+pos
 }
 if(result.snake){
  if(result.ladder)openShot([pos,result.snake[0]],false)
  route=result.snake
  message.textContent=name+' bitten on '+pos+' · Hold on!'
  await animate('strike',strikeDuration,0,null,bite?.poses)
  message.textContent='The cobra releases '+name+' onto its back · Sliding to '+result.end+'.'
  closeShot()
  await animate('swallow',Math.max(1060,2600/pace))
  note='bitten on '+pos+' → '+result.end
 }
 closeShot()
 pos=result.end;action='idle';paint(performance.now());hud()
 await wait(Math.max(170,450/pace))
 if(result.roam){
  relocation=result.roam
  message.textContent='Round complete · Cobra moves '+relocation.from+' → '+relocation.to
  await animate('roam',Math.max(700,1550/pace))
  relocation=null
 }
 state=result.state
 message.textContent=state.winner===null?name+' '+note+'. '+names[state.active]+' plays next.':name+' wins on square 100 in '+state.revision+' turns!'
 refresh()
}
async function newMatch(config){
 const next=Rules.create(config)
 if(zoom)fig.click()
 busy=true;controls();dialog.close();state=next;pending=null
 $('die').textContent='–';message.textContent='Everyone starts on 1. Reach 100 with an exact roll.'
 await save();refresh()
}
dialog.onclose=controls
button.onclick=()=>playTurn();$('redo').onclick=()=>playTurn(true)
async function boot(){
 await loadCobra()
 const r=await fetch('rig.gz'),bytes=await r.arrayBuffer(),stream=new Blob([bytes]).stream()
 init(await new Response(new Uint8Array(bytes)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json())
 let saved
 try{saved=await Store.load()}catch{saveOK=false}
 state=saved?.match??Rules.create();pending=saved?.pending??null
 $('die').textContent=pending??state.last?.die??'–'
 message.textContent=pending?'Resume your choice. Keep the roll or reroll.':saved?'Match restored on this device.':'Roll to start. Tap the board to zoom.'
 ready=true;showHome(!!saved);refresh();requestAnimationFrame(loop)
}

