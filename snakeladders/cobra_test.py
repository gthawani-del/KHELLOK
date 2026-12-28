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
        t.click('figure')
    t.wait_for_timeout(2600)
    assert t.evaluate("state.players[0].square===83 && !busy")
    t.click('#roll')
    for condition in ["action==='strike'", "action==='swallow'", "!busy"]:
        t.wait_for_function(condition)
        print(condition,t.evaluate('performance.now()'),flush=True)
    assert t.evaluate("state.players[0].square===40&&state.last.from===83&&state.last.die===1")
    t.wait_for_timeout(1650)
    t.close()
    t.video.save_as('CloseF.webm' if close else 'BoardF.webm')

with sync_playwright() as p:
    browser=launch(p)
    encounter(browser, True)
    encounter(browser, False)
