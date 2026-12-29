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

# The same scale map must have a darker contact edge, brighter middle
# and a less reflective ventral surface than the hood flanks.
hood=maps[1].astype(float)
belly=hood[120:190,60:68]
side=hood[120:190,12:28]
assert belly[:,:,5].mean()>135, 'Ventral scutes are too glossy'
assert belly[:,:,5].std()>3, 'Uniform ventral roughness'
assert belly[:,:,5].mean()>side[:,:,5].mean()
assert belly[:,:,0].mean()>side[:,:,0].mean()*1.45
# Check variable scute spacing at the centre of the throat.
def valleys(line):
    return np.flatnonzero((line[1:-1]<line[:-2]) & (line[1:-1]<=line[2:]))+1
centres=valleys(hood[:,64,7])
spacing=np.diff(centres)
print('Throat pitches',spacing)
assert len(centres)>=18 and spacing.std()>1.0, 'Uniform throat spacing'
print('Atlas checks passed')
