"""CPU relief sculpt and UV-space bake. Run with NumPy and SciPy."""
import gzip
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
rng=np.random.default_rng(12004)
sin,cos,pi=np.sin,np.cos,np.pi
clip=lambda x:np.clip(x,0,1)
def form(part,u,v):
    a=2*pi*u
    c,s=cos(a),sin(a)
    if part==1:
        w=PchipInterpolator([0,.14,.31,.54,.68,.79,.9,1],[.15,.19,.30,.475,.518,.49,.389,.168])(v)
        x=w*c
        fold=sin(pi*v)*(.13*c**4+.012*cos(49*v+6*c*c)*c*c)
        d=s*(.12+.044*v)+.083*s*s-fold+.022*np.exp(-16*x*x)
        return np.stack([x,d,v],-1)
    knots=[[-.195,.119,.105],[-.09,.189,.154],[.052,.217,.172],[.16,.222,.155],[.255,.194,.144],[.344,.176,.11],[.445,.151,.094],[.505,.092,.066],[.529,.002,.002]]
    y,w,h=np.moveaxis(PchipInterpolator(np.linspace(0,1,len(knots)),knots)(v),-1,0)
    bump=lambda Y,S,D,H:np.exp(-((y-Y)/D)**2-((s-S)/H)**2)
    # Raised supraocular ridge, orbit, cheek muscle and nasal depression.
    x=c*(w+.017*bump(.23,.78,.095,.16)-.024*bump(.26,.53,.065,.22)+.012*bump(.088,.34,.095,.31))
    z=.004+h*np.where(s>=0,s**2*.33+.67*s,.04)+.023*bump(.245,.79,.08,.18)-.014*bump(.44,.57,.03,.16)
    return np.stack([x,-y,z],-1)

def bake(part,N=256):
    y,x=np.indices((N,N))
    u,v=(x+.5)/N,(y+.5)/N
    a=u*2*pi
    cols,rows=[(20,26),(36,24),(18,11)][part]
    j,i=np.indices((rows+3,cols))
    centers=np.stack([i+.5*(j%2)+rng.uniform(-.1,.1,i.shape),j-1+rng.uniform(-.085,.085,i.shape)],-1).reshape(-1,2)
    tree=cKDTree(np.vstack([centers-[cols,0],centers,centers+[cols,0]]))
    dist,idx=tree.query(np.stack([u*cols,v*rows+.13*sin(a*6+v*13)],-1),2)
    index=idx[:,:,0]%len(centers)
    tone=rng.random(len(centers))[index]
    bevel=clip((dist[:,:,1]-dist[:,:,0])*5)
    crown=clip(1-dist[:,:,0]**2*1.8)
    relief=.48*bevel+.52*crown
    value=(.68+.46*tone+.30*tone**6)*(.75+.25*bevel)
    value*=1+.135*sin(34*v+2*cos(a*3))+.09*cos(a*7+v*61)
    rgb=value[...,None]*[108,68,37]
    rough=.49-.14*tone+.16*(1-bevel)
    if part==0:
        rgb*=np.where(cos(25*v+sin(3*a+v*6))>.75,.58,1)[...,None]
        rgb[sin(a)<-.35]=[195,145,82]
    elif part==1:
        X,D,T=np.moveaxis(form(1,u,v),-1,0)
        ratio=abs(X)/(.113+.088*sin(v*pi*.84)**1.4)
        chest=(sin(a)>0)&(ratio<1)
        spots=(tone>.815)&(abs(X)>.2)
        rgb*=np.where(spots,1.63,.74)[...,None]
        ribs=21*v+.35*ratio**2
        f=ribs%1
        plate=(.88+.14*f-.39*(1-f)**7)*(1-.24*ratio**2)
        plate*=np.where((ribs>6)&(ribs<9),.33,1)
        rgb[chest]=plate[chest,None]*[229,178,113]
        relief[chest]=(.9*f**.55)[chest]
        rough[chest]=.54
    else:
        lip=(sin(a)>=0)&(sin(a)<.45)
        rgb[lip]=np.where((v[lip]*13%1<.14)[:,None], [85,52,31],[213,164,98])
        rgb[(sin(a)>.45)&(sin(a)<.7)&(v<.55)]*=.43
        rgb[sin(a)<0]=[101,35,32]
        rough[sin(a)<0]=.39
    # Sculpt dense displacement, then bake its gradients and cavity occlusion.
    high=gaussian_filter(relief,.56,mode='wrap')
    dy,dx=np.gradient(high)
    normal=np.stack([-dx,-dy,np.full_like(dx,.96)],-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    ao=1-clip(gaussian_filter(high,2.2,mode='wrap')-high)*.94
    data=np.dstack([rgb,normal[:,:,:2]*127+128,rough*255,ao*255,high*255])
    return np.clip(data,0,255).astype('u1')
if __name__=='__main__':
    out=bytearray()
    for part,n,m in [(1,72,80),(2,48,48)]:
        v,u=np.mgrid[0:n+1,0:m+1]
        out.extend(np.rint(form(part,u/m,v/n)*16000).astype('<i2').tobytes())
    for part in range(3):
        out.extend(bake(part).tobytes())
    Path('sculpt.gz').write_bytes(gzip.compress(out,mtime=0))
