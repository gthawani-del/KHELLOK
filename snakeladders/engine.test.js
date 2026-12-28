const assert=require('node:assert/strict')
const R=require('./rules.js')
const make=(opts={})=>R.create({seats:['human','hard'],...opts})
function at(n,d,opts={},rng=()=>0){
 const s=make(opts);s.players[0].square=n
 return R.turn(s,d,rng)
}
assert.equal(at(54,1).end,83)
assert.equal(at(83,1).end,40)
assert.equal(at(82,3).end,85)
const adv={mode:'Adventure',difficulty:'Medium'}
assert.equal(at(54,1,adv).end,40)
assert.equal(at(82,3,adv).end,40)
assert.equal(at(81,1,adv).end,82)
assert.equal(at(81,1,{...adv,difficulty:'Hard'}).end,40)
assert.equal(at(83,1,{...adv,difficulty:'Extreme'},()=>.9).end,84)
assert.equal(at(99,2).end,99)
assert.equal(at(99,1).state.winner,0)
assert.throws(()=>R.turn(at(99,1).state,1))
assert.throws(()=>at(1,7))
assert.throws(()=>make({ladders:[[4,4]]}))
assert.throws(()=>make({seats:['human']}))
assert.equal(at(3,1,{ladders:[[4,50]]}).end,50)
let s=make({reroll:true});s.players[0].square=83
assert.equal(R.redo(s,1,'hard'),true)
assert.equal(R.redo(s,1,'easy'),false)
assert.equal(R.redo(s,1,'human'),false)
let a=R.turn(s,3,Math.random,1)
assert.equal(a.state.players[0].available,false)
assert.equal(s.players[0].available,true)
let back=a.state;back=R.turn(back,2).state
assert.throws(()=>R.turn(back,3,Math.random,1))
assert.deepEqual(R.restore(JSON.stringify(back)),back)
assert.throws(()=>R.restore('{"version":1}'))
// Configuration, round boundaries, immutability and predictable roaming.
const classic=make({roaming:true})
assert.equal(classic.config.roaming,false)
assert.equal(R.forecast(classic),null)
assert.equal(make(adv).config.roaming,true)
assert.equal(R.forecast(make({...adv,roaming:false})),null)
assert.throws(()=>make({interval:0}))
assert.throws(()=>make({interval:6}))
assert.throws(()=>make({roaming:'yes'}))
assert.throws(()=>make({skins:[1,2,3,4]}))
assert.throws(()=>make({characters:[1,2,3,0]}))
assert.throws(()=>make({schemaVersion:9}))
const board=make({...adv,characters:[2,1,0,1],skins:[3,2,1,0]})
const forecast=R.forecast(board)
assert.ok(forecast&&forecast.from!==84&&forecast.to!==forecast.from)
const first=R.turn(board,2)
assert.equal(first.roam,null)
assert.deepEqual(R.forecast(first.state),forecast)
const second=R.turn(first.state,1)
assert.deepEqual(second.roam,forecast)
assert.equal(second.state.config.snakes[forecast.index][0],forecast.to)
assert.equal(board.config.snakes[forecast.index][0],forecast.from)
assert.deepEqual(R.initialConfig(second.state),board.config)
assert.deepEqual(R.restore(JSON.stringify(second.state)),second.state)
assert.deepEqual(R.create(R.initialConfig(second.state)),board)
const pending=R.turn(board,2).state
pending.players[1].square=forecast.to-1
assert.equal(R.turn(pending,1).roam,null)
let slow=make({...adv,interval:2,seats:['human','human','human']})
for(let i=0;i<3;i++){
 assert.equal(R.forecast(slow),null);slow=R.turn(slow,1).state
}
assert.ok(R.forecast(slow))
const legacy={version:1,config:{mode:'Adventure',difficulty:'Easy',reroll:false,seats:['human','easy'],ladders:[[4,25]],snakes:[[19,6]]},active:0,revision:0,winner:null,last:null,players:[{square:1,available:false},{square:1,available:false}]}
const migrated=R.restore(JSON.stringify(legacy))
assert.equal(migrated.config.roaming,false)
assert.equal(migrated.config.schemaVersion,2)
assert.deepEqual(migrated.config.snakes,legacy.config.snakes)
for(let seats=2;seats<=4;seats++)for(const mode of ['Classic','Adventure'])for(const difficulty of ['Easy','Medium','Hard','Extreme']){
 let seed=312,random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 for(let game=0;game<20;game++){
 let m=make({mode,difficulty,seats:Array(seats).fill('human')})
 while(m.winner===null){
  assert.equal(m.active,m.revision%seats)
  let q=R.turn(m,R.die(random),random)
  if(q.roam){
   assert.equal(m.config.mode==='Classic',false)
   assert.equal(q.state.active,0)
   assert.notEqual(q.roam.from,84)
   assert.deepEqual(q.roam,R.forecast(m))
   assert.ok(q.state.players.every(p=>Math.abs(q.roam.to-p.square)>R.radius(m.config)))
  }else assert.deepEqual(q.state.config.snakes,m.config.snakes)
  assert(q.end>=1&&q.end<=100);m=q.state;assert(m.revision<5000)
 }
 assert.equal(m.players[m.winner].square,100)
 }
}
assert.throws(()=>make({ladders:[[55,83]],snakes:[2,3,4,5,6,7].map(x=>[x,1])}))
console.log('PASS · 480 complete games, boundary, reroll, recovery and invalid board checks')
const dressed=make({kits:[2,1,0,0],dyes:['#00c055','#336699','#999999','#c104fa']})
assert.deepEqual(R.restore(JSON.stringify(dressed)),dressed)
assert.throws(()=>make({kits:[3,1,2,0]}))
assert.throws(()=>make({dyes:['invalid']}))
// Run the browser adapter against in-memory localStorage, including the old slot.
const data=new Map()
const localStorage={getItem:key=>data.get(key),setItem:(key,v)=>data.set(key,v)}
const store=require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/storage.js','utf8')+'\nStore',{localStorage,Rules:R})
;(async()=>{
 data.set(store.key,JSON.stringify({match:legacy,pending:null}))
 assert.equal((await store.load()).match.version,2)
 await store.save(second.state,null)
 const record=JSON.parse(data.get(store.key))
 assert.equal(record.schemaVersion,2)
 assert.equal(record.revision,2)
 assert.deepEqual(JSON.parse(JSON.stringify((await store.load()).match)),second.state)
 data.set(store.key,JSON.stringify({...record,revision:1}))
 await assert.rejects(store.load())
 data.set(store.key,JSON.stringify({...record,pending:4}))
 await assert.rejects(store.load())
 console.log('PASS · v1 migration, v2 storage, pending roll and revision checks')
})().catch(e=>{console.error(e);process.exitCode=1})
