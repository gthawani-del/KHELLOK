// One local slot. Keep the old key so previously saved games can migrate in place.
// Persist settings via Rules.initialConfig(match), current routes via match.config.
const Store={
 key:'khellok.snakes.1',
 async load(){
  const data=localStorage.getItem(this.key)
  if(!data)return null
  const {match,pending,schemaVersion,revision}=JSON.parse(data)
  if(schemaVersion===undefined?match?.version!==1:
     schemaVersion!==2||match?.version!==2||revision!==match.revision)throw Error('Invalid saved match version')
  const state=Rules.restore(JSON.stringify(match))
  if(pending!==null&&(!Number.isInteger(pending)||pending<1||pending>6||
     !state.players[state.active].available||state.config.seats[state.active]!=='human'||
     state.winner!==null))throw Error('Invalid pending roll')
  return {match:state,pending}
 },
 async save(match,pending=null){
  const record={schemaVersion:2,revision:match.revision,match,pending}
  localStorage.setItem(this.key,JSON.stringify(record))
 }
}
