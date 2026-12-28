from test import *
with sync_playwright() as p:
 t=page(launch(p))
 t.evaluate("""()=>{
 const draw=warrior
 let visible=false
 warrior=function(...a){if(a[0]===state.active)visible=true;draw(...a)}
 for(const mode of ['Classic','Adventure']){
  state=Rules.create({mode,difficulty:'Medium'});refresh();busy=true
  route=state.config.snakes[2];pos=mode==='Classic'?84:83
  for(action of ['strike','swallow'])for(u of [0,.54,.61,.82,1]){
   visible=false;paint(2500)
   if(!visible)throw Error(mode+' missing pawn '+action+' '+u)
  }
 }
 }""")
 print('PASS: pawn drawn throughout both encounters')
