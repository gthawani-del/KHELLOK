from test import *
from statistics import mean

record='--record' in sys.argv
with sync_playwright() as p:
 b=launch(p)
 for mode in ['Classic','Adventure']:
  for close in [False,True]:
   if '--quick' in sys.argv and mode=='Adventure':continue
   if '--board' in sys.argv and close:continue
   if '--zoom' in sys.argv and not close:continue
   t=page(b,record)
   if '--warm' in sys.argv:
    t.evaluate("""async mode=>{
     state=Rules.create({mode,seats:['human','human'],difficulty:'Medium'})
     state.players[0].square=mode==='Classic'?83:82
     refresh();fig.click();Rules.die=()=>1
     await playTurn()
    }""",mode)
    assert t.evaluate("state.players[0].square===40")
   print(mode,close,record,t.evaluate('performance.now()'),flush=True)
   t.evaluate("""([mode,close])=>{
    state=Rules.create({mode,seats:['human','human'],difficulty:'Medium'})
    state.players[0].square=mode==='Classic'?83:82;refresh()
    if(close){
     fig.click()

    }
    Rules.die=()=>1
    $('msg').textContent='Controlled roll of 1 · '+(mode==='Classic'?'Safe on 83':'Bite range ±1')
    const draw=paint
    window.jobs=0;window.framesLog=[]
    paint=function(...args){let t=performance.now();draw(...args);if(args[1])jobs++;framesLog.push([action,performance.now(),performance.now()-t,zoom])}
    paint(performance.now())
   }""",[mode,close])
   t.wait_for_timeout(2000 if record else 800)
   t.click('#roll')
   t.wait_for_function('!busy&&state.revision===1')
   assert t.evaluate('state.players[0].square===40')
   print("worker frames",t.evaluate("jobs"),flush=True)
   data=t.evaluate("framesLog")
   strike=[r for r in data if r[0]=='strike']
   assert len(strike)>1 and all(r[3]==close for r in strike)
   assert all(not r[3] for r in data if r[0]=='swallow')
   if close:
    near=[r for r in data if r[0] in ('walk','strike')]
    print('close-up',round(1000*(len(near)-1)/(near[-1][1]-near[0][1]),2),flush=True)
   active=[r for r in data if r[0] in ['walk','strike','swallow']]
   print('motion',round(1000*(len(active)-1)/(active[-1][1]-active[0][1]),2),flush=True)
   for phase in ['idle','walk','strike','swallow']:
    a=[r for r in data[:next(i for i,r in enumerate(data) if r[0]=='walk')] if r[0]==phase] if phase=='idle' else [r for r in data if r[0]==phase]
    if len(a)<2:continue
    gaps=[y[1]-x[1] for x,y in zip(a,a[1:])]
    print(phase,len(a),round(1000/mean(gaps),2),round(mean(x[2] for x in a),2),round(max(gaps)),flush=True)
   if record:t.wait_for_timeout(950)
   t.close()
   if record:t.video.save_as(mode+('Near' if close else 'Board')+'.webm')
