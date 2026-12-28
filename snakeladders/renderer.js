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
function tri(v,a,b,c,col,tex=null){
 const x=v[a],y=v[a+1],ax=v[b]-x,ay=v[b+1]-y,bx=v[c]-x,by=v[c+1]-y,D=ax*by-ay*bx
 if(Math.abs(D)<.08)return
 const l=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),r=Math.min(W-1,Math.floor(Math.max(x,v[b],v[c]))),t=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[c+1]))),h=Math.min(H-1,Math.floor(Math.max(y,v[b+1],v[c+1])))
 if(l>r||t>h)return
 const u=v[b+3]-v[a+3],w=v[b+4]-v[a+4],q=v[b+5]-v[a+5],s=v[c+3]-v[a+3],m=v[c+4]-v[a+4],n=v[c+5]-v[a+5]
 const nx=w*n-q*m,ny=q*s-u*n,nz=u*m-w*s
 const norm=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-18)
 const lit=Math.max(0,(.55*nx-.46*ny+.69*nz)*norm)
 const l2=lit*lit,l4=l2*l2,light=.53+.65*lit+.28*l4*l4*l2
 const color=0xff000000|Math.min(255,col[0]*light)|Math.min(255,col[1]*light*.97)<<8|Math.min(255,col[2]*light*.91)<<16
 for(let j=t;j<=h;j++)for(let i=l;i<=r;i++){
  let e=((i-x)*by-(j-y)*bx)/D,f=(ax*(j-y)-ay*(i-x))/D
  if(e<0||f<0||e+f>1)continue
  const k=j*W+i,z=v[a+2]+e*(v[b+2]-v[a+2])+f*(v[c+2]-v[a+2])
  if(z<depth[k]){
    depth[k]=z
    if(!tex){rgba[k]=color;continue}
    const uv=tex.coords
    const U=uv[a]+e*(uv[b]-uv[a])+f*(uv[c]-uv[a]),V=uv[a+1]+e*(uv[b+1]-uv[a+1])+f*(uv[c+1]-uv[a+1])
    const amp=tex.bump[((V*32)&63)*32+((U*32)&31)]
    const brightness=light*(1+.76*(amp-1))
    let pigment=col
    if(tex.hood){
     const d=Math.hypot((Math.abs(U-12)-4.65)/2.6,(V-7.6)/1.94)
     if(d<.66)pigment=tex.black
     else if(d<1.09||Math.abs(U-12)<2.7&&Math.abs(V-7.65)<.46)pigment=tex.gold
    }
    const gloss=Math.max(0,amp-1.19)*57
    rgba[k]=0xff000000|Math.min(255,pigment[0]*brightness+gloss)|Math.min(255,pigment[1]*brightness+gloss)<<8|Math.min(255,pigment[2]*brightness+gloss)<<16
   }
 }
}
const basePixels=new Uint32Array(W*H),baseDepth=new Float32Array(W*H)
let cachedConfig,extras,paths,rails
function skin([v,f,p,o],indices){
 for(let k=0;k<(indices?indices.length:v.length/6);k++){
  const i=indices?indices[k]:6*k,x=v[i],y=v[i+1],z=v[i+2],b=v[i+3],c=v[i+4],t=v[i+5]
  for(let j=0;j<12;j+=4){
   const l=b+j,r=c+j,A=M[l]*x+M[l+1]*y+M[l+2]*z+M[l+3]
   o[i+3+(j>>2)]=t?A+t*(M[r]*x+M[r+1]*y+M[r+2]*z+M[r+3]-A):A
  }
 }
}
function vertex(o,i,x,y,z){
 const p=model.camera,d=p[13]*y+p[14]*z+p[15]
 o[i]=540+540*p[0]*x/d
 o[i+1]=540-540*(p[5]*y+p[6]*z+p[7])/d
 if(zoom){o[i]=o[i]*3-focusX*2;o[i+1]=o[i+1]*3-focusY*2}
 o[i+2]=d;o[i+3]=x;o[i+4]=y;o[i+5]=z
}
function mesh(o,f,p){
 for(let i=0;i<f.length;i+=4)tri(o,f[i],f[i+1],f[i+2],p[f[i+3]])
}
function prepare(){
 extras=regalia()
 const c=state.config
 rails=c.ladders.map(ladderMap)
 rgba.fill(0);depth.fill(Infinity)
 for(const map of rails)for(const [v,f,p,o] of model.parts.slice(18)){
  for(let i=0;i<v.length;i+=6){
   const [x,y,z]=map(v[i],v[i+1],v[i+2]);vertex(o,i,x,y,z)
  }
  mesh(o,f,p)
 }
 basePixels.set(rgba);baseDepth.set(depth);cachedConfig=c
}
function warrior(seat,frame,offset,angle,scale,transform){
 sample(frame,0,split)
 const C=Math.cos(angle),S=Math.sin(angle),palette=characterPalette(seat)
 for(const part of model.parts.slice(0,15).concat(extras[kit(seat)],costume(seat))){
  skin(part)
  const [v,f,p,o]=part
  const height=scale*characterScale(seat)
  for(let i=0;i<v.length;i+=6){
   let x=o[i+3],y=o[i+4],z=o[i+5]
   if(transform)[x,y,z]=transform(x,y,z,true)
   vertex(o,i,scale*(C*x-S*y)+offset[0],scale*(S*x+C*y)+offset[1],height*z+offset[2])
   bounds(o,i)
  }
  mesh(o,f,p.length===19?palette:p)
 }
}
// Immutable depth and colour for planted bodies, ladders and waiting players.
const back=document.createElement('canvas')
back.width=W;back.height=H
const front=document.querySelector('canvas')
front.before(back)
const bg=back.getContext('2d')
let livePath,sceneKey='',left,topEdge,right,bottom
function bounds(o,i){
 left=Math.min(left,o[i]);right=Math.max(right,o[i])
 topEdge=Math.min(topEdge,o[i+1]);bottom=Math.max(bottom,o[i+1])
}
function composite(dest,x,y,w,h){
 if(w<=0||h<=0)return
 ctx.putImageData(img,0,0,x,y,w,h)
 dest.shadowColor='#2a1109aa';dest.shadowOffsetX=-5;dest.shadowOffsetY=6;dest.shadowBlur=5
 dest.drawImage(layer,x,y,w,h,x,y,w,h);dest.shadowColor='transparent'
}
function beginLayer(){
 const c=state.config
 const moving=action==='roam'
 const encounter=action==='strike'||action==='swallow'
 const nearest=paths.reduce((a,b)=>!a||Math.abs(b.head-pos)<Math.abs(a.head-pos)?b:a,null)
 livePath=moving?paths[relocation.index]:encounter?paths[c.snakes.indexOf(route)]:nearest
 const key=[zoom,focusX,focusY,state.active,state.revision,livePath?.k,moving,
   ...state.players.map(p=>p.square),action==='idle'&&state.players.some((p,i)=>i!==state.active&&pos===p.square)].join('/')
 if(c!==cachedConfig||key!==sceneKey){
  prepare()
  sceneKey=key
  bg.clearRect(0,0,W,H)
  // Paint the original full-resolution shadows once underneath the cached meshes.
  g.clearRect(0,0,W,H);g.save()
  if(zoom)g.setTransform(3,0,0,3,-focusX*2,-focusY*2)
  for(const p of paths){
   if(p===livePath&&moving)continue
   castShadow(p,true)
   if(p!==livePath)castShadow(p)
   cobra(p,p===livePath?'body':'full')
  }
  g.restore();bg.drawImage(front,0,0)
  drawPlayers(true)
  baseDepth.set(depth)
  composite(bg,0,0,W,H)
 }
 g.clearRect(0,0,W,H)
 left=W;right=0;topEdge=H;bottom=0
 depth.set(baseDepth);rgba.fill(0)
}
function drawPlayers(waiting,frame,offset,angle,transform){
 for(let i=0;i<state.players.length;i++){
  const active=i===state.active,n=active?pos:state.players[i].square
  const group=state.players.map((p,j)=>(j===state.active?pos:p.square)===n?j:-1).filter(j=>j>=0)
  const count=group.length,m=group.indexOf(i),packed=count>1&&(!active||action==='idle')
  if(active===waiting)continue
  if(active&&!packed)warrior(i,frame,offset,angle,1,transform)
  else{
   const [x,y,z]=location3(n),s=packed?(count>2?.59:.74):.89
   const dx=packed?(count===2?(m-.5)*.49:(m%2-.5)*.5):0
   const dy=packed&&count>2?(m<2?.24:-.24):0
   warrior(i,169,[x+dx+1.60*s,y+dy-3.32*s,z+.007*Math.sin(i)],0,s)
  }
 }
}
function render(now,frame,snake,offset,angle,reach,transform){
 if(livePath){
  if(action==='roam')cobra(livePath)
  else cobra(livePath,'head')
 }
 drawPlayers(false,frame,offset,angle,transform)
 const x=Math.max(0,Math.floor(left)),y=Math.max(0,Math.floor(topEdge))
 composite(g,x,y,Math.min(W,Math.ceil(right)+1)-x,Math.min(H,Math.ceil(bottom)+1)-y)
 rendered++
}
