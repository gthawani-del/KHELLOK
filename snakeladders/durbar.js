// The existing settings dialog owns the draft and validates routes on Start.
const screens=['modes','danger','people','looks','board']
let step=0,seatIndex=0
const controlsFor=cls=>Array.from(document.querySelectorAll('.'+cls))
function showHome(saved=true){
 clearTimeout(timer)
 $('continue').hidden=!saved||state.winner!==null
 $('home').showModal()
}
function syncTray(){
 $('tray').classList.toggle('choice',!!pending&&!busy)
 const d=Number(pending||$('die').textContent.split('→').pop())||5
 const face=$('die')
 face.setAttribute('aria-label','Die '+d)
 const dots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][d-1]
 face.querySelectorAll('i').forEach(dot=>dot.remove())
 for(const n of dots){
  const dot=document.createElement('i')
  dot.style.left=(22+28*(n%3))+'%'
  dot.style.top=(22+28*Math.floor(n/3))+'%'
  face.append(dot)
 }
}
function celebrate(){
 clearTimeout(timer)
 $('winner').textContent=names[state.winner]+' wins'
 $('ranks').replaceChildren(...state.players.map((p,i)=>({name:names[i],n:p.square})).sort((a,b)=>b.n-a.n).map(p=>{
  const row=document.createElement('label');row.textContent=p.name
  const n=document.createElement('b');n.textContent=p.n;row.append(n);return row
 }))
 $('victory').showModal()
}
function pauseGame(fromHome){
 clearTimeout(timer)
 $('pauseTitle').textContent=fromHome?'Preferences':'Paused'
 $('resume').textContent=fromHome?'Back':'Resume'
 $('exit').hidden=fromHome
 $('break').showModal()
}
$('pause').onclick=()=>pauseGame(false)
$('gear').onclick=()=>pauseGame(true)
$('resume').onclick=()=>$('break').close()
$('break').onclose=controls
$('exit').onclick=()=>{$('break').close();showHome()}
$('continue').onclick=()=>{$('home').close();refresh()}
$('home').oncancel=$('victory').oncancel=e=>e.preventDefault()
$('learn').onclick=$('rulesLink').onclick=()=>$('help').showModal()
$('got').onclick=()=>$('help').close()
$('rematch').onclick=()=>{$('victory').close();newMatch(Rules.initialConfig(state))}
$('homeAgain').onclick=()=>{$('victory').close();showHome()}
const launchSetup=$('setup').onclick
let menuOrigin=false
function setupFlow(home){
 menuOrigin=home
 if(home)$('home').close()
 if(!zoom){
  const snapshot=document.createElement('canvas')
  snapshot.width=540;snapshot.height=480
  const ctx=snapshot.getContext('2d')
  for(const layer of [back,front])ctx.drawImage(layer,0,0,540,480)
  const src=snapshot.toDataURL('image/webp',.9)
  for(const box of document.querySelectorAll('.boardArt')){
   const image=new Image();image.src=src;image.alt='Current board'
   box.replaceChildren(image)
  }
 }
 launchSetup()
 pageAt(0)
}
$('newGame').onclick=()=>setupFlow(true)
$('setup').onclick=()=>setupFlow(false)
function buttons(id,items,selected,choose){
 $(id).replaceChildren(...items.map((name,i)=>{
  const el=document.createElement('button')
  el.textContent=name;el.setAttribute('aria-pressed',i===selected)
  el.onclick=()=>choose(i)
  return el
 }))
}
function selections(){
 for(const [box,key] of [['numbers','count'],['levels','difficulty']]){
  buttons(box,Array.from($(key).options,o=>o.text),$(key).selectedIndex,i=>{
   $(key).selectedIndex=i;$(key).onchange();selections()
  })
 }
}
function outfit(i){
 seatIndex=i
 buttons('tabs',names.slice(0,+$('count').value),i,outfit)
 controlsFor('lookSetup').forEach((e,j)=>e.hidden=j!==i)
 const hero=controlsFor('character')[i].selectedIndex
 $('portrait').className='art hero'+hero
 $('portrait').setAttribute('aria-label',characterNames[hero]+' portrait')
 const cloth=document.querySelectorAll('input.cloth')[i]
 buttons('swatches',house.map(()=>''),house.indexOf(cloth.value),j=>{cloth.value=house[j];outfit(i)})
 Array.from($('swatches').children).forEach((el,j)=>{
  el.style.background=house[j];el.setAttribute('aria-label',names[j]+' cloth')
 })
}
controlsFor('seatSetup').forEach((seat,i)=>{
 const look=controlsFor('lookSetup')[i]
 look.append(seat.querySelector('.equipment'),seat.querySelector('input').parentElement)
 look.querySelector('.character').onchange=()=>outfit(i)
 look.querySelector('input').onchange=()=>outfit(i)
})
function pageAt(i){
 step=i
 screens.forEach((id,j)=>$(id).hidden=j!==i)
 $('dialogTitle').textContent=['Choose mode','Adventure','Players','Warrior','Board'][i]
 $('next').hidden=i===0||i===4
 $('next').textContent=i===3?'Confirm':'Next'
 $('begin').hidden=i!==4
 if(i===1||i===2)selections()
 if(i===3)outfit(0)
 dialog.scrollTop=0
}
for(const mode of ['Classic','Adventure'])$(mode).onclick=()=>{
 $('mode').value=mode;$('mode').onchange();pageAt(mode==='Classic'?2:1)
}
$('next').onclick=()=>pageAt(step+1)
$('cancel').onclick=()=>{
 if(step)return pageAt(step===2&&$('mode').value==='Classic'?0:step-1)
 dialog.close();if(menuOrigin)showHome()
}
dialog.oncancel=e=>{e.preventDefault();$('cancel').click()}
boot().catch(e=>{message.textContent='Cannot start the game. Serve the folder over HTTP.';console.error(e)})
