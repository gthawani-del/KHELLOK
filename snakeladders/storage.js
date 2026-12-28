// The browser owns one save slot. Replace load/save with a versioned database adapter later.
const Store={
 key:'khellok.snakes.1',
 async load(){
  const data=localStorage.getItem(this.key)
  if(!data)return null
  const {match,pending}=JSON.parse(data)
  const state=Rules.restore(JSON.stringify(match))
  if(pending!==null&&(!Number.isInteger(pending)||pending<1||pending>6||!state.players[state.active].available||state.winner!==null))throw Error('Invalid pending roll')
  return {match:state,pending}
 },
 async save(match,pending){
  localStorage.setItem(this.key,JSON.stringify({match,pending}))
 }
}
