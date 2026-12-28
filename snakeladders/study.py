"""Export the high resolution rest surfaces and texture channels for Blender."""
from bake import form,np,gzip,Path
from PIL import Image
raw=gzip.decompress(Path('sculpt.gz').read_bytes())
atlas=np.frombuffer(raw[-3*256*256*8:],dtype='u1').reshape(3,256,256,8)
for i,name in [(1,'Hood'),(2,'Crown')]:
    v,u=np.mgrid[0:257,0:257]/256.
    p=form(i,u,v)
    if i==1:
        x,d,t=np.moveaxis(p,-1,0)
        p=np.stack([x,-d+.09+.12*np.sin(t*np.pi),1.16*t],-1)
    else:
        p[:,:,1]-=.09
        p[:,:,2]+=1.16
    normal=np.cross(np.gradient(p,axis=0),np.gradient(p,axis=1))
    if i==2:normal*=-1
    normal/=np.maximum(np.linalg.norm(normal,axis=2,keepdims=True),1e-10)
    h=np.pad(atlas[i,:,:,7]/255.,((0,1),(0,1)),mode='wrap')
    p+=normal*(h[:,:,None]-.5)*(.013 if i==1 else .006)
    p.astype('f4').tofile(name+'.bin')
    for channel,values in [('Color',atlas[i,:,:,:3]),('Rough',atlas[i,:,:,5])]:
        Image.fromarray(values[::-1]).save(name+channel+'.png')
