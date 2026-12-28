// All lengths are board squares. Axes in the neck frame are right, back, up.
const TAU=Math.PI*2
let relocation=null
const blend3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const lacquer=[[96,63,36],[75,69,42],[112,70,38],[70,53,39]]
function snakePose(k,now){
 const pair=state.config.snakes[k],head=pair[0],tail=pair[1]
 const moving=action==='roam'&&relocation.index===k
 const A=location3(tail),B=moving?blend3(location3(head),location3(relocation.to),ease(u)):location3(head)
 const phase=now*.0026+k*1.77
 const strike=action==='strike'&&route===pair,swallow=action==='swallow'&&route===pair
 const distance=Math.min(...state.players.map((p,i)=>Math.abs(head-(i===state.active?pos:p.square))))
 const alert=strike?1:swallow?1-ease(limit(u*3)):limit((4-distance)/2)
 const pulse=(a,b,c,d)=>ease(limit((u-a)/(b-a)))*(1-ease(limit((u-c)/(d-c))))
 const lunge=strike?pulse(.28,.55,.66,1):0
 const coil=strike?pulse(0,.25,.25,.5):0
 const jaw=strike?pulse(.04,.39,.51,.65):.012+.016*alert*(1+Math.sin(phase))
 const size=.87+.11*limit(Math.hypot(A[0]-B[0],A[1]-B[1])/5)
 const victim=location3(pos)
 const home=n=>n===97?1.02:n===84?-.14:.12
 const shift=moving?mix(home(head),home(relocation.to),ease(u)):home(head)
 const pivot=[B[0]+shift+.11*Math.sin(phase),B[1]+(head>90?.24:.66)+.15*coil,1.24+.16*alert+.05*Math.cos(phase)+.13*coil]
 const target=blend3(pivot,[victim[0],victim[1]+.43,victim[2]+.89],lunge)
 const yaw=((k%2?1:-1)*.61+.13*Math.sin(phase*.73))*(1-lunge)
 const pitch=.84+.044*Math.cos(phase*.8)-.58*lunge
 const wave=swallow?1-ease(u):2
 const base=[pivot[0]+.12,pivot[1]-.83,pivot[2]-.79]
 const dx=base[0]-A[0],dy=base[1]-A[1],len=Math.hypot(dx,dy)||1
 function body(t){
  const bend=ease(limit((t-.68)/.32))
  const arc=Math.sin(Math.PI*t)*Math.sin(4.65*Math.PI*t+.46*k)*Math.min(.54,.15*len)
  const radius=size*(.005+.176*Math.sin(Math.PI*.69*t)**.79)
  const point=[A[0]+dx*t-arc*dy/len+.13*Math.sin(5*t+phase)*bend*(1-bend),
   A[1]+dy*t+arc*dx/len,radius+bend*(base[2]-radius),radius]
  const blend=ease(limit((t-.84)/.16)),rise=.055-(1-t)*1.9
  for(let i=0;i<3;i++)point[i]=mix(point[i],base[i]+(target[i]-base[i])*rise,blend)
  return point
 }
 return {k,A,B,head,phase,body,base,target,yaw,pitch,alert,lunge,jaw,size,wave,swallow}
}

// Overlapping rows of keratin. Bake seam, raised keel and highlight in a small
// repeating table so near and far surfaces use the same pattern.
const grain=new Float32Array(128*256)
for(let y=0;y<256;y++)for(let x=0;x<128;x++){
 let height=-9
 for(let j=-1;j<3;j++){
  const a=x/128+(j&1)*.5,dx=a-Math.round(a),dy=y/128-j
  const r=dx*dx*3.5+dy*dy*1.15
  height=Math.max(height,1-r)
 }
 grain[y*128+x]=height
}
const tiles=new Float32Array(grain.length)
for(let j=0;j<256;j++)for(let i=0;i<128;i++){
 const h=(a,b)=>grain[((j+b)&255)*128+((i+a)&127)]
 const edge=(h(1,0)+h(-1,0)+h(0,-1)+h(0,1)-4*h(0,0))*32
 tiles[j*128+i]=Math.max(.24, .68+.48*h(0,0)+7*(h(0,1)-h(0,-1))+2*(h(-1,0)-h(1,0))-edge)
}
const snakeBuf=new Float32Array(12*18000)
function snakeFace(a,b,c,skin){
 const o=snakeBuf,x=o[a],y=o[a+1],ax=o[b]-x,ay=o[b+1]-y,bx=o[c]-x,by=o[c+1]-y
 const D=ax*by-ay*bx
 if(Math.abs(D)<.02)return
 const left=Math.max(0,Math.ceil(Math.min(x,o[b],o[c]))),right=Math.min(W-1,Math.floor(Math.max(x,o[b],o[c])))
 const top=Math.max(0,Math.ceil(Math.min(y,o[b+1],o[c+1]))),bottom=Math.min(H-1,Math.floor(Math.max(y,o[b+1],o[c+1])))
 if(left>right||top>bottom)return
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  const e=((i-x)*by-(j-y)*bx)/D,f=(ax*(j-y)-ay*(i-x))/D,g=1-e-f
  if(e<0||f<0||g<0)continue
  const z=g*o[a+2]+e*o[b+2]+f*o[c+2],at=j*W+i
  if(z>=depth[at])continue
  depth[at]=z
  const U=g*o[a+9]+e*o[b+9]+f*o[c+9],V=g*o[a+10]+e*o[b+10]+f*o[c+10]
  const q=tiles[((Math.floor(V*128)&255)<<7)+(Math.floor(U*128)&127)]
  let light=1+skin*(q-1),spark=(g*o[a+11]+e*o[b+11]+f*o[c+11])*Math.max(.15,1+skin*5*(q-1))
  const r=(g*o[a+6]+e*o[b+6]+f*o[c+6])*light+spark
  const gg=(g*o[a+7]+e*o[b+7]+f*o[c+7])*light+spark*.92
  const bb=(g*o[a+8]+e*o[b+8]+f*o[c+8])*light+spark*.78
  rgba[at]=0xff000000|Math.min(255,r)|Math.min(255,gg)<<8|Math.min(255,bb)<<16
 }
}
function cobra(p){
 const {phase,body,base,target:T,size:S,jaw,alert,lunge,yaw,pitch,swallow,wave,k}=p
 const o=snakeBuf,hide=lacquer[k%4],dark=[28,19,14],belly=[222,172,101],bone=[249,222,158]
 const near=zoom&&Math.abs(540+540*model.camera[0]*T[0]/24-focusX)<470
 const sides=near?36:20
 let cursor=0
 // Parameterized rings with normals from neighbouring sections, plus a
 // directional key, sandstone bounce, sky rim and narrow wet reflection.
 function surface(rows,n,amount,gloss,fn,closed=true){
  const start=cursor,stride=12*(n+1)
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   fn(i/rows,j/n)
   cursor+=12
  }
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   const a=start+i*stride+j*12
   const b=i===0?a:a-stride,c=i===rows?a:a+stride
   const d=j===0?closed?a+(n-1)*12:a:a-12,h=j===n?closed?a-(n-1)*12:a:a+12
   const x=o[c+3]-o[b+3],y=o[c+4]-o[b+4],z=o[c+5]-o[b+5],r=o[h+3]-o[d+3],s=o[h+4]-o[d+4],t=o[h+5]-o[d+5]
   let nx=y*t-z*s,ny=z*r-x*t,nz=x*s-y*r
   const inv=(nx*.04-ny*.39+nz*.92<0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-15)
   nx*=inv;ny*=inv;nz*=inv
   const key=Math.max(0,.65*nx+.28*ny+.706*nz),rim=Math.max(0,-.83*nx-.29*ny+.46*nz)
   const spec=Math.max(0,.371*nx-.064*ny+.926*nz)
   const light=gloss<0?1:.45+.79*key+.34*rim+.09*Math.max(0,-ny)
   o[a+6]*=light;o[a+7]*=light*.97;o[a+8]*=light*.92
   o[a+11]=gloss<0?0:gloss*(105*spec**35+42*rim**16+13*key**4)
   if(i&&j){const l=a-stride;snakeFace(l-12,l,a,amount);snakeFace(l-12,a,a-12,amount)}
  }
 }
 function put(x,y,z,color,U=0,V=0,v=1){
  vertex(o,cursor,x,y,z)
  o[cursor+6]=color[0]*v;o[cursor+7]=color[1]*v;o[cursor+8]=color[2]*v
  o[cursor+9]=U;o[cursor+10]=V
 }
 const swell=t=>swallow?.19*Math.exp(-(((t-wave)*12)**2))*Math.sin(Math.PI*u)**.45:0
 let P,R,ca,sa,ct,st,L=0
 surface(near?104:72,sides,.91,.94,(t,f)=>{
  if(!f){
   const a=body(Math.max(0,t-.004)),b=body(Math.min(1,t+.004)),last=P
   P=body(t);R=P[3]+swell(t)
   if(last)L+=Math.hypot(P[0]-last[0],P[1]-last[1],P[2]-last[2])
   const theta=Math.atan2(b[1]-a[1],b[0]-a[0]),tilt=Math.atan2(b[2]-a[2],Math.hypot(b[0]-a[0],b[1]-a[1]))
   ca=Math.cos(theta);sa=Math.sin(theta);ct=Math.cos(tilt);st=Math.sin(tilt)
  }
  const th=TAU*f,h=R*Math.sin(th),w=R*Math.cos(th)
  const mottling=.95+.14*Math.sin(47*t+Math.sin(th*5))+.09*Math.cos(108*t-4*th)
  const border=Math.sin(39*t+1.5*Math.sin(th*2))
  put(P[0]-sa*w-ca*h*st,P[1]+ca*w-sa*h*st,P[2]+ct*h+swell(t)*.5,
    Math.sin(th)<-.32?belly:hide,18*f,L*14,mottling*(border>.87?.63:1))
 })
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw)
 function local(x,y,z,...attr){
  const b=x*sy+y*cy
  put(T[0]+S*(x*cy-y*sy),T[1]+S*(b*cp+z*sp),T[2]+S*(z*cp-b*sp),...attr)
 }
 // Folded ribs widen towards the skull. The pale ventral scutes and
 // dark ocelli follow the surface rather than being screen-space decals.
 const width=.49+.114*alert+.018*Math.sin(phase*2)
 surface(near?76:38,near?64:36,.72,.68,(t,f)=>{
  const th=f*TAU,side=Math.cos(th),front=Math.sin(th)
  const w=.135+(width-.135)*Math.sin(Math.PI*t**1.58)**.83+.038*t
  const x=side*w,d=front*(.097+.052*t)+.072*(1-side*side)
  const drift=.095*Math.sin(t*Math.PI+phase*.46)*Math.sin(t*Math.PI)
  const m=d-.1+.028*(1-t)
  const xx=mix(base[0],T[0],t)+S*(x+drift)+sy*.08*t
  const yy=mix(base[1],T[1],t)-m*.72+.17*Math.sin(t*Math.PI)
  const zz=mix(base[2],T[2],t)+m*.82-.105*Math.sin(t*Math.PI)
  const ventral=front>0&&Math.abs(x)<.118+.069*t
  const spot=Math.hypot((Math.abs(x)/width-.62)*4.4,(t-.66)*6.2)
  let col=hide,v=.87+.09*Math.cos(44*t+th*3)
  if(ventral){
   col=belly
   const rib=TAU*(t*15+.25*Math.abs(x)*5)
   v=(.96-.32*Math.max(0,Math.cos(rib))**5+.08*Math.sin(rib))*(1-.33*ease(limit((t-.72)/.23)))
   if(t>.29&&t<.36)v*=.63
  }else if(spot<.72){col=dark;v=.62}
  else if(spot<.96||Math.abs(side)>.975){col=belly;v=.89}
  else if(spot<1.19){col=dark}
  put(xx,yy,zz,col,f*32,t*23,v)
 })
 // Head and jaw rotate about a shared hinge at the back of the mouth.
 function joint(x,y,z,angle,...attr){
  const c=Math.cos(angle),s=Math.sin(angle)
  local(x,y*c-z*s,y*s+z*c,...attr)
 }
 const open=.012+jaw*.94,upper=-open*.36,lower=open*.75
 const profile=[[-.19,.107,.096],[-.08,.177,.149],[.05,.229,.176],[.19,.225,.164],[.29,.196,.126],[.405,.159,.099],[.482,.116,.071],[.51,.055,.036],[.517,.001,.001]]
 function skull(t){
  const i=Math.min(profile.length-2,Math.floor(t*(profile.length-1)))
  return blend3(profile[i],profile[i+1],t*(profile.length-1)-i)
 }
 for(const jawbone of [false,true]){
  const angle=jawbone?lower:upper,sign=jawbone?-1:1
  surface(32,near?40:24,.37,.67,(t,f)=>{
   const [y,w,h]=skull(t),a=f*TAU,q=Math.sin(a),x=w*Math.cos(a)*(jawbone?.913:1)
   const underside=q<0,z=sign*(.003+h*(underside?.05:q*(jawbone?.50:1)))
   const lip=q>=0&&q<.36
   let col=underside?[126,48,46]:jawbone?belly:lip?bone:hide
   const seam=lip&&Math.cos(72*y)>.78
   joint(x,-y*(jawbone?.95:1),z,angle,col,x*14,y*11,(seam?.53:1)*(.91+.1*Math.sin(40*x+12*y)))
  })
 }
 function oval(x,y,z,rx,ry,rz,col,shine=.6,angle=upper){
  surface(8,14,0,shine,(t,f)=>{
   const a=(t-.5)*Math.PI,b=TAU*f
   joint(x+rx*Math.cos(a)*Math.cos(b),y+ry*Math.cos(a)*Math.sin(b),z+rz*Math.sin(a),angle,col)
  })
 }
 const ink=[9,7,6]
 for(const side of [-1,1]){
  // Lateral cornea, dark round pupil and reflected catchlight.
  const x=side*.183
  oval(x,-.258,.083,.054,.063,.049,dark)
  oval(x+side*.011,-.271,.096,.042,.049,.039,[174,94,26],.58)
  oval(x+side*.021,-.283,.105,.032,.034,.032,ink,.84)
  oval(x+side*.025,-.304,.128,.008,.009,.009,[255,247,211],-1)
  oval(side*.11,-.439,.054,.021,.027,.012,[48,30,19])
  oval(side*.114,-.446,.061,.011,.018,.008,ink)
  if(jaw>.11)surface(10,9,0,.45,(t,f)=>{
   const r=.025*(1-t**1.5)
   joint(side*(.103-.018*t)+r*Math.cos(f*TAU),-.391-.044*Math.sin(Math.PI*t)+.035*t+r*Math.sin(f*TAU),-.192*t*jaw,upper,bone)
  })
 }
 // Recessed throat and flexible skin between the two jaw hinges.
 if(jaw>.08){
  oval(0,-.043,-.028,.158,.097,.076,[77,24,24],.13,0)
  for(const side of [-1,1])surface(9,8,.12,.34,(t,f)=>{
   joint(side*(.156+.045*f),-.164*f,0,mix(upper,lower,t),[158,77,59],t*3,f*2)
  },false)
 }
 const flick=Math.max(0,Math.sin(phase*2.37))**2*(1-limit(2*jaw))
 if(flick>.015){
  for(const side of [-1,1])surface(18,6,0,.75,(t,f)=>{
   const r=.012*(1-t*.91)
   local(side*.106*limit((t-.56)/.44)**1.4+r*Math.cos(TAU*f),-.506-.52*t*flick,-.014+(.059*Math.sin(t*6+phase*9)-.046)*t+r*Math.sin(TAU*f),[75,14,23])
  })
 }
}
function castShadow(p){
 g.save()
 g.lineCap='round';g.lineJoin='round'
 for(const [blur,alpha] of [[11,.13],[4,.19],[0,.24]]){
  g.strokeStyle='rgba(47,19,4,'+alpha+')'
  for(let i=1;i<=25;i++){
   const a=p.body((i-1)/25),b=p.body(i/25)
   g.lineWidth=Math.max(1,b[3]*135+blur)
   g.beginPath();g.moveTo(...project(a[0]-.59*a[2],a[1]-.24*a[2],0))
   g.lineTo(...project(b[0]-.59*b[2],b[1]-.24*b[2],0));g.stroke()
  }
 }
 const [x,y,z]=p.target
 g.translate(...project(x-.6*z,y-.22*z,0));g.rotate(.46);g.scale(1,.74)
 const haze=g.createRadialGradient(0,0,7,0,0,54)
 haze.addColorStop(0,'rgba(41,14,1,.48)');haze.addColorStop(.65,'rgba(51,22,6,.32)');haze.addColorStop(1,'rgba(49,19,5,0)')
 g.fillStyle=haze;g.fillRect(-56,-56,112,112);g.restore()
}
