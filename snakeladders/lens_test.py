"""The normal Roll control must preserve the inspection lens through a bite."""
from test import launch,page,sync_playwright
with sync_playwright() as p:
 t=page(launch(p))
 for mode in ['Classic','Adventure']:
  seen=t.evaluate("""async mode=>{
   state=Rules.create({mode,difficulty:'Medium',seats:['human','human']})
   state.players[0].square=mode==='Classic'?83:82
   refresh();fig.click();Rules.die=()=>1
   const draw=paint,views=new Set()
   paint=function(...args){if(action==='strike'||action==='swallow')views.add(action+zoom);return draw(...args)}
   await playTurn();paint=draw
   return [[...views],state.players[0].square]
  }""",mode)
  assert seen==[['striketrue','swallowfalse'],40],seen
  print(mode,seen)
