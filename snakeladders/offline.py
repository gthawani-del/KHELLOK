from pathlib import Path
import base64
def uri(file,mime):
 return 'data:'+mime+';base64,'+base64.b64encode(Path(file).read_bytes()).decode()
s=Path('index.html').read_text()
for css in ['durbar-art','durbar']:
 s=s.replace('<link rel="stylesheet" href="'+css+'.css">','<style>'+Path(css+'.css').read_text()+'</style>')
for f in ['rules','storage','renderer','pieces','characters','cobra','scene','app','settings','durbar']:
 s=s.replace('<script src="'+f+'.js"></script>','<script>\n'+Path(f+'.js').read_text()+'\n</script>')
s=s.replace('board.webp',uri('board.webp','image/webp')).replace('rig.gz',uri('rig.gz','application/octet-stream'))
s=s.replace('sculpt.gz',uri('sculpt.gz','application/octet-stream'))
Path('Cobras-Phase20.html').write_text(s)


