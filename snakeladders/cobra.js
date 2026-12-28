// Procedural 3D surface, in board units. The same centreline drives body,
// shadows, attack, relocation and the wave that travels to the tail.
const TAU=2*Math.PI
const bands=[
 [[19,24,29],[54,68,73],[171,123,64],[246,197,111]],
 [[11,31,32],[33,84,76],[106,149,98],[230,215,137]],
 [[27,16,19],[78,39,26],[184,104,42],[255,211,125]],
 [[18,18,27],[51,44,70],[144,112,78],[245,206,165]]]
let relocation=null
const blend3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
function snakePose(k,now){
 const pair=state.config.snakes[k],head=pair[0],tail=pair[1]
 const moving=action==='roam'&&relocation.index===k
 const A=location3(tail),B=moving?blend3(location3(head),location3(relocation.to),ease(u)):location3(head)
 const dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)||1
 const phase=now*.0025+2.46*k
 const strike=action==='strike'&&route===pair,swallow=action==='swallow'&&route===pair
 const distance=Math.min(...state.players.map((p,i)=>Math.abs(head-(i===state.active?pos:p.square))))
 const alert=strike?1:swallow?0:limit((4-distance)/2)
 const lunge=strike?ease(limit((u-.30)/.24))*(1-ease(limit((u-.71)/.29))):0
 const jaw=strike?ease(limit(u/.31))*(1-ease(limit((u-.52)/.14))):alert*(.28+.14*Math.sin(phase))
 const size=.84+.12*limit(len/4)
 const yaw=.14*Math.sin(phase)+.08*Math.cos(phase*.4)
 const victim=location3(pos)
 const top=head>90?.49:.65
 const lead=n=>n===97?.83:.23
 const pivot=[B[0]+(moving?mix(lead(head),lead(relocation.to),ease(u)):lead(head))+.11*Math.sin(phase),B[1]+top,1.22+.24*alert+.035*Math.cos(phase)]
 const target=blend3(pivot,[victim[0],victim[1]+.36,victim[2]+.72],lunge)
 const wave=swallow?1-ease(u):2
 const body=t=>{
  const arc=Math.sin(t*Math.PI)*Math.sin(t*3.8*Math.PI+k*.47)*Math.min(.44,.14*len)
  const bend=ease(limit((t-.62)/.38))
  const sway=.13*Math.sin(phase+5*t)*bend
  const x=mix(A[0],B[0],t)-arc*dy/len+sway
  const y=mix(A[1],B[1],t)+arc*dx/len
  const r=size*(.014+.168*Math.sin(Math.PI*.81*t)**.64)
  return [x+bend*(target[0]-B[0]+.24*Math.sin(bend*TAU)),y+bend*(target[1]-B[1]+.29*Math.sin(bend*TAU)),r+bend*(target[2]-.14),r]
 }
 return {A,B,k,size,target,alert,lunge,jaw,yaw,body,phase,wave,head,swallow}
}
// Staggered, scalloped lamellae with a bright bevel and a recessed seam.
const scaleTex={coords:new Float32Array(72000),bump:new Float32Array(2048),hood:false}
for(let y=0;y<64;y++)for(let x=0;x<32;x++){
 let sx=x/32-.5,sy=y/32
 const edge=sy-.42*(1-4*sx*sx)
 if(edge<0||edge>=1){sx=sx<0?sx+.5:sx-.5;sy=(sy+1)%2}
 const d=(sy-.42*(1-4*sx*sx)+2)%1
 scaleTex.bump[y*32+x]=.8+.31*(1-4*sx*sx)+.54*Math.exp(-(((d-.15)/.13)**2))-.72*Math.exp(-(((d-.96)/.1)**2))
}
const scalesBuffer=new Float32Array(6*12000)
const inks=new Map()
function shade(col,l){
 const key=col.join()+':'+l
 if(!inks.has(key))inks.set(key,col.map(v=>Math.min(255,v*l)))
 return inks.get(key)
}
function cobra(p,now){
 const {k,size:S,target:T,body,phase,jaw,alert,lunge,wave,swallow}=p
 const palette=bands[k%4],black=[10,7,8],gold=palette[3],ivory=[255,239,189],o=scalesBuffer
 let cursor=0
 function point(x,y,z){vertex(o,cursor,x,y,z);cursor+=6}
 function strip(start,N,fn,tex=null){
  for(let j=0;j<N;j++){
   const a=start+j*6,b=start+((j+1)%N)*6,c=a+N*6,d=b+N*6
   const col=fn(j)
   tri(o,a,b,c,col,tex);tri(o,b,d,c,col,tex)
  }
 }
 // Tapered body with offset bands of individual facets.
 scaleTex.hood=false;scaleTex.gold=gold;scaleTex.black=black
 const sides=16,steps=72
 for(let i=0;i<=steps;i++){
  const t=i/steps,[x,y,z,r]=body(t),a=body(Math.max(0,t-.006)),b=body(Math.min(1,t+.006))
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),ca=Math.cos(angle),sa=Math.sin(angle)
  const tilt=Math.atan2(b[2]-a[2],Math.hypot(b[1]-a[1],b[0]-a[0]))
  const ct=Math.cos(tilt),st=Math.sin(tilt)
  const swell=swallow?.208*Math.exp(-(((t-wave)*13)**2))*Math.sin(Math.PI*u)**.45:0
  for(let j=0;j<sides;j++){
   const th=TAU*(j+(i%2)*.22)/sides,rad=r+swell
   const h=rad*Math.sin(th),w=rad*Math.cos(th)
   scaleTex.coords[cursor]=j;scaleTex.coords[cursor+1]=i*(k===1?.53:1.11)
   point(x-sa*w-ca*h*st,y+ca*w-sa*h*st,z+ct*h+swell*.4)
  }
  if(i)strip(cursor-sides*12,sides,j=>{
   const ring=(i+Math.round(1.6*Math.sin(j*TAU/sides)))%12
   const base=ring===0?palette[2]:ring===1||ring===11?palette[0]:palette[1]
   return shade(base,((i*11+j*7)%5+18)/20)
  },scaleTex)
 }
 // The flared mantle pitches back to present the spectacle pattern to the high camera.
 const C=Math.cos(p.yaw),D=Math.sin(p.yaw)
 function local(x,y,z){point(T[0]+S*(x*C-y*D),T[1]+S*(x*D+y*C),T[2]+S*z)}
 function hoodPoint(h,ang,extra=0){
  const width=(.13+(.38+.105*alert)*Math.sin(Math.PI*h)**.7)*(.87+.24*h)
  const x=width*Math.cos(ang),d=.125*Math.sin(ang)
  local(x,.84*(1-h)-.17*h+d*.64,-.62*(1-h)+.04*h+d*.82+extra)
 }
 scaleTex.hood=true
 const N=40
 for(let i=0;i<=26;i++){
  const h=i/26
  for(let j=0;j<N;j++){
   scaleTex.coords[cursor]=12+11*Math.cos(j*TAU/N)
   scaleTex.coords[cursor+1]=h*15
   hoodPoint(h,j*TAU/N)
  }
  if(i)strip(cursor-N*12,N,j=>{
   const x=Math.cos((j+.5)*TAU/N),q=Math.hypot((Math.abs(x)-.435)*.98,(h-.52)*1.96)
   if(j>=N/2)return i%3?palette[2]:gold
   
   
   if(Math.abs(x)>.946)return palette[2]
   return shade(palette[1],i%2?.91:1.03)
  },scaleTex)
 }
 // Gape and jaw bones are independent of the neck lunge.
 function bulb(x,y,z,rx,ry,rz,col,pitch=0,n=12){
  const c=Math.cos(pitch),s=Math.sin(pitch)
  for(let i=0;i<=8;i++){
   const a=Math.PI*(i/8-.5)
   for(let j=0;j<n;j++){
    const b=TAU*j/n,dy=ry*Math.cos(a)*Math.sin(b),dz=rz*Math.sin(a)
    if(n===18){scaleTex.hood=false;scaleTex.coords[cursor]=6*Math.cos(a)*Math.cos(b);scaleTex.coords[cursor+1]=7+6*Math.cos(a)*Math.sin(b)}
    local(x+rx*Math.cos(a)*Math.cos(b),y+dy*c-dz*s,z+dy*s+dz*c)
   }
   if(i)strip(cursor-n*12,n,()=>col,n===18?scaleTex:null)
  }
 }
 const lift=.15+.65*jaw
 bulb(0,.53,-.51,.19,.27,.22,palette[1])
 bulb(0,.21,-.19,.226,.34,.219,palette[0])
 bulb(0,-.21,-.102-.21*jaw,.201,.31,.07,palette[2],lift)
 bulb(0,-.216,-.065-.20*jaw,.174,.293,.043,[141,32,34],lift)
 bulb(0,-.177,.066+.12*jaw,.255,.34,.157,palette[1],-lift*.49,18)
 bulb(0,-.38,.05+.20*jaw,.188,.166,.079,palette[1],-lift*.45)
 for(const side of [-1,1]){
  bulb(side*.084,-.479,.103+.194*jaw,.022,.032,.014,black)
  const x=side*.193,y=-.271,z=.166+.139*jaw
  bulb(x,y,z,.069,.086,.046,black)
  bulb(x,y-.021,z+.039,.042,.052,.031,[255,133,8])
  bulb(x,y-.026,z+.064,.012,.031,.012,black)
  bulb(x+.02,y-.046,z+.069,.009,.009,.009,[255,255,206],0,6)
  if(jaw>.08){
   for(let i=0;i<=6;i++){
    const t=i/6,r=.041*(1-t)
    for(let j=0;j<8;j++)local(side*(.117-.027*t)+r*Math.cos(TAU*j/8),-.493-.062*t+.028*t*t+r*Math.sin(TAU*j/8),.19*jaw-.29*jaw*t)
    if(i)strip(cursor-96,8,()=>ivory)
   }
  }
 }
 const flick=Math.max(0,Math.sin(phase*2.4))**3*(1-jaw)
 if(flick>.05){
  for(const side of [-1,1])for(let i=0;i<=9;i++){
   const t=i/9,r=.014*(1-t*.88)
   for(let j=0;j<6;j++)local(side*Math.max(0,t-.6)*.235+r*Math.cos(j*TAU/6),-.46-.45*t*flick,-.033+.046*Math.sin(t*7+phase*8)*t+r*Math.sin(j*TAU/6))
   if(i)strip(cursor-72,6,()=>[166,30,37])
  }
 }
}
function castShadow(p){
 const [x,y,z]=p.target
 g.save();g.lineCap='round';g.strokeStyle='rgba(42,16,4,.33)';g.lineWidth=21;g.beginPath()
 for(let i=0;i<=38;i++){
  const [a,b,h]=p.body(i/38)
  g.lineTo(...project(a-.42*h,b-.25*h,0))
 }
 g.stroke()
 g.fillStyle='rgba(40,13,3,.29)';g.beginPath();g.ellipse(...project(x-.52*z,y-.24*z,0),33,19,-.47,0,TAU);g.fill()
 g.restore()
}
