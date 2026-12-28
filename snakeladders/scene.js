const g=document.querySelector('canvas').getContext('2d')
const colors=['#ff8273','#80d2ff','#ffda75','#b5f5aa']
let pos=1,busy=true,route,attacker
function routePoint([a,b],t){
 const A=location3(a),B=location3(b),wave=a>b?.16*Math.sin(4*Math.PI*t):0
 return [mix(A[0],B[0],t)+wave,mix(A[1],B[1],t),.06]
}
function pathLine(points,width,color){
 g.beginPath()
 points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
 g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function routes(){
 const c=state.config,r=Rules.radius(c)
 g.lineCap='round'
 for(const pair of c.ladders){
  if(pair[0]===55)continue
  const [a,b]=[0,1].map(t=>project(...routePoint(pair,t)))
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
  const rail=(t,k)=>[a[0]+t*dx-k*dy/len,a[1]+t*dy+k*dx/len]
  for(const k of [-11,11]){
   const line=[rail(0,k),rail(1,k)]
   pathLine(line,9,'#49210f');pathLine(line,4,'#d99143')
  }
  const steps=Math.ceil(len/17)
  for(let i=0;i<=steps;i++){
   const line=[rail(i/steps,-11),rail(i/steps,11)]
   pathLine(line,7,'#542915');pathLine(line,3,'#f3c578')
  }
 }
 for(const pair of c.snakes){
  const [a,b]=pair
  if(a!==84){
   const pts=Array.from({length:51},(_,i)=>project(...routePoint(pair,i/50)))
   if(action==='lunge'&&pair===route){
    const p=project(...location3(pos))
    for(let i=0;i<12;i++)pts[i]=pts[i].map((v,j)=>mix(v,p[j],Math.sin(u*Math.PI)*(1-i/12)))
   }
   pathLine(pts,18,'#32190e');pathLine(pts,13,'#335340')
   g.setLineDash([2,9]);pathLine(pts,12,'#ae8e4b');g.setLineDash([])
   const [x,y]=pts[0];g.fillStyle='#153224';g.beginPath();g.ellipse(x,y,17,21,0,0,7);g.fill()
   for(const off of [-6,6]){g.fillStyle='#ffcf56';g.beginPath();g.arc(x+off,y-4,3,0,7);g.fill()}
  }
  for(let j=Math.max(a-r,1);j<=Math.min(99,a+r);j++){
   const [x,y]=project(...location3(j));g.beginPath();g.ellipse(x,y,29,24,0,0,7)
   g.strokeStyle=j===a?'#ffba6d':'#a22d22';g.lineWidth=3;g.stroke()
   if(j!==a){g.fillStyle='#bf24172f';g.fill()}
  }
 }
}
function markers(){
 state.players.forEach((p,i)=>{
  const active=i===state.active
  if(active&&action!=='idle')return
  let [x,y]=project(...location3(active?pos:p.square))
  x+=i%2?20:-20;y+=i<2?14:-16
  g.beginPath();g.arc(x,y,15,0,7);g.fillStyle=colors[i];g.fill();g.strokeStyle='#341a0f';g.lineWidth=3;g.stroke()
  g.textAlign='center';g.font='bold 20px system-ui';g.fillStyle='#1f1106';g.fillText(i+1,x,y+7)
 })
}
const fig=document.querySelector('figure'),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),limit=t=>Math.max(0,Math.min(1,t))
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
function paint(now){
 const loc=location3(pos),idle=144+19*Math.sin(now*.0018)
 let a=169,b=idle,x=loc[0]+1.6,y=loc[1]-3.32,z=loc[2]+.009*Math.sin(now*.004),turnAngle=0,reach=0
 if(pos===83){a=124;x=y=z=0}
 if(action==='walk'){
  const A=location3(origin),B=location3(target),q=ease(u)
  const X=mix(A[0],B[0],q),Y=mix(A[1],B[1],q)
  a=143+26*u;turnAngle=Math.atan2(B[1]-A[1],B[0]-A[0])
  const px=-2.54+.94*(.5-.5*Math.cos(Math.PI*u)),py=3.27+.05*q
  x=X-Math.cos(turnAngle)*px+Math.sin(turnAngle)*py
  y=Y-Math.sin(turnAngle)*px-Math.cos(turnAngle)*py
  z=mix(A[2],B[2],q)-.21*(1-q)
 }else if(action==='route'){
  const p=routePoint(route,ease(u))
  x=p[0]+1.6;y=p[1]-3.32;z=p[2]+.09*Math.sin(u*Math.PI)
  if(route[0]>route[1])z-=.12*Math.sin(u*Math.PI)
 }else if(action==='climb'){
  a=1+118*u;x=y=z=0;b=105+u*40
 }else if(action==='strike'){
  a=169+59*u;b=a
  const pull=1-ease(limit((a-204)/24))
  x=(loc[0]+1.6)*pull;y=(loc[1]-3.32)*pull;z=loc[2]*pull
  reach=ease(limit((a-174)/30))*(1-ease(limit((a-206)/20)))
 }else if(action==='slide'){
  a=228+96*u;b=228+96*u;x=y=z=0
 }
 g.clearRect(0,0,W,H)
 routes()
 if(action==='idle'){
  const [px,py]=project(...loc);g.beginPath();g.ellipse(px,py,24,15,0,0,7);g.lineWidth=3;g.strokeStyle='#fff2ae';g.stroke()
 }
 render(a,b,x,y,z,reach,loc[0]+1.6,loc[2],turnAngle);markers()
}
function loop(t){
 if(!busy&&t-last>75){paint(t);last=t}
 requestAnimationFrame(loop)
}
fig.onclick=()=>{
 if(busy)return;zoom=!zoom;fig.classList.toggle('zoom',zoom)
 const [px,py]=project(...location3(pos))
 const anchor=[limit((px-180)/720)*100,limit((py-160)/640)*100].map(n=>n+'%').join(' ')
 fig.style.backgroundSize=zoom?'300% auto':'cover';fig.style.backgroundPosition=zoom?anchor:'center'
 g.canvas.style.transformOrigin=anchor;g.canvas.style.transform=zoom?'scale(3)':''
}
function animate(name,duration){
 action=name
 return new Promise(resolve=>{
  const start=performance.now()
  function tick(now){
   u=limit((now-start)/duration);paint(now)
   if(u<1)requestAnimationFrame(tick);else resolve()
  }
  requestAnimationFrame(tick)
 })
}
