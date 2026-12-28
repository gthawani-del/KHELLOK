// Two-bone skinning and software rasterization. All positions are in Blender world space.
const W=1080,H=960,layer=document.createElement('canvas')
layer.width=W;layer.height=H
const ctx=layer.getContext('2d'),img=ctx.createImageData(W,H),rgba=new Uint32Array(img.data.buffer),depth=new Float32Array(W*H)
let model,M,split,hood,neck,rendered=0
function init(d){
 model=d;split=d.bones.indexOf('CSpine 0');hood=d.bones.indexOf('CHood 29');neck=d.bones.indexOf('CHead')
 M=new Float32Array(d.bones.length*12);M.set([1,0,0,0,0,1,0,0,0,0,1,0],M.length-12)
 for(const part of d.parts){
  const [v,f,p]=part;part.push(new Float32Array(v.length))
  for(let i=0;i<v.length;i+=6){for(let j=0;j<3;j++)v[i+j]/=4000;v[i+3]*=12;v[i+4]*=12;v[i+5]/=255}
  for(let i=0;i<f.length;i+=4)for(let j=0;j<3;j++)f[i+j]*=6
 }
}
function sample(frame,start,end){
 const u=Math.min(107.99,Math.max(0,(frame-1)/3)),i=u|0,t=u-i,a=model.poses[i],b=model.poses[i+1]
 for(let j=start*12;j<end*12;j++)M[j]=(a[j]+t*(b[j]-a[j]))*.0001
}
function tri(v,a,b,c,col){
 const x=v[a],y=v[a+1],ax=v[b]-x,ay=v[b+1]-y,bx=v[c]-x,by=v[c+1]-y,D=ax*by-ay*bx
 if(Math.abs(D)<.08)return
 const l=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),r=Math.min(W-1,Math.floor(Math.max(x,v[b],v[c]))),t=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[c+1]))),h=Math.min(H-1,Math.floor(Math.max(y,v[b+1],v[c+1])))
 if(l>r||t>h)return
 const u=v[b+3]-v[a+3],w=v[b+4]-v[a+4],q=v[b+5]-v[a+5],s=v[c+3]-v[a+3],m=v[c+4]-v[a+4],n=v[c+5]-v[a+5]
 const nx=w*n-q*m,ny=q*s-u*n,nz=u*m-w*s
 const light=.49+.65*Math.max(0,(.55*nx-.46*ny+.69*nz)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-18))
 const color=0xff000000|Math.min(255,col[0]*light)|Math.min(255,col[1]*light*.97)<<8|Math.min(255,col[2]*light*.91)<<16
 for(let j=t;j<=h;j++)for(let i=l;i<=r;i++){
  let e=((i-x)*by-(j-y)*bx)/D,f=(ax*(j-y)-ay*(i-x))/D
  if(e<0||f<0||e+f>1)continue
  const k=j*W+i,z=v[a+2]+e*(v[b+2]-v[a+2])+f*(v[c+2]-v[a+2])
  if(z<depth[k]){depth[k]=z;rgba[k]=color}
 }
}
function render(warrior,snake,dx,dy,dz,reach,offset,height,angle){
 sample(warrior,0,split);sample(snake,split,model.bones.length-1)
 // Retarget the neck chain gradually toward the actual landing square.
 for(let i=hood;i<model.bones.length-1;i++){
  let w=Math.min(1,(i-hood+1)/(neck-hood+1))*reach
  M[i*12+3]+=offset*w;M[i*12+11]+=height*w
 }
 const P=model.camera,C=Math.cos(angle),S=Math.sin(angle)
 rgba.fill(0);depth.fill(Infinity)
 for(const [v,f,p,o] of model.parts){
  const human=v[3]<12*split
  for(let i=0;i<v.length;i+=6){
   const x=v[i],y=v[i+1],z=v[i+2],b=v[i+3],c=v[i+4],t=v[i+5]
   for(let j=0;j<12;j+=4){
    let k=b+j,l=c+j,A=M[k]*x+M[k+1]*y+M[k+2]*z+M[k+3]
    o[i+3+(j>>2)]=t?A+t*(M[l]*x+M[l+1]*y+M[l+2]*z+M[l+3]-A):A
   }
   let X=o[i+3],Y=o[i+4],Z=o[i+5]
   if(human){let a=X;X=C*a-S*Y+dx;Y=S*a+C*Y+dy;Z+=dz;o[i+3]=X;o[i+4]=Y;o[i+5]=Z}
   let d=P[12]*X+P[13]*Y+P[14]*Z+P[15]
   o[i]=540+540*(P[0]*X+P[1]*Y+P[2]*Z+P[3])/d
   o[i+1]=540-540*(P[4]*X+P[5]*Y+P[6]*Z+P[7])/d;o[i+2]=d
  }
  for(let i=0;i<f.length;i+=4)tri(o,f[i],f[i+1],f[i+2],p[f[i+3]])
 }
 ctx.putImageData(img,0,0);g.shadowColor='#260c05aa';g.shadowOffsetX=-5;g.shadowOffsetY=7;g.shadowBlur=4;g.drawImage(layer,0,0);g.shadowColor='transparent';rendered++
}
