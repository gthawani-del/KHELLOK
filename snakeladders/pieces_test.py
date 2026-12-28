from test import *
with sync_playwright() as p:
 b=launch(p);t=page(b)
 t.click('#setup');t.select_option('#count','4')
 t.locator('#seats .kit').first.select_option(label='Royal guard')
 t.locator('#seats input').first.fill('#de38fc')
 t.click('#begin');t.wait_for_function('state.players.length===4&&!busy')
 t.reload();t.wait_for_function('ready')
 assert t.evaluate("kit(0)===2&&dye(0)==='#de38fc'&&state.players.length===4")
 assert t.evaluate("paths.length===4&&rails.length===6&&extras[2].length>extras[1].length")
 print('Equipment and cloth recovered')
 for mode in ['Classic','Adventure']:
  result=t.evaluate('''mode=>{
   const config={...state.config,mode,difficulty:'Medium'}
   state=Rules.create(config);refresh();busy=true
   const bounds=[]
   for(const [kind,actions] of [['snakes',['strike','swallow']],['ladders',['climb']]]){
    for(const pair of state.config[kind]){
     route=pair;pos=pair[0]-(mode==='Adventure'&&kind==='snakes'?1:0)
     const test=Rules.create(config);test.players[0].square=pos-1
     const outcome=Rules.turn(test,1)
     if((outcome.snake||outcome.ladder)[0]!==pair[0] && !(kind==='ladders'&&pair[0]===55))throw Error('route')
     for(const phase of actions){
      action=phase
      for(const f of [.04,.6,.98]){
       u=f;paint(performance.now())
       if(!M.every(Number.isFinite))throw Error('bad pose')
      }
     }
     bounds.push([pos,outcome.end])
    }
   }
   busy=false;return bounds
  }''',mode)
  print(mode,result,flush=True)
