"""Check the shipped atlas, including tile continuity along the body."""
from pathlib import Path
import gzip
import numpy as np
data=gzip.decompress(Path('sculpt.gz').read_bytes())
offset=6*(73*81+49*49)
maps=np.frombuffer(data[offset:],dtype=np.uint8).reshape(3,256,256,8)
body=maps[0].astype(int)
for a in [0,1]:
    seam=np.abs(np.take(body,0,a)-np.take(body,-1,a)).mean(axis=0)
    inside=np.abs(np.diff(body,axis=a)).mean(axis=(0,1))
    print('Seam vs interior',a,seam.round(2),inside.round(2))
    assert np.all(seam<=inside*1.5+1)
for texture in maps:
    assert np.min(texture[:,:,5])>0
    assert np.ptp(texture[:,:,7])>100
print('Atlas checks passed')
