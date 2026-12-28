// Deterministic turn resolver. Supply the die and an RNG for Extreme strikes.
const Rules=(()=>{
 const defaults={schemaVersion:2,roaming:false,interval:1,
  characters:[0,1,2,0],skins:[0,1,2,3],kits:[0,1,2,0],
  dyes:['#d42a35','#1876d9','#f6a620','#119266'],mode:'Classic',difficulty:'Medium',reroll:false,seats:['human','normal'],
  ladders:[[4,25],[13,34],[29,51],[38,59],[55,83],[69,94]],
  snakes:[[19,6],[47,35],[84,40],[97,90]]}
 const radii={Easy:0,Medium:1,Hard:2,Extreme:2}
 const check=(ok)=>{if(!ok)throw Error('Invalid match configuration or turn')}
 const cell=n=>Number.isInteger(n)&&n>=1&&n<=100
 const roll=n=>Number.isInteger(n)&&n>=1&&n<=6
 const validBoards=new Map()
 function create(opts={}){
  check(opts&&typeof opts==='object'&&!Array.isArray(opts)&&Object.keys(opts).every(k=>Object.hasOwn(defaults,k)))
  const config=JSON.parse(JSON.stringify({...defaults,...opts}))
  const {mode,difficulty,seats,ladders,snakes,reroll,interval}=config
  check(config.schemaVersion===2&&Number.isInteger(interval)&&interval>=1&&interval<=5)
  check(typeof config.roaming==='boolean')
  config.roaming=mode==='Adventure'&&opts.roaming!==false
  for(const [arr,max] of [[config.characters,2],[config.kits,2],[config.skins,3]]){
   check(Array.isArray(arr)&&arr.length===4&&arr.every(id=>Number.isInteger(id)&&id>=0&&id<=max))
  }
  check(['Classic','Adventure'].includes(mode)&&Object.keys(radii).includes(difficulty)&&typeof reroll==='boolean')
  check(Array.isArray(seats)&&seats.length>=2&&seats.length<=4&&seats.every(k=>['human','easy','normal','hard'].includes(k)))
  check(Array.isArray(config.dyes)&&config.dyes.length===4&&config.dyes.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)))
  const sources=new Set()
  for(const [list,dir] of [[ladders,1],[snakes,-1]]){
   check(Array.isArray(list))
   for(const pair of list){
    check(Array.isArray(pair)&&pair.length===2)
    const [from,to]=pair
    check(cell(from)&&cell(to)&&from>1&&from<100&&(to-from)*dir>0&&!sources.has(from))
    sources.add(from)
   }
  }
  check(playable(config))
  return {version:2,config,homeSnakes:snakes.map(pair=>pair.slice()),players:seats.map(()=>({square:1,available:reroll})),active:0,revision:0,winner:null,last:null}
 }
 function playable(config){
  // Cache only route geometry and outcome rules. No player data or luck is cached.
  const {mode,difficulty,ladders,snakes}=config
  const key=JSON.stringify([mode,difficulty,ladders,snakes])
  if(validBoards.has(key))return validBoards.get(key)
  // Validate every square, including seats stranded by a future relocation.
  const back=Array.from({length:101},()=>new Set())
  for(let from=1;from<100;from++){
   for(let die=1;die<=6;die++)for(const chance of (difficulty==='Extreme'?[0,0.99]:[0])){
    const to=outcome(config,from,die,()=>chance).end
    back[to].add(from)
   }
  }
  const paths=new Set([100])
  for(const to of paths)for(const from of back[to])paths.add(from)
  const valid=paths.size===100
  if(validBoards.size>=512)validBoards.delete(validBoards.keys().next().value)
  validBoards.set(key,valid)
  return valid
 }
 function initialConfig(state){
  return JSON.parse(JSON.stringify({...state.config,snakes:state.homeSnakes}))
 }
 // Plan from the start of the round. A route can only roam horizontally by
 // up to two squares from its home. A player in its new range cancels the move.
 function forecast(s){
  const c=s.config
  if(s.winner!==null||c.mode!=='Adventure'||!c.roaming)return null
  const round=Math.floor(s.revision/s.players.length)+1
  if(round%c.interval!==0)return null
  const indices=c.snakes.map((_,i)=>i).filter(i=>s.homeSnakes[i][0]!==84)
  const cycle=round/c.interval-1
  const occupied=new Set([...c.ladders.flat(),...c.snakes.flat(),...s.homeSnakes.flat()])
  for(let k=0;k<indices.length;k++){
   const index=indices[(cycle+k)%indices.length]
   const [from,tail]=c.snakes[index],home=s.homeSnakes[index][0]
   const sign=Math.floor(cycle/indices.length)%2===0?-1:1
   for(const delta of [0,2*sign,sign,-2*sign,-sign]){
    const to=home+delta
    if(to===from||to<=tail||to>99||Math.floor((to-1)/10)!==Math.floor((home-1)/10))continue
    if(to!==home&&occupied.has(to))continue
    if(c.snakes.some(([head],i)=>i!==index&&Math.abs(head-to)<=2*radius(c)))continue
    const change={from,to,index}
    if(playable(relocate(c,change)))return change
   }
  }
  return null
 }
 function relocate(c,{index,to}){
  return {...c,snakes:c.snakes.map((pair,i)=>i===index?[to,pair[1]]:pair)}
 }
 function restore(raw){
  const s=JSON.parse(raw)
  check(s&&s.config&&[1,2].includes(s.version))
  // Preserve fixed positions for old matches even in Adventure.
  if(s.version===1){
   s.config=create({...s.config,roaming:false}).config
   s.homeSnakes=s.config.snakes.map(pair=>pair.slice())
   s.version=2
  }
  const current=create(s.config)
  check(Object.keys(defaults).every(k=>Object.hasOwn(s.config,k)))
  check(s.config.roaming===current.config.roaming)
  check(Array.isArray(s.homeSnakes)&&s.homeSnakes.length===s.config.snakes.length)
  const initial=create(initialConfig(s))
  check(Array.isArray(s.players)&&s.players.length===initial.players.length)
  s.config.snakes.forEach(([head,tail],i)=>{
   const [home,end]=s.homeSnakes[i]
   check(end===tail&&(home===head||(s.config.roaming&&home!==84&&head!==84&&Math.abs(home-head)<=2&&Math.floor((home-1)/10)===Math.floor((head-1)/10))))
  })
  check(s.players.every(p=>cell(p.square)&&typeof p.available==='boolean'&&(!p.available||s.config.reroll)))
  check(Number.isSafeInteger(s.revision)&&s.revision>=0)
  const winners=s.players.flatMap((p,i)=>p.square===100?[i]:[])
  check(winners.length<=1&&s.winner===(winners[0]??null))
  check(s.active===(s.revision-(s.winner===null?0:1))%s.players.length&&(s.winner===null||s.active===s.winner))
  check(s.revision===0?s.last===null:roll(s.last?.die))
  return s
 }
 const radius=c=>c.mode==='Classic'?0:radii[c.difficulty]
 function outcome(c,from,d,random){
  const over=from+d>100,landed=over?from:from+d
  if(over)return {landed,end:from,over}
  const ladder=c.ladders.find(([a])=>a===landed)
  const top=ladder?ladder[1]:landed
  let snake=top===100?null:c.snakes.filter(([a])=>Math.abs(a-top)<=radius(c))
    .sort(([a],[b])=>Math.abs(a-top)-Math.abs(b-top)||a-b)[0]
  if(snake&&c.mode==='Adventure'&&c.difficulty==='Extreme'&&random()>=.5)snake=null
  return {landed,ladder,top,snake,end:snake?snake[1]:top,over}
 }
 function turn(s,die,random=Math.random,discard=null){
  const {active,config}=s,p=s.players[active]
  check(s.winner===null&&roll(die)&&(discard===null||(p.available&&roll(discard))))
  const result=outcome(config,p.square,die,random)
  const players=s.players.map((v,i)=>i===active?{square:result.end,available:v.available&&discard===null}:v)
  const won=result.end===100
  const last={actor:active,from:p.square,die,discard,end:result.end}
  const state={...s,players,revision:s.revision+1,winner:won?active:null,active:won?active:(active+1)%players.length,last}
  const warning=!won&&state.active===0?forecast(s):null
  const roam=warning&&players.every(p=>Math.abs(warning.to-p.square)>radius(config))?warning:null
  if(roam)state.config=relocate(config,roam)
  return {...result,state,roam}
 }
 function redo(s,d,skill){
  const p=s.players[s.active]
  if(!p.available||!['normal','hard'].includes(skill))return false
  const score=n=>{
   const value=r=>{const q=outcome(s.config,p.square,n,()=>r);return q.end===100?200:q.end}
   return (value(0)+value(.99))/2
  }
  if(skill==='normal')return score(d)<p.square
  return score(d)<[1,2,3,4,5,6].reduce((v,n)=>v+score(n),0)/6-2
 }
 return {create,turn,restore,redo,defaults,radius,forecast,initialConfig,die:(rng=Math.random)=>1+Math.floor(rng()*6)}
})()
if(typeof module!=='undefined')module.exports=Rules
