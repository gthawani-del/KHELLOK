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
 const norm=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-18)
 const lit=Math.max(0,(.55*nx-.46*ny+.69*nz)*norm)
 const light=.53+.65*lit+.28*lit**10
 const color=0xff000000|Math.min(255,col[0]*light)|Math.min(255,col[1]*light*.97)<<8|Math.min(255,col[2]*light*.91)<<16
 for(let j=t;j<=h;j++)for(let i=l;i<=r;i++){
  let e=((i-x)*by-(j-y)*bx)/D,f=(ax*(j-y)-ay*(i-x))/D
  if(e<0||f<0||e+f>1)continue
  const k=j*W+i,z=v[a+2]+e*(v[b+2]-v[a+2])+f*(v[c+2]-v[a+2])
  if(z<depth[k]){depth[k]=z;rgba[k]=color}
 }
}
const basePixels=new Uint32Array(W*H),baseDepth=new Float32Array(W*H)
let cachedConfig,extras,hoodParts,groundParts,paths,rails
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
function serpents(parts,path){
 for(const {part,fs,idx,ts} of parts){
  skin(part,idx)
  const o=part[3]
  for(const i of idx){
   const x=o[i+3],y=o[i+4],z=o[i+5]
   if(path.original)vertex(o,i,x,y,z)
   else{
    const xyz=path.fit(x,y,z,ts[i/6])
    vertex(o,i,xyz[0],xyz[1],xyz[2])
   }
  }
  mesh(o,fs,path.palette)
 }
}
function prepare(){
 extras=regalia()
 const c=state.config
 paths=c.snakes.map(([a,b],k)=>{
  const color=([[1.28,.92,.69],[.70,1.34,1.23],[1.18,1.10,1],[1.54,1.33,.83]])[k%4]
  return {...snakeMap([a,b]),original:a===84,palette:model.parts[15][2].map((v,i)=>i>8?v:v.map((x,j)=>x*color[j]))}
 })
 rails=c.ladders.map(ladderMap)
 rgba.fill(0);depth.fill(Infinity)
 for(const map of rails)for(const [v,f,p,o] of model.parts.slice(18)){
  for(let i=0;i<v.length;i+=6){
   const [x,y,z]=map(v[i],v[i+1],v[i+2]);vertex(o,i,x,y,z)
  }
  mesh(o,f,p)
 }
 sample(118,split,model.bones.length-1)
 groundParts=[];hoodParts=[]
 for(const part of model.parts.slice(15,18)){
  const [v,f,p,o]=part;skin(part)
  const ts=[]
  for(let i=0;i<v.length;i+=6)ts.push(v[i+3]>=hood*12?1:nearest(o[i+3],o[i+4]))
  const low=[],high=[]
  for(let i=0;i<f.length;i+=4){
   const set=Math.max(v[f[i]+3],v[f[i+1]+3],v[f[i+2]+3])>=12*(hood-2)?high:low
   set.push(f[i],f[i+1],f[i+2],f[i+3])
  }
  for(const fs of [low,high]){
   if(!fs.length)continue
   const idx=Array.from(new Set(fs.filter((_,i)=>i%4!==3)))
   ;(fs===low?groundParts:hoodParts).push({part,idx,fs,ts})
  }
 }
 for(const path of paths)serpents(groundParts,path)
 basePixels.set(rgba);baseDepth.set(depth);cachedConfig=c
}
function warrior(seat,frame,offset,angle,scale,transform){
 sample(frame,0,split)
 const C=Math.cos(angle),S=Math.sin(angle),palette=wardrobe(seat)
 for(const part of model.parts.slice(0,15).concat(extras[kit(seat)])){
  skin(part)
  const [v,f,p,o]=part
  for(let i=0;i<v.length;i+=6){
   let x=o[i+3],y=o[i+4],z=o[i+5]
   if(transform)[x,y,z]=transform(x,y,z,true)
   vertex(o,i,scale*(C*x-S*y)+offset[0],scale*(S*x+C*y)+offset[1],scale*z+offset[2])
  }
  mesh(o,f,p.length===19?palette:p)
 }
}
function render(now,frame,snake,offset,angle,reach,transform){
 const c=state.config
 if(c!==cachedConfig)prepare()
 rgba.set(basePixels);depth.set(baseDepth)
 for(let k=0;k<paths.length;k++){
  const path=paths[k],attacking=(action==='strike'||action==='slide')&&route===c.snakes[k]
  sample(attacking?snake:141+32*Math.sin(now*.0017+k*2.1),split,model.bones.length-1)
  if(attacking){
   const [x,y,z]=location3(pos),[a,b]=path.line(1)
   for(let j=hood;j<model.bones.length-1;j++){
    const w=Math.min(1,(j-hood+1)/(neck-hood+1))*reach
    M[j*12+3]+=(path.original?x+1.6:(x-a)/path.size+.37)*w
    M[j*12+7]+=(path.original?y-3.32:(y-b)/path.size+.74)*w
    M[j*12+11]+=(z+1-path.size)*w
   }
  }
  serpents(hoodParts,path)
 }
 for(let i=0;i<state.players.length;i++){
  const active=i===state.active,n=active?pos:state.players[i].square
  const group=state.players.map((p,j)=>(j===state.active?pos:p.square)===n?j:-1).filter(j=>j>=0)
  const count=group.length,m=group.indexOf(i),packed=count>1&&(!active||action==='idle')
  if(active&&!packed)warrior(i,frame,offset,angle,1,transform)
  else{
   const [x,y,z]=location3(n),s=packed?(count>2?.59:.74):.89
   const dx=packed?(count===2?(m-.5)*.49:(m%2-.5)*.5):0
   const dy=packed&&count>2?(m<2?.24:-.24):0
   warrior(i,169,[x+dx+1.60*s,y+dy-3.32*s,z+.007*Math.sin(now*.003+i)],0,s)
  }
 }
 ctx.putImageData(img,0,0)
 g.shadowColor='#2a1109aa';g.shadowOffsetX=-5;g.shadowOffsetY=6;g.shadowBlur=5;g.drawImage(layer,0,0);g.shadowColor='transparent';rendered++
}
