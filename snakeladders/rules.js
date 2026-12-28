// Deterministic turn resolver. Supply the die and an RNG for Extreme strikes.
const Rules=(()=>{
 const defaults={mode:'Classic',difficulty:'Medium',reroll:false,seats:['human','normal'],
  ladders:[[4,25],[13,34],[29,51],[38,59],[55,83],[69,94]],
  snakes:[[19,6],[47,35],[84,40],[97,90]]}
 const radii={Easy:0,Medium:1,Hard:2,Extreme:2}
 const check=(ok)=>{if(!ok)throw Error('Invalid match configuration or turn')}
 const cell=n=>Number.isInteger(n)&&n>=1&&n<=100
 const roll=n=>Number.isInteger(n)&&n>=1&&n<=6
 function create(opts={}){
  const config=JSON.parse(JSON.stringify({...defaults,...opts}))
  const {mode,difficulty,seats,ladders,snakes,reroll}=config
  check(['Classic','Adventure'].includes(mode)&&Object.keys(radii).includes(difficulty)&&typeof reroll==='boolean')
  check(Array.isArray(seats)&&seats.length>=2&&seats.length<=4&&seats.every(k=>['human','easy','normal','hard'].includes(k)))
  if(config.dyes!==undefined)check(Array.isArray(config.dyes)&&config.dyes.length===4&&config.dyes.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)))
  if(config.kits!==undefined)check(Array.isArray(config.kits)&&config.kits.length===4&&config.kits.every(x=>[0,1,2].includes(x)))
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
  // Reject a closed group of reachable squares with no path to victory.
  const seen=new Set([1]),back=Array.from({length:101},()=>new Set())
  for(const from of seen){
   if(from===100)continue
   for(let die=1;die<=6;die++)for(const chance of (difficulty==='Extreme'?[0,0.99]:[0])){
    const to=outcome(config,from,die,()=>chance).end
    seen.add(to);back[to].add(from)
   }
  }
  const paths=new Set([100])
  for(const to of paths)for(const from of back[to])paths.add(from)
  check([...seen].every(n=>paths.has(n)))
  return {version:1,config,players:seats.map(()=>({square:1,available:reroll})),active:0,revision:0,winner:null,last:null}
 }
 function restore(raw){
  const s=JSON.parse(raw),initial=create(s.config)
  check(s.version===1&&JSON.stringify(s.config)===JSON.stringify(initial.config)&&Array.isArray(s.players)&&s.players.length===initial.players.length)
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
  return {...result,state}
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
 return {create,turn,restore,redo,defaults,radius,die:(rng=Math.random)=>1+Math.floor(rng()*6)}
})()
if(typeof module!=='undefined')module.exports=Rules
