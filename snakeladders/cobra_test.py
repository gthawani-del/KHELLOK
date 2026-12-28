"""Record the live Classic encounter from two lenses with a controlled die."""
from test import launch, page, sync_playwright

def encounter(browser, close):
    t = page(browser, True)
    print(close, t.locator('figure').bounding_box(), t.evaluate('performance.now()'), flush=True)
    t.evaluate("""()=>{
      state=Rules.create({seats:['human','human']})
      state.players[0].square=83
      refresh()
      $('forecast').textContent='Classic · Controlled roll of 1'
      $('msg').textContent='Safe on 83. The cobra is alert.'
      Rules.die=()=>1
    }""")
    if close:
        t.evaluate("""()=>{
          fig.click()
          const start=limit((project(...location3(84))[0]-180)/720)*W
          const [x,y]=project(...location3(40))
          const draw=paint
          function pan(q){
            focusX=mix(start,limit((x-180)/720)*W,q)
            focusY=limit((y-160)/640)*H*q
            fig.style.backgroundPosition=(100*focusX/W)+'% '+(100*focusY/H)+'%'
            cachedConfig=null
          }
          pan(0)
          paint=function(t){
            if(action==='swallow')pan(ease(limit((u-.05)/.9)))
            draw(t)
          }
        }""")
    t.wait_for_timeout(5200)
    assert t.evaluate("state.players[0].square===83 && !busy")
    t.evaluate("""()=>{
      const click=fig.click
      if(zoom)fig.click=()=>{}
      $('roll').click()
      fig.click=click
    }""")
    for condition in ["action==='strike'", "action==='swallow'", "!busy"]:
        t.wait_for_function(condition)
        print(condition,t.evaluate('performance.now()'),flush=True)
    assert t.evaluate("state.players[0].square===40&&state.last.from===83&&state.last.die===1")
    t.wait_for_timeout(1650)
    t.close()
    t.video.save_as('CloseC.webm' if close else 'BoardC.webm')

with sync_playwright() as p:
    browser=launch(p)
    encounter(browser, True)
    encounter(browser, False)
