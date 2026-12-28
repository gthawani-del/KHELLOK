// The dialog edits a draft. Only Start or Restart may replace the saved match.
;(()=>{
 const seatRows=[]
 function field(parent,title,control,name){
  const label=document.createElement('label')
  label.className='field '+control.className
  label.append(title,control)
  control.setAttribute('aria-label',name+' '+title.toLowerCase())
  parent.append(label)
  return control
 }
 function dropdown(parent,title,cls,items,name){
  const select=document.createElement('select')
  select.className=cls
  items.forEach(item=>select.add(Array.isArray(item)?new Option(item[1],item[0]):new Option(item)))
  field(parent,title,select,name)
  // Keep test and keyboard selectors on the control, not its label.
  select.parentElement.className='field '+(cls==='kit'?'equipment':'')
  return select
 }
 names.forEach((name,i)=>{
  const seat=document.createElement('div'),look=document.createElement('div')
  seat.className='seatSetup';look.className='lookSetup'
  seat.style.order=i*2;look.style.order=i*2+1
  const heading=document.createElement('b')
  heading.textContent=name;seat.append(heading)
  const control=dropdown(seat,'Control','control',[['human','Human'],['easy','CPU · Easy'],['normal','CPU · Normal'],['hard','CPU · Hard']],name)
  const equipment=dropdown(seat,'Equipment','kit',liveries,name)
  const colour=document.createElement('input')
  colour.type='color';colour.className='cloth';field(seat,'Cloth',colour,name)
  const character=dropdown(look,'Character','character',characterNames,name)
  const skin=dropdown(look,'Skin','skin',skinNames,name)
  seatRows.push({seat,look,control,equipment,colour,character,skin})
  $('seats').append(seat);$('appearance').append(look)
 })
 function showFields(){
  const adventure=$('mode').value==='Adventure'
  $('adventure').hidden=!adventure
  $('frequency').hidden=!$('roaming').checked
  const danger=[
   'Only the head square triggers a bite.',
   'A head also strikes one number on either side.',
   'A head also strikes up to two numbers on either side.',
   'Within two numbers of a head, each landing has a 50% bite chance.'
  ]
  $('ruleNote').textContent=adventure?danger[$('difficulty').selectedIndex]+' '+($('roaming').checked?'A round ends when everyone has played.':'Heads stay fixed.'):'Heads stay fixed. Only landing on a head triggers a bite.'
  seatRows.forEach(({seat,look},i)=>{seat.hidden=look.hidden=i>=+$('count').value})
 }
 function populate(c){
  for(const k of ['mode','difficulty','interval'])$(k).value=c[k]
  $('count').value=c.seats.length
  $('reroll').checked=c.reroll
  $('roaming').checked=c.mode==='Classic'||c.roaming
  for(const k of ['snakes','ladders'])$(k).value=c[k].map(pair=>pair.join('-')).join(', ')
  seatRows.forEach(({control,equipment,colour,character,skin},i)=>{
   control.value=c.seats[i]??'human'
   equipment.selectedIndex=c.kits?.[i]??i%3
   colour.value=c.dyes?.[i]??house[i]
   character.selectedIndex=c.characters?.[i]??i%characterNames.length
   skin.selectedIndex=c.skins?.[i]??0
  })
  $('problem').textContent=''
  showFields()
 }
 function validate(c){
  const config=Rules.create(c).config
  if(!config.snakes.some(([a,b])=>a===84&&b===40)||!config.ladders.some(([a,b])=>a===55&&b===83))throw Error('Missing landmark')
  return config
 }
 function draft(){
  const routes=k=>$(k).value.split(',').map(text=>{
   if(!/^\s*\d+\s*-\s*\d+\s*$/.test(text))throw Error('Invalid route')
   return text.split('-').map(Number)
  })
  return validate({
   schemaVersion:2,mode:$('mode').value,difficulty:$('difficulty').value,
   roaming:$('mode').value==='Adventure'&&$('roaming').checked,interval:+$('interval').value,
   reroll:$('reroll').checked,seats:seatRows.slice(0,+$('count').value).map(row=>row.control.value),
   dyes:seatRows.map(row=>row.colour.value),kits:seatRows.map(row=>row.equipment.selectedIndex),
   characters:seatRows.map(row=>row.character.selectedIndex),skins:seatRows.map(row=>row.skin.selectedIndex),
   snakes:routes('snakes'),ladders:routes('ladders')
  })
 }
 function invalid(text){
  $('problem').textContent=text||'Check routes. Use unique starting squares and a reachable finish. Keep 55-83 and 84-40.'
  $('problem').scrollIntoView({block:'center'})
 }
 function exportJSON(download){
  try{
   const data=JSON.stringify(draft(),null,2)
   $('problem').textContent=''
   $('preset').value=data
   if(download){
    const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url;link.download='Cobras-board.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
   }else $('preset').select()
   $('jsonNote').textContent=download?'Download requested.':'Settings exported. Copy the JSON or download it.'
  }catch{invalid()}
 }
 $('exportPreset').onclick=()=>exportJSON(false)
 $('downloadPreset').onclick=()=>exportJSON(true)
 $('importPreset').onclick=()=>{
  try{
   const data=JSON.parse($('preset').value)
   const keys=['mode','difficulty','seats','characters','skins','dyes','kits','roaming','interval','reroll','snakes','ladders']
   if(data.schemaVersion!==2||!keys.every(k=>Object.hasOwn(data,k)))throw Error('Incomplete preset')
   populate(validate(data))
   $('jsonNote').textContent='Preset applied. Start game to play.'
  }catch{invalid('Use a valid, complete version 2 board preset. Check routes, seats and appearance choices.')}
 }
 $('options').oninput=()=>{$('problem').textContent='';$('jsonNote').textContent=''}
 for(const key of ['mode','difficulty','count','roaming'])$(key).onchange=showFields
 $('setup').onclick=()=>{
  if(busy||!ready)return
  clearTimeout(timer)
  populate(Rules.initialConfig(state))
  $('routes').open=$('jsonPanel').open=false
  $('preset').value=$('jsonNote').textContent=''
  dialog.showModal();dialog.scrollTop=0
 }
 $('cancel').onclick=()=>dialog.close()
 $('restart').onclick=()=>newMatch(Rules.initialConfig(state))
 $('begin').onclick=async()=>{
  let c
  try{c=draft()}catch{return invalid()}
  await newMatch(c)
 }
})()
