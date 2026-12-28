"""Controlled presentation of a single strike, separate from the random match tests."""
from test import *
with sync_playwright() as p:
 b=launch(p)
 t=page(b,True)
 t.evaluate('''()=>{
   state=Rules.create({seats:['human','human']})
   state.players[0].square=83
   refresh()
   $('forecast').textContent='Cobra close-up · Controlled roll of 1'
   $('msg').textContent='Safe on 83. The cobra is alert.'
   fig.click()
   // Re-centre the lens on the cobra without changing its pose.
   const px=project(...location3(84))[0]
   focusX=limit((px-180)/720)*W
   fig.style.backgroundPosition=(100*focusX/W)+'% 0%'
   cachedConfig=null
   Rules.die=()=>1
 }''')
 t.wait_for_timeout(1500)
 t.evaluate('''()=>{
    // Keep the inspection lens in place through the lunge.
    const open=fig.click
    fig.click=()=>{}
    $('roll').click()
    fig.click=open
 }''')
 t.wait_for_function("action==='strike'")
 t.wait_for_function("action==='swallow'")
 t.evaluate('''()=>{
    zoom=false;fig.style.backgroundSize='cover';fig.style.backgroundPosition='center';cachedConfig=null
 }''')
 t.wait_for_function('!busy')
 assert t.evaluate('state.players[0].square===40&&state.last.from===83&&state.last.die===1')
 t.wait_for_timeout(1300)
 t.close();t.video.save_as('Cobra.webm')
