from test import *
with sync_playwright() as p:
 b=launch(p);t=page(b);t.set_viewport_size({'width':390,'height':844})
 t.select_option('#speed','8')
 t.click('#setup');t.select_option('#count','4')
 for sel in t.locator('#seats select:not(.kit)').all():sel.select_option('human')
 t.check('#reroll');t.click('#begin')
 t.click('#roll');t.wait_for_selector('#redo')
 d=t.evaluate('pending');assert 1<=d<=6
 t.reload();t.wait_for_function('ready');assert t.evaluate('pending')==d
 t.select_option('#speed','8')
 t.click('#redo');t.wait_for_function('state.revision===1&&!busy')
 assert t.evaluate('!state.players[0].available&&state.last.discard')==d
 for i in range(2,5):
  t.click('#roll');t.wait_for_selector('#redo');t.click('#roll')
  t.wait_for_function('state.revision==='+str(i)+'&&!busy')
 assert t.evaluate('state.active===0')
 s=t.evaluate('state');t.reload();t.wait_for_function('ready');assert t.evaluate('state')==s
 assert t.evaluate('document.documentElement.scrollWidth<=390')
 t.click('#setup');t.click('#restart');t.wait_for_function('state.revision===0&&!busy')
 assert t.evaluate('state.players.every(p=>p.square===1)')
 print('PASS · 4 local players, pending reroll recovery, keep, discard, rotation, reload, mobile width and restart')
 t.click('#roll');t.wait_for_selector('#redo')
 kept=t.evaluate('pending');t.click('#roll');t.wait_for_function('busy')
 t.reload();t.wait_for_function('ready')
 assert t.evaluate('state.revision===1 && state.players[0].available && state.last.discard===null && state.last.die')==kept
 print('PASS · mid-move recovery and keep')
