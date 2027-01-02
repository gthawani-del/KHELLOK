"""Record real UI actions, controlling only the die stream for reproducibility."""
from test import launch,page,sync_playwright
import json,subprocess,base64
from pathlib import Path
out=Path('evidence')
out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=launch(p)
 for mode in ['Classic','Adventure']:
  t=b.new_page(viewport=dict(width=390,height=844))
  t.route('https://board.test/**',lambda r:r.fulfill(path=r.request.url.split('/')[-1]))
  t.goto('https://board.test/index.html')
  t.wait_for_function('ready&&rendered>0')
  t.wait_for_timeout(600)
  errors=[]
  t.on('pageerror',lambda err:print(err,flush=True) or errors.append(str(err)))
  t.evaluate("""()=>{window.timings=[];const original=paint;paint=function(...args){original(...args);if(busy&&action!=='idle')timings.push([state.revision,action,u,performance.now()])}}""")
  session=t.context.new_cdp_session(t)
  folder=Path(mode);folder.mkdir(exist_ok=True)
  times=[]
  def save(frame):
   session.send('Page.screencastFrameAck',{'sessionId':frame['sessionId']})
   (folder/f'{len(times)}.jpg').write_bytes(base64.b64decode(frame['data']))
   times.append(frame['metadata']['timestamp'])
  session.on('Page.screencastFrame',save)
  session.send('Page.startScreencast',dict(format='jpeg',quality=94))
  def click(id,delay=850):
   t.wait_for_timeout(delay)
   if id!='roll': t.screenshot(path=str(out/(mode+'-'+id+'.jpg')))
   t.locator('#'+id).click(timeout=3500)
  click('newGame',1500);click(mode)
  if mode=='Adventure':
   click('roaming');click('next')
  t.locator('.control').nth(1).select_option('human')
  click('reroll');click('next');click('next',1400);click('begin',1200)
  click('pause',1300);click('resume')
  ruby=[3,4,4]+([1] if mode=='Classic' else [])+[5,6,6,6,6,6]
  for i,d in enumerate(ruby):
   for player in range(2):
    if player and i==len(ruby)-1: break
    die=d if not player else (2 if i==2 else 1)
    t.evaluate('d=>{Rules.die=()=>d}',die)
    click('roll',300)
    t.wait_for_function('pending!==null')
    click('roll',850 if i==0 else 220)
    t.wait_for_function('n=>!busy&&state.revision===n',arg=2*i+1+player)
    if i==2 and not player:assert t.evaluate('state.players[0].square')==(83 if mode=='Classic' else 40)
  assert t.evaluate('state.winner===0&&state.players[0].square===100')
  t.wait_for_selector('#victory[open]')
  t.screenshot(path=str(out/(mode+'-won.jpg')))
  t.wait_for_timeout(2200)
  session.send('Page.stopScreencast')
  (out/(mode+'-frames.json')).write_text(json.dumps(t.evaluate('timings')))
  assert not errors,errors
  # Chromium may send a stale surface before the first full viewport frame.
  import struct
  def size(j):
   raw=(folder/f'{j}.jpg').read_bytes()
   at=raw.index(b'\xff\xc0')
   return struct.unpack('>HH',raw[at+5:at+9])
  first=next(j for j in range(len(times)) if size(j)==(844,390))
  assert first<4 and all(size(j)==(844,390) for j in range(first,len(times)))
  (folder/'seq').write_text(''.join(f"file '{j}.jpg'\noption framerate 1000\nduration {max(.001,y-x)}\n" for j,(x,y) in enumerate(zip(times,times[1:]+[times[-1]+.1])) if j>=first))
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',mode+'/seq','-fps_mode','vfr','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','15','-movflags','faststart',str(out/(mode+'.mp4'))],check=True)
  print(mode,'menu to victory passed',flush=True)
  t.close()
 b.close()
