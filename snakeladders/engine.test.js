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
for(let seats=2;seats<=4;seats++)for(const mode of ['Classic','Adventure'])for(const difficulty of ['Easy','Medium','Hard','Extreme']){
 let seed=312,random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 for(let game=0;game<20;game++){
 let m=make({mode,difficulty,seats:Array(seats).fill('human')})
 while(m.winner===null){
  assert.equal(m.active,m.revision%seats)
  let q=R.turn(m,R.die(random),random)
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
