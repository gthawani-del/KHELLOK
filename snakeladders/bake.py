"""CPU relief sculpt and UV-space bake. Run with NumPy and SciPy."""
import gzip
from pathlib import Path
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter

rng=np.random.default_rng(12004)
sin,cos,pi=np.sin,np.cos,np.pi
clip=lambda x:np.clip(x,0,1)
def form(part,u,v):
    a=2*pi*u
    c,s=cos(a),sin(a)
    if part==1:
        w=PchipInterpolator([0,.14,.31,.54,.68,.79,.9,1],[.153,.191,.314,.468,.491,.461,.368,.158])(v)
        x=w*c
        fold=sin(pi*v)*(.154*c**4+.008*cos(55*v+5*c*c)*c*c)
        d=s*(.128+.061*v)+.083*s*s-fold+.022*np.exp(-16*x*x)
        return np.stack([x,d,v],-1)
    knots=[[-.195,.119,.105],[-.09,.189,.154],[.052,.218,.165],[.16,.213,.154],[.255,.194,.144],[.344,.168,.119],[.445,.144,.102],[.505,.099,.068],[.529,.002,.002]]
    y,w,h=np.moveaxis(PchipInterpolator(np.linspace(0,1,len(knots)),knots)(v),-1,0)
    bump=lambda Y,S,D,H:np.exp(-((y-Y)/D)**2-((s-S)/H)**2)
    # Raised supraocular ridge, orbit, cheek muscle and nasal depression.
    x=c*(w+.016*bump(.236,.79,.078,.16)-.029*bump(.258,.51,.057,.22)+.012*bump(.088,.34,.095,.31))
    z=.004+h*np.where(s>=0,s**2*.33+.67*s,.04)+.013*bump(.241,.78,.074,.17)-.012*bump(.436,.61,.024,.15)+.006*bump(.47,.75,.033,.20)
    return np.stack([x,-y,z],-1)

def scales(u,v,cols,rows):
    """Overlapping staggered keratin plates, periodic in both directions."""
    a=2*pi*u
    X=u*cols+.15*sin(5*a+2*pi*v*3)
    Y=v*rows+.24*sin(3*a+2*pi*v)+.11*sin(7*a-8*pi*v)
    noise=rng.random((rows,cols,3))
    relief=np.full_like(X,-10.)
    pigment=np.zeros_like(X)
    seam=np.zeros_like(X)
    for j in [-1,0,1]:
        row=np.floor(Y)+j
        x=X-.5*(row%2)
        col=np.rint(x)
        seed=noise[row.astype(int)%rows,col.astype(int)%cols]
        dx=x-col+.17*(seed[:,:,0]-.5)
        dy=Y-row-.36+.17*(seed[:,:,1]-.5)
        # Correlate taper and skew within each scale, preserving UV seams.
        dx+=dy*.15*(seed[:,:,0]-.5)
        r=(dx*(1.72+.21*seed[:,:,1]+.23*dy))**2+(dy*(.90+.12*seed[:,:,0]))**2
        ridge=np.exp(-55*dx**2)
        height=1-r+.1*ridge+.32*dy
        take=height>relief
        seam=np.where(take,height-relief,np.minimum(seam,relief-height))
        pigment=np.where(take,seed[:,:,2],pigment)
        relief=np.maximum(height,relief)
    edge=clip(seam*4.7)
    relief=.65*clip(relief)+.35*edge
    return relief,edge,pigment

def bake(part,N=256):
    y,x=np.indices((N,N))
    u,v=(x+.5)/N,(y+.5)/N
    a=u*2*pi
    cols,rows=[(26,32),(44,28),(22,14)][part]
    relief,edge,tone=scales(u,v,cols,rows)
    # Broken copper flecks and fine grain sit inside each plate.
    grain=gaussian_filter(rng.normal(size=u.shape),.62,mode='wrap')
    value=(.76+.42*tone+.20*tone**5)*(.72+.28*edge)
    value*=1+.13*sin(10*pi*v+2*cos(a*3))+.085*cos(a*7+v*20*pi)+.058*grain
    rgb=value[...,None]*[95,60,32]
    rough=.436-.133*tone+.17*(1-edge)+.045*grain
    if part==0:
        band=cos(8*pi*v+1.25*sin(3*a+v*6*pi)+tone*.75)
        rgb*=(.82+.36*tone-.42*clip(3*(band-.58)))[...,None]
        rgb[(tone>.94)&(band<-.3)]*=[1.36,1.52,1.65]
        rgb[sin(a)<-.35]=[187,138,76]
    elif part==1:
        X,D,T=np.moveaxis(form(1,u,v),-1,0)
        ratio=abs(X)/(.112+.128*sin(v*pi*.76)**1.45)*(1+.04*(tone-.5))
        chest=(sin(a)>0)&(ratio<1)
        # Irregular amber ocelli broken across individual hood scales.
        ring=np.hypot((abs(X)-.335)/.089,(v-.665)/.112)+.19*(tone-.5)
        rim=clip((1.16-ring)*6)*clip((ring-.63)*7)
        rgb*=(.79+.13*tone+.7*rim-.30*clip((.72-ring)*5))[...,None]
        marks=(tone>.88)&(v>.34)&(abs(X)>.19)
        rgb[marks]*=[1.45,1.64,1.78]
        # A continuous warp keeps the scutes joined as their pitch changes.
        ribs=22*v+.55*sin(pi*v)+.17*sin(22*v)+.061*sin(63*v)
        ribs+=.31*ratio**2+.053*sin(19*X+4*v)+.32*X*sin(37*v)
        f=ribs%1
        plate=(.87+.14*f-.36*(1-f)**6)*(1-.24*ratio**2)
        collar=clip((v-.266+.013*cos(X*37))*100)*clip((.378-v)*86)
        plate*=1-.68*collar
        plate*=1+.063*sin(2.38*np.floor(ribs))+.034*grain+.035*cos(113*X+sin(v*22))+.035*sin(34*v)
        rgb[chest]=plate[chest,None]*[214,167,111]
        relief[chest]=(.19+.49*f**.56-.12*(1-f)**5+.035*cos(72*X+12*v))[chest]
        rough[chest]=(.61-.065*f+.027*grain)[chest]
    else:
        # Paired parietal, supraocular, prefrontal and internasal shields.
        # Work across the top of the skull, leaving the smaller temporal scales.
        across=abs(cos(a))+.014*sin(37*v+cos(a)*4)
        centres=[(.24,.25),(.63,.28),(.0,.477),(.55,.485),
                 (.27,.65),(.68,.66),(.22,.79),(.61,.82),(.0,.94)]
        dist=np.stack([((across-x)*1.8)**2+((v-y)*4.25)**2 for x,y in centres])
        near=np.partition(dist,1,axis=0)
        seam=clip(6*(near[1]-near[0]))
        seam=np.minimum(seam,np.where(np.isin(dist.argmin(0),[0,4,6]),clip(across*26),1))
        cap=clip((sin(a)-.58)*6)*clip((v-.14)*12)
        crown=(.79+.09*cos(29*v+3*across)+.052*grain)*(.6+.4*seam)
        rgb=rgb*(1-cap[...,None])+(cap*crown)[...,None]*[101,66,40]
        rough=rough*(1-cap)+cap*(.355+.105*(1-seam)+.022*grain)
        relief=relief*(1-cap)+cap*(.16+.39*seam+.15*clip(1-near[0]))
        # Taper the cheek stripe into the eye and break the lip seams.
        lip=(sin(a)>=0)&(sin(a)<.48)
        labial=v*8.1+.19*sin(a)+.13*sin(17*v)+.06*cos(33*v)
        line=clip(abs(labial%1-.5)*13-5.32)
        blotch=clip((sin(a)-.13)*3)*clip((cos(2*pi*labial+2.1)+.32)*2)
        amber=(.86+.14*tone-.52*line-.31*blotch+.044*grain)
        rgb[lip]=amber[lip,None]*[207,162,106]
        stripe=clip((.135-abs(sin(a)-.58-.063*sin(7*v)))*19)*clip((.56-v)*14)
        rgb*=(1-.57*stripe)[...,None]
        rgb[sin(a)<0]=[90,31,26]
        rough[lip]=.49
        rough[sin(a)<0]=.39
        relief[lip]=(.57-.3*line[lip])
    high=gaussian_filter(relief+.021*grain,.53,mode='wrap')
    # Central differences must wrap so the normal field also tiles.
    dy,dx=[.5*(np.roll(high,-1,i)-np.roll(high,1,i)) for i in (0,1)]
    normal=np.stack([-dx,-dy,np.full_like(dx,.79)],-1)
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    ao=1-clip(gaussian_filter(high,2.2,mode='wrap')-high)*1.08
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
