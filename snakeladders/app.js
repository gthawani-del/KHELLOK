const $=id=>document.getElementById(id),names=['Ruby','Azure','Gold','Jade']
const dialog=$('settings'),button=$('roll'),message=$('msg')
const speed=()=>Number($('speed').value),wait=ms=>new Promise(r=>setTimeout(r,ms))
let state,pending=null,timer,ready=false,saveOK=true
function hud(){
 const c=state.config,i=state.active
 $('players').replaceChildren(...state.players.map((p,k)=>{
  const el=document.createElement('div')
  el.className='seat'+(k===i?' active':'');el.style.setProperty('--color','rgb('+rgb(dye(k)).map(v=>Math.round(100+v*.6)).join(',')+')')
  el.innerHTML='<span>'+(k+1)+' · '+names[k]+'</span><b>'+(k===i?pos:p.square)+'</b>'+(c.seats[k]==='human'?'Local':'CPU')+(p.available?' ◆':'')
  return el
 }))
 $('turn').textContent=state.revision+(state.winner===null?1:0)
 $('match').textContent=c.mode+(c.mode==='Adventure'?' · '+c.difficulty:'')+'  /  '+(state.winner!==null?names[i]+' wins':names[i]+' to play')
 $('zone').textContent=Rules.radius(c)?'Bite range ±'+Rules.radius(c)+(c.difficulty==='Extreme'?' · 50%':''):'Exact square only'
 $('status').textContent=saveOK?'Saved locally':'Session only'
}
async function save(snapshot=state){
 try{await Store.save(snapshot,pending);saveOK=true}catch{saveOK=false}
}
function controls(){
 clearTimeout(timer)
 const won=state.winner!==null,bot=state.config.seats[state.active]!=='human'
 $('setup').disabled=busy
 button.disabled=busy||(!won&&bot)
 button.textContent=won?'Play again':busy?'Moving…':bot?'CPU turn':pending?'Keep '+pending:'Roll dice'
 $('redo').hidden=busy||!pending||bot
 if(!busy&&!won&&bot&&!dialog.open)timer=setTimeout(()=>playTurn(),Math.max(360,1300/speed()))
}
function refresh(){
 pos=state.players[state.active].square;action='idle';busy=false
 hud();paint(performance.now());controls()
}
async function playTurn(replace=false){
 if(busy||dialog.open)return
 if(state.winner!==null)return newMatch(state.config)
 if(zoom)fig.click()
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
 await save(result.state)
 $('die').textContent=discard?discard+'→'+d:d
 message.textContent=name+' rolled '+d+(result.over?' · Exact roll required.':' · Heading to '+result.landed+'.')
 const pace=speed()
 await wait(Math.max(100,350/pace))
 if(result.over)await wait(Math.max(280,700/pace))
 while(pos<result.landed){
  origin=pos;target=pos+1;await animate('walk',Math.max(78,420/pace));pos++;hud()
 }
 let note=result.over?'stayed on '+pos:'reached '+pos
 if(result.ladder){
  route=result.ladder
  message.textContent=name+' climbs '+route[0]+' → '+route[1]
  await animate('climb',(pos===55?4500:1700)/pace)
  pos=result.top;hud();note='climbed to '+pos
 }
 if(result.snake){
  route=result.snake
  message.textContent=name+' bitten on '+pos+' · Sliding to '+result.end
  await animate('strike',2450/pace);await animate('slide',3900/pace)
  note='bitten on '+pos+' → '+result.end
 }
 pos=result.end;action='idle';paint(performance.now());hud()
 await wait(Math.max(170,450/pace))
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
function showFields(){
 $('range').hidden=$('mode').value==='Classic'
 $('range').style.display=$('range').hidden?'none':'flex'
 Array.from($('seats').children).forEach((e,i)=>e.style.display=i<+$('count').value?'flex':'none')
}
function settings(){
 if(busy||!ready)return
 clearTimeout(timer)
 const c=state.config
 for(const k of ['mode','difficulty'])$(k).value=c[k]
 $('count').value=c.seats.length;$('reroll').checked=c.reroll
 for(const k of ['snakes','ladders'])$(k).value=c[k].map(pair=>pair.join('-')).join(', ')
 $('seats').replaceChildren(...names.map((name,i)=>{
  const el=document.createElement('label')
  el.innerHTML=name+'<select><option value="human">Human</option><option value="easy">CPU · Easy</option><option value="normal">CPU · Normal</option><option value="hard">CPU · Hard</option></select>'
  el.lastChild.value=c.seats[i]??'human'
  const style=document.createElement('select');style.className='kit';style.setAttribute('aria-label',name+' equipment')
  for(const item of liveries)style.add(new Option(item))
  style.selectedIndex=kit(i)
  const color=document.createElement('input');color.type='color';color.value=dye(i);color.setAttribute('aria-label',name+' cloth')
  el.append(style,color);return el
 }))
 $('problem').textContent='';showFields();dialog.showModal()
}
$('begin').onclick=async()=>{
 const routes=k=>$(k).value.split(',').map(x=>x.split('-').map(Number))
 const c={mode:$('mode').value,difficulty:$('difficulty').value,reroll:$('reroll').checked,
 seats:Array.from($('seats').querySelectorAll('select:not(.kit)')).slice(0,+$('count').value).map(e=>e.value),
 dyes:Array.from(document.querySelectorAll('#seats input'),e=>e.value),kits:Array.from(document.querySelectorAll('#seats .kit'),e=>e.selectedIndex),
 snakes:routes('snakes'),ladders:routes('ladders')}
 try{
  if(!c.snakes.some(([a,b])=>a===84&&b===40)||!c.ladders.some(([a,b])=>a===55&&b===83))throw Error()
  await newMatch(c)
 }catch{$('problem').textContent='Check the routes. Use unique starts, ascending ladders and descending snakes. Keep 55-83 and 84-40.'}
}
$('mode').onchange=$('count').onchange=showFields
$('setup').onclick=settings;$('cancel').onclick=()=>dialog.close()
$('restart').onclick=()=>newMatch(state.config)
dialog.onclose=controls
button.onclick=()=>playTurn();$('redo').onclick=()=>playTurn(true)
async function boot(){
 const r=await fetch('rig.gz'),bytes=await r.arrayBuffer(),stream=new Blob([bytes]).stream()
 init(await new Response(new Uint8Array(bytes)[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json())
 let saved
 try{saved=await Store.load()}catch{saveOK=false}
 state=saved?.match??Rules.create();pending=saved?.pending??null
 $('die').textContent=pending??state.last?.die??'–'
 message.textContent=pending?'Resume your choice. Keep the roll or reroll.':saved?'Match restored on this device.':'Roll to start. Tap the board to zoom.'
 ready=true;refresh();requestAnimationFrame(loop)
}
boot().catch(e=>{message.textContent='Cannot start the game. Serve the folder over HTTP.';console.error(e)})
