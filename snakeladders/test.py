from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
def launch(p):
 path=next(Path.home().glob('.cache/ms-playwright/chromium_headless_shell-*/**/headless_shell'),None)
 return p.chromium.launch(executable_path=str(path) if path else None,args=['--disable-gpu','--disable-webgl'])
def page(b,record=False):
 size=dict(width=720,height=1060)
 opts=dict(record_video_dir='captures',record_video_size=size) if record else {}
 t=b.new_page(viewport=size,**opts)
 t.on('pageerror',lambda e:print('ERROR',e,flush=True))
 t.route('https://board.test/**',lambda r:r.fulfill(path=r.request.url.split('/')[-1]))
 t.goto('https://board.test/index.html')
 t.wait_for_function('ready&&rendered>0',timeout=20000)
 return t
def match(b,mode):
 t=page(b,True)
 t.select_option('#speed','8')
 t.click('#setup');t.select_option('#mode',mode)
 if mode=='Adventure':
  t.select_option('#difficulty','Medium')
  t.locator('#appearance .character').first.select_option(label='Maharaja')
  t.locator('#appearance .skin').first.select_option(label='Temple Gold')
  t.locator('#seats .kit').first.select_option(label='Royal guard')
  t.locator('#seats input').first.fill('#ba49db')
  t.locator('#seats input').nth(1).fill('#11ae92')
 t.click('#begin');t.mouse.move(1,1)
 t.wait_for_function('!busy')
 assert t.evaluate('state.players.every(p=>p.square===1)&&state.config.mode')==mode
 t.wait_for_timeout(700)
 t.click("figure");t.wait_for_timeout(1300);t.click("figure")
 turns=[]
 for i in range(1000):
  if t.evaluate('state.winner!==null'):break
  if t.evaluate("state.config.seats[state.active]==='human'"):
   t.click('#roll');t.mouse.move(1,1)
  t.wait_for_function('state.revision>='+str(i+1),timeout=15000)
  s=t.evaluate('state')
  assert s['revision']==i+1
  turns.append(s['last'])
  print(mode,i+1,s['last'],s['config']['snakes'],flush=True)
 assert s['players'][s['winner']]['square']==100 and s['last']['from']+s['last']['die']==100
 assert t.evaluate('document.querySelectorAll("video").length===0')
 t.wait_for_timeout(2200)
 t.close();t.video.save_as(mode+'.webm')
if __name__=='__main__':
 with sync_playwright() as p:
  b=launch(p)
  for mode in sys.argv[1:] or ['Classic','Adventure']:match(b,mode)
