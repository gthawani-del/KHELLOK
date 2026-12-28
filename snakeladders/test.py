from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 path=next(Path.home().glob('.cache/ms-playwright/chromium_headless_shell-*/**/headless_shell'),None)
 b=p.chromium.launch(executable_path=str(path) if path else None,args=['--no-sandbox','--disable-gpu','--disable-webgl'])
 print(b.version,flush=True)
 for name in ['Classic','Medium','Easy']:
  size=dict(width=720,height=1040);errors=[]
  t=b.new_page(viewport=size,record_video_dir='captures',record_video_size=size)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.route('https://board.test/**',lambda r:r.fulfill(path=r.request.url.split('/')[-1]))
  t.goto('https://board.test/index.html')
  t.wait_for_function('rendered>1',timeout=10000)
  assert t.evaluate('document.querySelectorAll("video").length===0')
  if name!='Classic':
   t.select_option('#mode','Adventure')
   t.select_option('#level',name)
  t.wait_for_timeout(850)
  for end in ([40] if name=='Medium' else [83,40]):
   t.click('#roll');t.mouse.move(2,2)
   if end==83 or name=='Medium':
    t.wait_for_function('action==="climb"')
    assert t.evaluate('pos===55&&roll.disabled')
   if end==40:
    t.wait_for_function('action==="strike"')
    print(name,t.evaluate('[pos,action,rendered]'),flush=True)
    assert t.evaluate('pos')==(83 if name=='Medium' else 84)
    t.wait_for_function('action==="slide"')
   t.wait_for_function('!busy')
   assert t.evaluate('pos')==end
   print(name,t.evaluate('[msg.textContent,rendered]'),errors,flush=True)
   t.wait_for_timeout(1800)
  assert not errors
  t.close();t.video.save_as('8'+name+'.webm')
