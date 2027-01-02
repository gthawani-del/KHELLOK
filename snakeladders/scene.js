const g=front.getContext('2d',{willReadFrequently:true})
const colors=['#ff8273','#80d2ff','#ffda75','#b5f5aa']
let pos=1,busy=true,route,attacker
const fig=document.querySelector('figure'),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),limit=t=>Math.max(0,Math.min(1,t))
let focusX=0,focusY=0
let action='idle',u=0,origin=0,target=0,zoom=false,last=0
function location3(n){
 const row=Math.floor((n-1)/10),column=(n-1)%10
 if(n===83)return [-2.54,3.27,.21]
 if(n===84)return [-1.6,3.32,0]
 return [(row%2?9-column:column)-4.5,row-4.5,0]
}
function project(x,y,z=0){
 const p=model.camera,d=p[13]*y+p[14]*z+p[15]
 return [540+540*p[0]*x/d,540-540*(p[5]*y+p[6]*z+p[7])/d]
}
function anchor(b,x,y,z){
 return [0,4,8].map(i=>{
  const j=b*12+i
  return M[j]*x+M[j+1]*y+M[j+2]*z+M[j+3]
 })
}
// Rung centres in the exported ladder frame. Each transfer lasts nine frames.
function contactPose(frame,seat,fold=0){
 if(fold){
  // Fold both legs forward at the hips and back at the knees.
  function hinge(b,p,a){
   const c=Math.cos(a),s=Math.sin(a)
   for(let i=b*12;i<b*12+4;i++){
    const x=M[i]-(i%4===3?p[0]:0),z=M[i+8]-(i%4===3?p[2]:0)
    M[i]+=x*(c-1)-s*z;M[i+8]+=x*s+z*(c-1)
   }
  }
  for(const side of [-1,1]){
   const b=side<0?10:12,shoe=side<0?14:15
   const hip=anchor(b,0,side*.1,.88),knee=anchor(b,0,side*.1,.49)
   for(const j of [b+1,shoe])hinge(j,knee,-.69*fold)
   for(const j of [b,b+1,shoe])hinge(j,hip,1.36*fold)
  }
 }
 if(frame>109)return
 const tick=(frame-1)/9,step=Math.floor(tick),q=tick-step
 const len=Math.hypot(3.04,2.77)
 for(const side of [-1,1])for(const hand of [true,false]){
  const release=1-ease(limit((tick-(hand?10:11))))
  if(!release)continue
  const b=hand?(side<0?6:8):(side<0?14:15)
  const pt=anchor(b,hand?0:.025,side*(hand?.23:.1),hand?.78:0)
  const first=hand?side<0:side>0
  const n=k=>Math.min(12,hand?(first?2:3)+2*Math.floor((k+(first?1:0))/2):Math.max(0,2*Math.floor((k+(first?1:0))/2)-(first?1:0)))
  const from=n(step),to=n(step+1),r=mix(from,to,ease(q))
  const lateral=-side*(hand?.246:.11)
  const goal=[.5-3.04*r/12+2.77*lateral/len,.5+2.77*r/12+3.04*lateral/len,
    ((hand?.133:.125)+.011*r+(from===to?0:(hand?.09:.115)*Math.sin(Math.PI*q)**2))/characterScale(seat)]
  // Fade the correction to zero at the elbow or knee.
  for(let i=0;i<3;i++){
   const d=(goal[i]-pt[i])*release,j=b*12+i*4
   if(hand){M[j+3]+=d*1.12/.34;M[j+2]-=d/.34}
   else{M[j+3]+=d;const calf=(b===14?11:13)*12+i*4;M[calf+3]+=d*.49/.39;M[calf+2]-=d/.39}
  }
 }
}
// Invert cumulative distance so tight curves do not accelerate the pawn.
const slides=new WeakMap()
function slideT(pair,path,u){
 let lengths=slides.get(pair)
 if(!lengths){
  lengths=new Float64Array(129)
  let a=path.body(1)
  for(let i=1;i<=128;i++){
   const b=path.body(1-i/128)
   lengths[i]=lengths[i-1]+Math.hypot(...b.slice(0,3).map((v,j)=>v-a[j]))
   a=b
  }
  slides.set(pair,lengths)
 }
 const ramp=.18
 const d=(u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp/2)*lengths[128]/(1-ramp)
 let i=1
 while(i<128&&lengths[i]<d)i++
 return (i-1+limit((d-lengths[i-1])/(lengths[i]-lengths[i-1])))/128
}
function actorPose(now,u,paths,move=action,square=pos,pair=route){
 let transform=null;const loc=location3(square),idle=144+19*Math.sin(now*.0018)
 let a=169,b=idle,x=loc[0]+1.6,y=loc[1]-3.32,z=loc[2]+.009*Math.sin(now*.004),turnAngle=0,reach=0
 if(square===83&&(move==='idle'||move==='roam')){a=124;x=y=z=0}
 if(move==='walk'){
  const A=location3(origin),B=location3(target),q=ease(u)
  const X=mix(A[0],B[0],q),Y=mix(A[1],B[1],q)
  a=143+26*u;turnAngle=Math.atan2(B[1]-A[1],B[0]-A[0])
  const px=-2.54+.94*(.5-.5*Math.cos(Math.PI*u)),py=3.27+.05*q
  x=X-Math.cos(turnAngle)*px+Math.sin(turnAngle)*py
  y=Y-Math.sin(turnAngle)*px-Math.cos(turnAngle)*py
  z=mix(A[2],B[2],q)-.21*(1-q)
 }else if(move==='climb'){
  transform=rails[state.config.ladders.indexOf(pair)];a=1+118*u;x=y=z=0;b=105+u*40
 }
 if(move==='strike'||move==='swallow'){
  const slide=move==='swallow',path=paths[state.config.snakes.indexOf(pair)]
  const catchUp=slide?1:ease(limit((u-.61)/.39))
  const travel=slide?slideT(pair,path,u):0
  const [sx,sy,sz,r]=path.body(1-travel)
  const settle=ease(limit((travel-.86)/.14))
  const fold=catchUp*(1-settle)
  const ahead=path.body(Math.max(0,.95-travel)),behind=path.body(Math.min(1,1.05-travel))
  const heading=Math.atan2(path.A[1]-path.B[1],path.A[0]-path.B[0])
  const bend=Math.atan2(ahead[1]-behind[1],ahead[0]-behind[0])-heading
  turnAngle=fold*(heading+.68*Math.sin(bend))
  const px=mix(loc[0],sx,catchUp),py=mix(loc[1],sy,catchUp)
  const c=Math.cos(turnAngle),s=Math.sin(turnAngle)
  a=169+23*(slide?1:limit(u*2))*(1-settle)
  x=px+1.6*c+3.32*s
  y=py+1.6*s-3.32*c
  z=mix(loc[2],(sz+r-.43*characterScale(state.active))*(1-settle),catchUp)+.09*Math.sin(Math.PI*catchUp)+.28*settle*(1-settle)
  return [a,b,[x,y,z,fold,px,py],turnAngle,reach,transform]
 }
 return [a,b,[x,y,z],turnAngle,reach,transform]
}
// Occlusion is strongest at the stone surface and vanishes with lift.
function groundOcclusion(height){
 const t=Math.min(1,Math.max(0,height/.42))
 return (1-t)*(1-t)*(1+2*t)
}
function softPatch(x,y,rx,ry,angle,color){
 g.save()
 g.translate(x,y);g.rotate(angle);g.scale(rx,ry)
 const falloff=g.createRadialGradient(0,0,0,0,0,1)
 falloff.addColorStop(0,color)
 falloff.addColorStop(1,'transparent')
 g.fillStyle=falloff;g.fillRect(-1,-1,2,2)
 g.restore()
}
// Draw the court lighting once in board coordinates, before the pieces.
let courtLight
function lightCourt(){
 if(!courtLight){
  courtLight=document.createElement('canvas')
  courtLight.width=W;courtLight.height=H
  const c=courtLight.getContext('2d')
  const wash=c.createLinearGradient(40,850,965,180)
  wash.addColorStop(0,'#18182861');wash.addColorStop(.42,'#2d1c2923')
  wash.addColorStop(.73,'#f49d300a');wash.addColorStop(1,'#fff1b82b')
  c.fillStyle=wash;c.fillRect(0,0,W,H)
  const edge=c.createRadialGradient(552,452,315,552,452,705)
  edge.addColorStop(0,'transparent');edge.addColorStop(1,'#0c191c7a')
  c.fillStyle=edge;c.fillRect(0,0,W,H)
  // Fixed penumbrae from the overhanging leaves at the courtyard edges.
  for(const [x,y,angle,len] of [[58,154,.32,296],[190,78,.88,233],[25,580,-.59,244],[988,826,3.54,266],[1030,387,2.83,168]]){
   c.save();c.translate(x,y);c.rotate(angle)
   c.filter='blur(9px)';c.fillStyle='rgba(14,32,27,.17)'
   c.beginPath()
   for(let j=0;j<9;j++)for(const side of [-1,1]){
    const f=j/9,reach=len*(.19-.10*f)
    c.moveTo(f*len,0)
    c.bezierCurveTo(f*len+10,side*reach,(f+.15)*len,side*reach,(f+.21)*len,side*reach*1.22)
    c.quadraticCurveTo((f+.07)*len,side*reach*.25,f*len,0)
   }
   c.fill();c.restore()
  }
 }
 g.drawImage(courtLight,0,0)
}
function pawnShadow(point,lift=0){
 const [x,y]=project(point[0],point[1],0)
 const contact=groundOcclusion(lift)
 g.save()
 g.globalAlpha=.68+.32*contact
 softPatch(x-18-lift*46,y+8+lift*18,37+lift*9,12+lift*8,-.38,'rgba(41,18,9,.54)')
 if(contact>0){
  g.globalAlpha=contact
  softPatch(x,y,21,10,-.12,'rgba(32,14,9,.85)')
 }
 g.restore()
}
function activeShadow(loc,pose){
 if(action==='walk')return pawnShadow(blend3(location3(origin),location3(target),ease(u)))
 if(action==='climb'){
  const path=blend3(location3(route[0]),location3(route[1]),ease(u))
  return pawnShadow(path,.16*Math.sin(Math.PI*u))
 }
 if(action==='strike'||action==='swallow'){
  const [,,z,,x,y]=pose[2]
  return pawnShadow([x,y],Math.max(0,z))
 }
 pawnShadow(loc)
}
// Keep painted board markers underneath the cached coils and ladders.
function paintHazards(){
 const radius=Rules.radius(state.config)
 for(const [head] of state.config.snakes)for(let j=Math.max(1,head-radius);j<=Math.min(99,head+radius);j++){
  const [px,py]=project(...location3(j))
  g.beginPath();g.ellipse(px,py,28,24,0,0,7);g.strokeStyle=j===head?'#ffd290':'#ac2416';g.lineWidth=3;g.stroke()
 }
}
function paint(now,actor=null){
 paths=state.config.snakes.map((_,i)=>snakePose(i,now))
 const loc=location3(pos),pose=actorPose(now,u,paths)
 if(model.camera.eye)return paintCourt(now,pose,actor)
 beginLayer()
 g.save();if(zoom)g.setTransform(zoom,0,0,zoom,-focusX*(zoom-1),-focusY*(zoom-1))
 if(livePath){
  if(action==='roam')castShadow(livePath,true)
  castShadow(livePath)
 }
 const radius=Rules.radius(state.config)
 for(const [head] of state.config.snakes)for(let j=Math.max(1,head-radius);j<=Math.min(99,head+radius);j++){
  const [px,py]=project(...location3(j))
  if(paths.some(p=>p.head===head&&p.alert>.1)){
   const heat=g.createRadialGradient(px,py,4,px,py,42)
   heat.addColorStop(0,'rgba(255,68,0,'+(.21+.09*Math.sin(now*.007))+')')
   heat.addColorStop(1,'rgba(255,80,0,0)');g.fillStyle=heat;g.fillRect(px-42,py-42,84,84)
  }
 }
 if(action==='idle'){
  const [px,py]=project(...loc);g.beginPath();g.ellipse(px,py,24,15,0,0,7);g.lineWidth=3;g.strokeStyle='#fff2ae';g.stroke()
 }
 activeShadow(loc,pose)
 g.restore()
 render(now,...pose,actor)
 directShot()
}
let idleActor
function loop(t){
 if(!busy&&!document.querySelector('dialog[open]')&&t-last>=32){
  const idle=zoom&&parallelReady&&actorKey===state&&!state.players.some((p,i)=>i!==state.active&&p.square===pos)
  const ready=idle&&idleActor?.match===state&&idleActor.fx===focusX&&idleActor.fy===focusY&&(pos===83||Math.abs(t-idleActor.time)<34)
  const prior=ready?idleActor.actor:null
  if(!prior)recycleActor(idleActor?.actor)
  if(!prior||pos!==83)idleActor=null
  if(idle&&!reply&&!idleActor){
   const time=t+1000/30,match=state,fx=focusX,fy=focusY
   const [frame,,offset,angle]=actorPose(time,0,paths)
   actorJob(frame,offset,angle).then(actor=>{idleActor={match,fx,fy,time,actor}})
  }
  paint(t,prior);last=t
  if(prior&&!idleActor)recycleActor(prior)
 }
 requestAnimationFrame(loop)
}
// Frame the pawn and the nearby head together on inspection.
function lensCenter(){
 const loc=location3(pos),n=state.config.snakes.reduce((best,[h])=>
  Math.abs(h-pos)<Math.abs(best-pos)?h:best,Infinity)
 if(Math.abs(n-pos)>2)return loc
 const other=location3(n)
 if(Math.abs(other[0]-loc[0])>2.2)return loc
 return blend3(loc,other,.55)
}
// Camera math
function pan(x,size,mag){
 const edge=50*(mag-1)
 return Math.max(-edge,Math.min(edge,(.5-x/size)*100*mag))
}
// Orthographic rig. Positive local height points away from the ladder.
function courtCamera(a,b,climb){
 const yaw=climb?Math.atan2(b[1]-a[1],b[0]-a[0]):0
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const world=(x,y,z)=>[c*x-s*y,s*x+c*y,z]
 const right=climb?world(.48,-.661437828,-.57628118):[.53,.84799764,0]
 const up=climb?world(.76837491,0,.64):[-.169599528,.106,.979795897]
 const eye=right.map((_,i)=>right[(i+1)%3]*up[(i+2)%3]-right[(i+2)%3]*up[(i+1)%3])
 const center=climb?a.slice():[(a[0]+b[0])*.5,(a[1]+b[1])*.5+.27,1.04+a[2]*.4]
 return {center,right,up,eye,scale:climb?302:Math.min(286,590/(Math.hypot(a[0]-b[0],a[1]-b[1])+1.05))}
}
// End math
const viewport=document.createElement('div')
viewport.style.cssText='overflow:hidden;margin:12px 0;border-radius:14px;outline:1px solid #b28c51'
fig.before(viewport);viewport.append(fig);fig.style.margin='0'
viewport.className='court'
function enterCourt(climb){
 const lens=courtCamera(location3(climb?route[0]:pos),location3(climb?route[1]:route[0]),climb)
 model.camera=lens
 cachedConfig=null
 viewport.dataset.event=climb?'climb':'strike'
 viewport.dataset.title=climb?'Royal ascent':'Cobra strike'
 viewport.dataset.route=(climb?route[0]:pos)+'  →  '+route[1]
 // Extend the vertical field to the edges of the portrait display.
 const ratio=climb?Math.max(1,viewport.clientHeight/(fig.clientHeight*1.42)):1
 lens.vertical=lens.scale/ratio
 fig.style.transform='scale(1.42,'+(1.42*ratio)+')'
 bg.clearRect(0,0,W,H)
 left=W;right=0;topEdge=H;bottom=0
 rgba.fill(0);depth.fill(Infinity)
 if(!climb){
  const snake=snakePose(state.config.snakes.indexOf(route),performance.now())
  cobra(snake,'body')
  composite(bg,0,0,W,H)
 }
 baseDepth.set(depth)
}
function paintCourt(now,pose,actor){
 const lens=model.camera
 depth.set(baseDepth);rgba.fill(0)
 g.clearRect(0,0,W,H)
 left=W;right=0;topEdge=H;bottom=0
 if(action==='climb'){
  const map=pose[5]
  sample(pose[0],0,split)
  const pivot=anchor(0,0,0,.9)
  // As the climber stands upright, rotate the torso about the top rung.
  // Both boot anchors remain in the ladder frame through the release.
  const angle=.87*ease(limit((u-.809)/.131))
  const A=shot.A,B=shot.B,dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)
  if(angle){
   const C=Math.cos(angle),S=Math.sin(angle)
   pose[5]=(x,y,z)=>{
    const p=map(x,y,z,true),h=Math.max(0,p[2]-.25)
    const d=h*S
    return [p[0]+dx*d/len,p[1]+dy*d/len,p[2]+h*(C-1)]
   }
  }
  lens.center=pose[5](...pivot,true)
  // Hold a little space above the crest during the dismount.
  lens.center[2]+=.12+.18*ease(limit((u-.80)/.20))
  for(let j=18;j<model.parts.length;j++){
   const [v,f,p,o]=model.parts[j]
   o.rest=v;o.wood=p[0][0]===105||p[0][0]===142
   for(let i=0;i<v.length;i+=6){
    vertex(o,i,...map(v[i],v[i+1],v[i+2]))
    bounds(o,i)
   }
   mesh(o,f,p)
  }
  livePath=null
 }else{
  livePath=paths[state.config.snakes.indexOf(route)]
  const point=pose[2],lensX=point[4]-lens.center[0],lensY=point[5]-lens.center[1]
  softPatch(540+lens.scale*(.53*lensX+.848*lensY),480+lens.scale*(.98*lens.center[2]+.17*lensX-.106*lensY),130,21,0,'#100701f2')
  softPatch(595,786,305,40,0,'#170b04df')
 }
 render(now,...pose,actor)
}
let shot=null
function closeShot(){
 if(!shot)return
 delete viewport.dataset.event
 model.camera=shot.original
 shot=null
 fig.style.transform=''
 setZoom(false)
}
function openShot(pair,climb){
 closeShot()
 if($('camera').value==='fixed'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const original=model.camera
 // Leave the sandstone plane fixed. Project height more strongly, then
 // foreshorten the entire stage so floor artwork and shadows stay registered.
 model.camera=original.slice()
 model.camera[6]=2.88
 const A=location3(pair[0]),B=location3(pair[1])
 const span=Math.max(Math.abs(A[0]-B[0]),Math.abs(A[1]-B[1]))
 const k=climb?Math.min(2.12,8/(span+1)):span>2?2:3
 const mid=blend3(A,B,.5)
 mid[2]+=.94
 shot={original,A,B,climb}
 setZoom(k,mid)
 prepareActor()
}
function directShot(){
 if(!shot)return
 const {A,B,climb}=shot
 const hit=action==='strike',q=ease(u)
 const center=blend3(A,B,climb?(action==='climb'?q:0):hit?.5+.17*Math.sin(Math.PI*q):.25+.2*q)
 center[2]+=hit?1.12:.91
 const [x,y]=project(...center)
 const mag=climb?1.76+.14*Math.sin(Math.PI*(action==='climb'?q:0)):hit?1.47+.22*Math.sin(Math.PI*q):1.31+.16*q
 const sy=mag*.79
 const dx=pan(x*zoom-focusX*(zoom-1),W,mag)
 const dy=pan(y*zoom-focusY*(zoom-1),H,sy)
 fig.style.transform='translate('+dx+'%,'+dy+'%) scale('+mag+','+sy+')'
}
function setZoom(enabled,center=lensCenter()){
 recycleActor(idleActor?.actor)
 idleActor=null
 zoom=enabled===true?3:enabled;fig.classList.toggle('zoom',zoom)
 const [px,py]=project(...center)
 const anchor=[limit((px*zoom-W/2)/(W*(zoom-1)))*100,limit((py*zoom-H/2)/(H*(zoom-1)))*100].map(n=>n+'%').join(' ')
 fig.style.backgroundSize=zoom?zoom*100+'% auto':'cover';fig.style.backgroundPosition=zoom?anchor:'center'
 focusX=limit((px*zoom-W/2)/(W*(zoom-1)))*W;focusY=limit((py*zoom-H/2)/(H*(zoom-1)))*H;cachedConfig=null
}
fig.onclick=()=>{
 if(busy)return
 setZoom(!zoom)
 paint(performance.now())
 prepareActor()
}
// Sample the same timeline on both threads. Keep at most eight upcoming
// warrior poses in memory. A late job cannot stall the foreground.
function animate(name,duration,lead=0,nextBite=null,poses=new Map()){
 action=name
 if(shot&&(name==='climb'||name==='strike')){
  enterCourt(name==='climb')
  for(const prior of poses.values())recycleActor(prior)
  poses.clear()
 }
 return new Promise(resolve=>{
  const start=performance.now()+lead
  const parallel=parallelReady&&actorKey===state&&(name==='swallow'||zoom&&(name==='walk'||name==='strike'))
  const bodyPaths=parallel?state.config.snakes.map((_,i)=>snakePose(i,start)):null
  const steps=Math.ceil(duration*.03)
  let shown=-1,pendingStep=poses.size,closed=false
  function queue(){
   if(!parallel||!parallelReady||closed||reply)return
   // Allow recovery time when a pose has already missed its deadline.
   const leadSteps=shown>=0&&pendingStep<=shown?5:1
   pendingStep=Math.max(pendingStep,Math.min(steps,shown+leadSteps))
   // Use spare worker time during the last step for the coming strike.
   if(pendingStep>steps){
    if(shot||!nextBite||nextBite.poses.size>=6)return
    const i=nextBite.poses.size
    const [frame,,offset,angle]=actorPose(start,i/nextBite.steps,bodyPaths,'strike',target,nextBite.route)
    actorJob(frame,offset,angle).then(data=>{
     if(data&&!closed){nextBite.poses.set(i,data);queue()}
     else recycleActor(data)
    })
    return
   }
   if(pendingStep>shown+8)return
   const index=pendingStep++,fraction=index/steps
   const [frame,,offset,angle]=actorPose(start,fraction,bodyPaths)
   actorJob(frame,offset,angle).then(data=>{
    if(!closed&&data&&index>shown)poses.set(index,data)
    else recycleActor(data)
    queue()
   })
  }
  function tick(now){
   if(now<start){queue();requestAnimationFrame(tick);return}
   const elapsed=limit((now-start)/duration)
   const index=Math.min(steps,Math.floor(elapsed*steps+.04))
   if(index<=shown){requestAnimationFrame(tick);return}
   last=now;shown=index
   const actor=poses.get(index)
   for(const [key,pose] of poses)if(key<=shown){
    if(key!==index)recycleActor(pose)
    poses.delete(key)
   }
   queue()
   u=index/steps
   paint(now,actor)
   recycleActor(actor)
   if(index<steps)requestAnimationFrame(tick)
   else{closed=true;resolve()}
  }
  queue()
  // An idle worker response may still be in flight at the start of a roll.
  if(lead)setTimeout(queue,Math.min(lead/2,20))
  requestAnimationFrame(tick)
 })
}

