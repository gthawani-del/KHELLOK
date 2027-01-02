// Two-bone skinning and software rasterization. All positions are in Blender world space.
const W=1080,H=960,layer=document.createElement('canvas')
layer.width=W;layer.height=H
const ctx=layer.getContext('2d',{willReadFrequently:true}),img=ctx.createImageData(W,H),rgba=new Uint32Array(img.data.buffer),depth=new Float32Array(W*H)
let model,M,split,hood,neck,rendered=0
function init(d){
 model=d;split=d.bones.indexOf('CSpine 0');hood=d.bones.indexOf('CHood 29');neck=d.bones.indexOf('CHead')
 M=new Float32Array(d.bones.length*12);M.set([1,0,0,0,0,1,0,0,0,0,1,0],M.length-12)
 for(const part of d.parts){
  // The exported rig includes orphan vertices. Keep every indexed vertex
  // and the exact triangle ordering, excluding only unreachable data.
  const [raw,f]=part,indices=new Int32Array(raw.length/6).fill(-1)
  let used=0
  for(let i=0;i<f.length;i+=4)for(let j=0;j<3;j++){
   const id=f[i+j]
   if(indices[id]<0)indices[id]=6*used++
   f[i+j]=indices[id]
  }
  const v=new Float64Array(used*6)
  for(let id=0;id<indices.length;id++){
   const i=indices[id],k=id*6
   if(i<0)continue
   for(let j=0;j<3;j++)v[i+j]=raw[k+j]/4000
   v[i+3]=raw[k+3]*12;v[i+4]=raw[k+4]*12;v[i+5]=raw[k+5]/255
  }
  part[0]=v;part.push(new Float32Array(v.length))
  part[1]=Uint32Array.from(f)
 }
}
function sample(frame,start,end){
 const u=Math.min(107.99,Math.max(0,(frame-1)/3)),i=u|0,t=u-i,a=model.poses[i],b=model.poses[i+1]
 for(let j=start*12;j<end*12;j++)M[j]=(a[j]+t*(b[j]-a[j]))*.0001
}
function shadeFace(v,a,b,c,col){
 const u=v[b+3]-v[a+3],w=v[b+4]-v[a+4],q=v[b+5]-v[a+5],s=v[c+3]-v[a+3],m=v[c+4]-v[a+4],n=v[c+5]-v[a+5]
 const nx=w*n-q*m,ny=q*s-u*n,nz=u*m-w*s
 const norm=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-18)
 // Shared upper-right sun, cool sky fill and reflected sandstone.
 const lit=Math.max(0,(.65*nx+.28*ny+.706*nz)*norm)
 const rim=Math.max(0,(-.83*nx-.29*ny+.46*nz)*norm)
 const bounce=Math.max(0,-nz*norm)
 const floor=Math.max(0,1-(v[a+5]+v[b+5]+v[c+5])*1.65)
 const ao=1-.29*floor*floor
 const l2=lit*lit,l4=l2*l2,key=.88*lit+.23*l4*l4*l2
 // Brass edges catch the high sun. Silks take a softer reflected glow.
 const metal=col[0]>180&&col[1]>95&&col[2]<col[1]*.59
 const glint=(metal?78:13)*l4*l4+rim*rim*rim*(metal?64:25)
 const fill=.47+.22*rim*rim
 const red=glint+col[0]*ao*(fill+key+.21*bounce)
 const green=glint*.79+col[1]*ao*(fill+.93*key+.12*bounce)
 const blue=glint*.41+col[2]*ao*(1.08*fill+.79*key+.065*bounce)
 return 0xff000000|Math.min(255,red)|Math.min(255,green)<<8|Math.min(255,blue)<<16
}
// Rest-space detail stays locked to skinning rather than moving over the surface.
function courtMaterial(base,kind,v,a,b,c,e,f){
 const g=1-e-f
 const x=g*v[a]+e*v[b]+f*v[c],y=g*v[a+1]+e*v[b+1]+f*v[c+1],z=g*v[a+2]+e*v[b+2]+f*v[c+2]
 const grain=Math.sin(358*z+142*x)*Math.sin(249*y-172*z)
 let light=1,brass=0
 if(kind===1){
  // Rosewood grain with alternating amber fibres.
  light=1.05+.17*Math.sin(z*410+4*Math.sin(x*10+y*6))+.1*grain
 }else if(kind===2){
  // Overlapping dark steel scales with gilt studs.
  const t=z*31,s=(x+y)*26+.5*(Math.floor(t)&1)
  const u=s-Math.floor(s)-.5,w=t-Math.floor(t)
  const seam=w-.64*u*u
  light=.77+.28*w+.095*grain
  if(Math.abs(seam)<.07)light=.49
  if(seam>.08&&seam<.17)brass=52
  if(u*u+(w-.58)**2<.016)brass=129
 }else{
  // Silk threads and small repeated diamonds.
  const s=18*(x+y),t=z*19
  const d=Math.abs(s-Math.round(s))+Math.abs(t-Math.round(t))
  light=.9+.075*grain+.09*Math.sin(91*x+54*y)
  if(d<.105)brass=110
  else if(Math.abs(d-.43)<.042)brass=40
 }
 return 0xff000000|Math.min(255,(base&255)*light+brass)|Math.min(255,((base>>8)&255)*light+brass*.76)<<8|Math.min(255,((base>>16)&255)*light+brass*.32)<<16
}

function tri(v,a,b,c,col){
 const x=v[a],y=v[a+1],ax=v[b]-x,ay=v[b+1]-y,bx=v[c]-x,by=v[c+1]-y,D=ax*by-ay*bx
 if(Math.abs(D)<.08)return
 const l=Math.max(0,Math.ceil(Math.min(x,v[b],v[c]))),r=Math.min(W-1,Math.floor(Math.max(x,v[b],v[c])))
 if(l>r)return
 const t=Math.max(0,Math.ceil(Math.min(y,v[b+1],v[c+1]))),h=Math.min(H-1,Math.floor(Math.max(y,v[b+1],v[c+1])))
 if(t>h)return
 const z0=v[a+2],dz1=v[b+2]-z0,dz2=v[c+2]-z0
 let color=0
 const surface=model.camera.eye&&v.rest
 const kind=!surface?0:v.wood?1:col[2]>col[0]+15?2:col[0]>140&&col[1]<68?3:0
 // Narrow the scan span on long, thin cloth and armour triangles.
 const clip=r-l>10&&h-t>3,ab=ay?ax/ay:0,ac=by?bx/by:0,bc=by!==ay?(bx-ax)/(by-ay):0
 for(let j=t;j<=h;j++){
  const dy=j-y
  let start=l,end=r
  if(clip){
   let lo=r,hi=l
   if(ay&&dy*(dy-ay)<=0){const u=x+dy*ab;lo=Math.min(lo,u);hi=Math.max(hi,u)}
   if(by&&dy*(dy-by)<=0){const u=x+dy*ac;lo=Math.min(lo,u);hi=Math.max(hi,u)}
   if(by!==ay&&(dy-ay)*(dy-by)<=0){const u=v[b]+(dy-ay)*bc;lo=Math.min(lo,u);hi=Math.max(hi,u)}
   start=Math.max(l,Math.floor(lo));end=Math.min(r,Math.ceil(hi))
  }
  for(let i=start;i<=end;i++){
   const e=((i-x)*by-dy*bx)/D
   if(e<0||e>1)continue
   const f=(ax*dy-ay*(i-x))/D
   if(f<0||e+f>1)continue
   const k=j*W+i,z=z0+e*dz1+f*dz2
   if(z>=depth[k])continue
   if(!color)color=shadeFace(v,a,b,c,col)
   depth[k]=z;rgba[k]=kind?courtMaterial(color,kind,surface,a,b,c,e,f):color
  }
 }
}
const baseDepth=new Float32Array(W*H)
let railConfig,cachedConfig,extras,paths,rails
function skin([v,f,p,o],indices){
 o.rest=v
 for(let k=0;k<(indices?indices.length:v.length/6);k++){
  const i=indices?indices[k]:6*k,x=v[i],y=v[i+1],z=v[i+2],b=v[i+3],c=v[i+4],t=v[i+5]
  for(let j=0;j<12;j+=4){
   const l=b+j,r=c+j,A=M[l]*x+M[l+1]*y+M[l+2]*z+M[l+3]
   o[i+3+(j>>2)]=t?A+t*(M[r]*x+M[r+1]*y+M[r+2]*z+M[r+3]-A):A
  }
 }
}
function vertex(o,i,x,y,z){
 const p=model.camera
 if(p.eye){
  const X=x-p.center[0],Y=y-p.center[1],Z=z-p.center[2]
  const r=p.right,u=p.up,e=p.eye
  o[i]=540+p.scale*(X*r[0]+Y*r[1]+Z*r[2])
  o[i+1]=480-(p.vertical||p.scale)*(X*u[0]+Y*u[1]+Z*u[2])
  o[i+2]=20-X*e[0]-Y*e[1]-Z*e[2]
  o[i+3]=x;o[i+4]=y;o[i+5]=z
  return
 }
 const d=p[13]*y+p[14]*z+p[15]
 o[i]=540+540*p[0]*x/d
 o[i+1]=540-540*(p[5]*y+p[6]*z+p[7])/d
 if(zoom){o[i]=o[i]*zoom-focusX*(zoom-1);o[i+1]=o[i+1]*zoom-focusY*(zoom-1)}
 o[i+2]=d;o[i+3]=x;o[i+4]=y;o[i+5]=z
}
function mesh(o,f,p){
 // Cull whole parts outside the close-up before scanning triangles.
 if(zoom&&o.length){
  let flags=15
  for(let i=0;i<o.length&&flags;i+=6){
   const x=o[i],y=o[i+1]
   flags&=(x<0?1:x>W-1?2:0)|(y<0?4:y>H-1?8:0)
  }
  if(flags)return
 }
 for(let i=0;i<f.length;i+=4)tri(o,f[i],f[i+1],f[i+2],p[f[i+3]])
}
function prepare(){
 extras??=regalia()
 const c=state.config
 if(c!==railConfig){rails=c.ladders.map(ladderMap);railConfig=c}
 rgba.fill(0);depth.fill(Infinity)
 for(const map of rails)for(const [v,f,p,o] of model.parts.slice(18)){
  for(let i=0;i<v.length;i+=6){
   const [x,y,z]=map(v[i],v[i+1],v[i+2]);vertex(o,i,x,y,z)
  }
  mesh(o,f,p)
 }
 cachedConfig=c
}
function warrior(seat,frame,offset,angle,scale,transform){
 sample(frame,0,split)
 refinePose(frame)
 shapeHead(M,frame<124?.08:.29)
 contactPose(frame,seat,offset[3])
 const C=Math.cos(angle),S=Math.sin(angle),palette=characterPalette(seat)
 const height=scale*characterScale(seat)
 for(const part of model.parts.slice(0,15).concat(extras[kit(seat)],costume(seat))){
  skin(part)
  const [v,f,p,o]=part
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
const bg=back.getContext('2d',{willReadFrequently:true})
let damage=null
let livePath,sceneKey='',left,topEdge,right,bottom
function bounds(o,i){
 left=Math.min(left,o[i]);right=Math.max(right,o[i])
 topEdge=Math.min(topEdge,o[i+1]);bottom=Math.max(bottom,o[i+1])
}
function composite(dest,x,y,w,h){
 if(w<=0||h<=0)return
 ctx.putImageData(img,0,0,x,y,w,h)
 // Cached occlusion hugs the silhouette of the actual ladders and coils.
 const fixed=dest===bg
 dest.shadowColor=fixed?'#200f08cb':'#23121b65'
 dest.shadowOffsetX=fixed?(zoom?-7:-3):-3
 dest.shadowOffsetY=fixed?(zoom?4:2):2
 dest.shadowBlur=model.camera.eye?0:fixed?(zoom?12:5):4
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
  if(zoom)g.setTransform(zoom,0,0,zoom,-focusX*(zoom-1),-focusY*(zoom-1))
  lightCourt()
  for(let i=0;i<state.players.length;i++){
   if(i!==state.active)pawnShadow(location3(state.players[i].square))
  }
  paintHazards()
  for(const p of paths){
   if(p===livePath&&moving)continue
   castShadow(p,true)
   if(p!==livePath)castShadow(p)
   cobra(p,p===livePath?'body':'full')
  }
  g.restore();bg.drawImage(front,0,0)
  drawPlayers(true)
  baseDepth.set(depth);damage=null
  composite(bg,0,0,W,H)
 }
 g.clearRect(0,0,W,H)
 left=W;right=0;topEdge=H;bottom=0
 // Restore just the last moving rectangle. Full rebuilds reset both buffers.
 if(!damage){depth.set(baseDepth);rgba.fill(0)}
 else{
  const [x,y,w,h]=damage
  for(let row=y;row<y+h;row++){
   const first=row*W+x
   depth.set(baseDepth.subarray(first,first+w),first)
   rgba.fill(0,first,first+w)
  }
 }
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
function render(now,frame,snake,offset,angle,reach,transform,actor){
 if(livePath){
  if(action==='roam')cobra(livePath)
  else cobra(livePath,'head')
 }
 if(actor)mergeActor(actor)
 else drawPlayers(false,frame,offset,angle,transform)
 const x=Math.max(0,Math.floor(left)),y=Math.max(0,Math.floor(topEdge))
 const w=Math.min(W,Math.ceil(right)+1)-x,h=Math.min(H,Math.ceil(bottom)+1)-y
 damage=w>0&&h>0?[x,y,w,h]:null
 composite(g,x,y,w,h)
 rendered++
}
// The worker rasterises the same skinned mesh into a private z-buffer.
// Only the occupied rectangle crosses the thread boundary, using transfers.
let workerLook,actorThread,actorKey,reply,parallelReady=false
function stopActor(){
 actorThread?.terminate()
 workerLook=null;actorThread=null;actorKey=null;parallelReady=false
 if(reply){reply(null);reply=null}
}
function actorKernel(){
 let rig,parts,palette,height,old
 const pool=[]
 self.onmessage=({data})=>{
  if(data.recycle){
   if(pool.length<3)pool.push(data.recycle)
   return
  }
  if(data.parts){
   // Allocate projection scratch locally. Reuse the skinned rig across turns.
   const allocate=([v,f,p])=>[v,f,p,new Float32Array(v.length)]
   if(data.rig)rig=data.rig.map(allocate)
   parts=rig.concat(data.parts.map(allocate))
   palette=data.palette;height=data.height
   model={camera:data.camera}
   self.postMessage('ready')
   return
  }
  if(old){
   const [x,y,w,h]=old
   for(let j=y;j<y+h;j++)depth.fill(Infinity,j*W+x,j*W+x+w)
  }
  left=W;right=0;topEdge=H;bottom=0
  model.camera=data.camera;zoom=data.zoom;M=data.pose;focusX=data.fx;focusY=data.fy
  const C=Math.cos(data.angle),S=Math.sin(data.angle),offset=data.offset
  for(const part of parts){
   skin(part)
   const [v,f,p,o]=part
   for(let i=0;i<v.length;i+=6){
    const x=o[i+3],y=o[i+4],z=o[i+5]
    vertex(o,i,C*x-S*y+offset[0],S*x+C*y+offset[1],height*z+offset[2])
    bounds(o,i)
   }
   mesh(o,f,p.length===19?palette:p)
  }
  const x=Math.max(0,Math.floor(left)),y=Math.max(0,Math.floor(topEdge))
  const w=Math.max(0,Math.min(W,Math.ceil(right)+1)-x),h=Math.max(0,Math.min(H,Math.ceil(bottom)+1)-y)
  old=[x,y,w,h]
  // Reuse transferred storage after the foreground consumes a pose.
  const capacity=Math.ceil(w*h/16384)*16384
  const pair=pool.pop()
  const [z,pixel]=pair&&pair[0].length>=capacity?pair:
    [new Float32Array(capacity),new Uint32Array(capacity)]
  for(let j=0;j<h;j++){
   const start=(y+j)*W+x
   z.set(depth.subarray(start,start+w),j*w)
   pixel.set(rgba.subarray(start,start+w),j*w)
  }
  self.postMessage({x,y,w,h,z,pixel},[z.buffer,pixel.buffer])
 }
}
function prepareActor(){
 const seat=state.active
 if(!zoom||!window.Worker||actorKey===state)return
 try{
  if(!actorThread){
   const source=[
    'let zoom=true;const W=1080,H=960,depth=new Float32Array(W*H).fill(Infinity),rgba=new Uint32Array(W*H);let M,focusX,focusY,model,left,right,topEdge,bottom;',
    skin,vertex,mesh,courtMaterial,tri,shadeFace,bounds,'('+actorKernel.toString()+')()'
   ].join('\n')
   const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
   try{actorThread=new Worker(url)}finally{URL.revokeObjectURL(url)}
   actorThread.onerror=stopActor
   actorThread.onmessage=({data})=>{
    if(data==='ready'){parallelReady=true;return}
    if(reply){reply(data);reply=null}
   }
  }
  actorKey=state
  const look=lookFor(seat)
  if(workerLook===look)return
  const geometry=part=>part.slice(0,3)
  const rig=workerLook?null:model.parts.slice(0,15).map(geometry)
  workerLook=look
  parallelReady=false
  const parts=extras[kit(seat)].concat(costume(seat)).map(geometry)
  actorThread.postMessage({rig,parts,camera:model.camera,palette:characterPalette(seat),height:characterScale(seat)})
 }catch{stopActor()}
}
function actorJob(frame,offset,angle){
 sample(frame,0,split)
 refinePose(frame)
 shapeHead(M,frame<124?.08:.29)
 contactPose(frame,state.active,offset[3])
 return new Promise(done=>{
  reply=done
  try{actorThread.postMessage({pose:M,camera:model.camera,zoom,fx:focusX,fy:focusY,offset,angle})}
  catch{stopActor()}
 })
}
function recycleActor(data){
 if(!data||!actorThread||!parallelReady)return
 const {z,pixel}=data
 try{actorThread.postMessage({recycle:[z,pixel]},[z.buffer,pixel.buffer])}
 catch{stopActor()}
}
function mergeActor({x,y,w,h,z,pixel}){
 left=Math.min(left,x);topEdge=Math.min(topEdge,y)
 right=Math.max(right,x+w-1);bottom=Math.max(bottom,y+h-1)
 for(let j=0;j<h;j++){
  let k=(j+y)*W+x,i=j*w
  for(let n=0;n<w;n++,i++,k++)if(z[i]<depth[k])rgba[k]=pixel[i]
 }
}


