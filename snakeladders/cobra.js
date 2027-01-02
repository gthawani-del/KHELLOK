// All lengths are board squares. Axes in the neck frame are right, back, up.
const TAU=Math.PI*2
let relocation=null
const blend3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const lacquer=[[96,63,36],[75,69,42],[112,70,38],[70,53,39]]
// Midpoint between the two fang tips, using the same hinge as the head mesh.
function fangOffset(jaw,pitch,size){
 const a=-.36*.93*Math.max(0,jaw-.026),c=Math.cos(a),s=Math.sin(a)
 const y=1.12*(-.356*c+.116*jaw*s),z=1.34*(-.356*s-.116*jaw*c)
 return [0,size*(y*Math.cos(pitch)+z*Math.sin(pitch)),size*(z*Math.cos(pitch)-y*Math.sin(pitch))]
}
function snakePose(k,now){
 const pair=state.config.snakes[k],head=pair[0],tail=pair[1]
 const moving=action==='roam'&&relocation.index===k
 const A=location3(tail),B=moving?blend3(location3(head),location3(relocation.to),ease(u)):location3(head)
 const phase=now*(.00165+k*.00011)+k*1.77
 const strike=action==='strike'&&route===pair,swallow=action==='swallow'&&route===pair
 const distance=Math.min(...state.players.map((p,i)=>Math.abs(head-(i===state.active?pos:p.square))))
 const alert=strike?1:swallow?1-ease(limit(u*3)):limit((4-distance)/2)
 const pulse=(a,b,c,d)=>ease(limit((u-a)/(b-a)))*(1-ease(limit((u-c)/(d-c))))
 const lunge=strike?pulse(.28,.55,.66,1):0
 const coil=strike?pulse(0,.25,.25,.5):0
 const jaw=strike?pulse(.04,.39,.51,.65):.005+.006*alert*(1+Math.sin(phase))
 const size=.87+.11*limit(Math.hypot(A[0]-B[0],A[1]-B[1])/5)
 const victim=action==="walk"?blend3(location3(origin),location3(target),ease(u)):location3(pos)
 const home=n=>n===97?1.02:n===84?-.14:.12
 const shift=moving?mix(home(head),home(relocation.to),ease(u)):home(head)
 // The planted coils support a slower neck sway and a short recoil.
 const breath=Math.sin(phase*.88+.25*Math.sin(phase*.46))
 const sway=.115*Math.sin(phase)+.043*Math.sin(phase*1.69)
 const recoil=strike?pulse(.64,.84,.85,1):0
 const pivot=[B[0]+shift+sway,B[1]+(head>90?.24:.66)+.18*coil+.085*recoil,1.24+.16*alert+.052*breath+.13*coil-.05*recoil]

 const track=(strike||swallow?0:alert)*limit(Math.abs(victim[0]-B[0])*2)*limit(2-Math.abs(pos-head)*.5)
 const yaw=(mix((k%2?1:-1)*.61,Math.sign(victim[0]-B[0])*.72,track)+.105*Math.sin(phase*.73+.55))*(1-lunge)
 const pitch=.686+.037*Math.cos(phase*.8)-.476*lunge
 let aim=pivot
 if(lunge){
  const frame=169+23*limit(u*2)
  sample(frame,0,split);refinePose(frame)
  const chest=anchor(1,0,.13,1.31)
  const tip=fangOffset(jaw,pitch,size)
  aim=blend3(pivot,[victim[0]+1.6+chest[0],victim[1]-3.32+chest[1]-tip[1],
   victim[2]+characterScale(state.active)*chest[2]-tip[2]],lunge)
 }
 const base=[B[0]+shift+.12,B[1]+(head>90?-.59:-.17),.55]
 const dx=base[0]-A[0],dy=base[1]-A[1],len=Math.hypot(dx,dy)||1
 function body(t){
  const bend=ease(limit((t-.68)/.32))
  const arc=Math.sin(Math.PI*t)*Math.sin(4.65*Math.PI*t+.46*k)*Math.min(.54,.15*len)
  const radius=size*(.005+.176*Math.sin(Math.PI*.69*t)**.79)
  const point=[A[0]+dx*t-arc*dy/len,
   A[1]+dy*t+arc*dx/len,radius+bend*(base[2]-radius),radius]
  const blend=ease(limit((t-.84)/.16)),rise=.055-(1-t)*1.9
  for(let i=0;i<3;i++)point[i]=mix(point[i],base[i]+([-.12,.83,.8][i])*rise,blend)
  return point
 }
 return {k,A,B,head,phase,body,base,target:aim,yaw,pitch,alert,coil,lunge,jaw,size}
}

// Packed rest meshes and three UV atlases from bake.py.
let hoodRest,headRest,maps
async function loadCobra(){
 const response=await fetch('sculpt.gz')
 const raw=await response.arrayBuffer()
 const bytes=new Uint8Array(raw)[0]===31?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw
 const n=73*81*3,m=49*49*3
 hoodRest=new Int16Array(bytes,0,n)
 headRest=new Int16Array(bytes,n*2,m)
 maps=new Uint8Array(bytes,2*(n+m))
 if(maps.length!==256*256*8*3)throw Error('Invalid cobra bake')
 finishScales(maps)
}
// Bake small overlapping keratin plates into the existing UVs once at load.
// U wraps around the animal, so the seam must repeat over an integer cell count.
function finishScales(atlas){
 const byte=x=>Math.max(0,Math.min(255,Math.round(x)))
 for(let part=0;part<3;part++)for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=8*(65536*part+256*y+x)
  const row=y*[32,36,16][part]/256
  const col=x*[24,38,20][part]/256+.5*(Math.floor(row)&1)
  const u=col-Math.floor(col)-.5,v=row-Math.floor(row)
  const curve=v-.63*u*u
  const seam=curve-Math.floor(curve)
  const hash=(Math.imul((Math.floor(col)+43*Math.floor(row)+71*part),2654435761)>>>24)/255
  const width=part===2?.085:.13
  const groove=Math.max(0,1-Math.min(seam,1-seam)/width)
  const lip=Math.max(0,1-Math.abs(seam-.18)*9)
  const relief=(part===1&&atlas[i+1]>124?.52:1)
  const tone=.96+.13*(hash-.5)+relief*(.18*lip-.34*groove)
  atlas[i]=byte(atlas[i]*tone*1.035)
  atlas[i+1]=byte(atlas[i+1]*tone)
  atlas[i+2]=byte(atlas[i+2]*tone*.94)
  atlas[i+3]=byte(atlas[i+3]+relief*u*(24+28*groove))
  atlas[i+4]=byte(atlas[i+4]+relief*(lip*14-groove*22))
  atlas[i+5]=Math.max(68,byte(atlas[i+5]+36*groove-18*lip+16*(hash-.5)))
  atlas[i+6]=byte(atlas[i+6]*(1-.17*groove))
 }
}
let nearCull=false
const basis=new Float32Array(12*18000)
const snakeBuf=new Float32Array(12*18000)
function snakeFace(a,b,c,skin){
 const o=snakeBuf,x=o[a],y=o[a+1],ax=o[b]-x,ay=o[b+1]-y,bx=o[c]-x,by=o[c+1]-y
 const D=ax*by-ay*bx
 if(Math.abs(D)<.02||nearCull&&(skin===2&&D<0||skin===3&&D>0))return
 const left=Math.max(0,Math.ceil(Math.min(x,o[b],o[c]))),right=Math.min(W-1,Math.floor(Math.max(x,o[b],o[c])))
 const top=Math.max(0,Math.ceil(Math.min(y,o[b+1],o[c+1]))),bottom=Math.min(H-1,Math.floor(Math.max(y,o[b+1],o[c+1])))
 if(left>right||top>bottom)return
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
  const e=((i-x)*by-(j-y)*bx)/D,f=(ax*(j-y)-ay*(i-x))/D,g=1-e-f
  if(e<0||f<0||g<0)continue
  const z=g*o[a+2]+e*o[b+2]+f*o[c+2],at=j*W+i
  if(z>=depth[at])continue
  depth[at]=z
  let r,gg,bb
  if(skin>=1){
   const U=g*o[a+9]+e*o[b+9]+f*o[c+9],V=g*o[a+10]+e*o[b+10]+f*o[c+10]
   const tex=8*((skin-1)*65536+((Math.floor(V*256)&255)<<8)+(Math.floor(U*256)&255))
   const du=(maps[tex+3]-128)/127,dv=(maps[tex+4]-128)/127
   const rough=maps[tex+5]/255,ao=maps[tex+6]/255
   // Deformed tangent frame, warm key and cool skylight.
   let nx=g*o[a+6]+e*o[b+6]+f*o[c+6]+du*basis[a]+dv*basis[a+3]
   let ny=g*o[a+7]+e*o[b+7]+f*o[c+7]+du*basis[a+1]+dv*basis[a+4]
   let nz=g*o[a+8]+e*o[b+8]+f*o[c+8]+du*basis[a+2]+dv*basis[a+5]
   const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-8)
   nx*=inv;ny*=inv;nz*=inv
   const nl=Math.max(0,.65*nx+.28*ny+.706*nz),nv=Math.max(.06,model.camera.eye ? .831*nx-.519*ny+.20*nz:.04*nx-.39*ny+.92*nz)
   const nh=Math.min(1,Math.max(0,model.camera.eye ? .846*nx-.137*ny+.516*nz:.371*nx-.064*ny+.926*nz))
   const rim=Math.max(0,-.83*nx-.29*ny+.46*nz)
   const occ=(g*o[a+11]+e*o[b+11]+f*o[c+11])*ao
   const diffuse=occ*(.43+1.14*nl+.37*rim)
   const bounce=occ*Math.max(0,.38-nz)
   // GGX distribution with Smith-Schlick masking and dielectric Fresnel.
   const a2=rough*rough*rough*rough,k=(rough+1)**2/8,d=1+nh*nh*(a2-1)
   const vis=nl/((nv*(1-k)+k)*(nl*(1-k)+k))
   const F=.044
   const r4=rim*rim*rim*rim,h3=nh*nh*nh
   // Warm sun plus a cool strip of sky reflected along the curved scales.
   const spec=occ*(Math.min(91,510*F*a2*vis/(4*Math.PI*d*d))+23*r4*r4*rim+11*h3*h3)
   const sky=Math.max(0,.045*nx-.16*ny+.986*nz)
   const s2=sky*sky,s4=s2*s2,s8=s4*s4,s16=s8*s8
   // Grazing scales reflect a wider sky band than face-on scales.
   const edge=1-nv,edge2=edge*edge
   const sheen=occ*(1-rough)*(48*s16*s16+23*s4+54*edge2*edge2*(.5+.5*nz))
   r=maps[tex]*(diffuse+.18*bounce)+spec+sheen*.99
   gg=maps[tex+1]*(diffuse*.965+.10*bounce)+spec*.94+sheen*.87
   bb=maps[tex+2]*(diffuse*.90+.06*bounce)+spec*.72+sheen*.69
  }else{
   const spec=g*o[a+11]+e*o[b+11]+f*o[c+11]
   r=g*o[a+6]+e*o[b+6]+f*o[c+6]+spec
   gg=g*o[a+7]+e*o[b+7]+f*o[c+7]+spec
   bb=g*o[a+8]+e*o[b+8]+f*o[c+8]+spec
  }
  rgba[at]=0xff000000|Math.min(255,r)|Math.min(255,gg)<<8|Math.min(255,bb)<<16
 }
}
function cobra(p,part="full"){
 const {phase,body,base,target:T,size:S,jaw,alert,coil,lunge,yaw,pitch,k}=p
 const o=snakeBuf,hide=lacquer[k%4],dark=[28,19,14],belly=[222,172,101],bone=[249,222,158]
 const near=!!model.camera.eye||zoom&&Math.abs(540+540*model.camera[0]*T[0]/24-focusX)<470
 nearCull=near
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
   const inv=((model.camera.eye ? .831*nx-.519*ny+.20*nz:nx*.04-ny*.39+nz*.92)<0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-15)
   nx*=inv;ny*=inv;nz*=inv
   if(amount>=1){
    const du=1/(Math.sqrt(r*r+s*s+t*t)||1),dv=1/(Math.sqrt(x*x+y*y+z*z)||1)
    basis[a]=r*du;basis[a+1]=s*du;basis[a+2]=t*du
    basis[a+3]=x*dv;basis[a+4]=y*dv;basis[a+5]=z*dv
    o[a+6]=nx;o[a+7]=ny;o[a+8]=nz
   }else{
   const key=Math.max(0,.65*nx+.28*ny+.706*nz),rim=Math.max(0,-.83*nx-.29*ny+.46*nz)
   const spec=Math.max(0,.371*nx-.064*ny+.926*nz)
   const light=gloss<0?1:.36+.93*key+.32*rim+.12*Math.max(0,-nz)
   o[a+6]*=light;o[a+7]*=light*.97;o[a+8]*=light*.92
   const s2=spec*spec,s4=s2*s2,s8=s4*s4,s16=s8*s8,r3=rim*rim*rim,r6=r3*r3,k2=key*key
   o[a+11]=gloss<0?0:gloss*(126*s16*s16+36*s2*s4+67*r6*r6+12*k2*k2)
   }
   if(i&&j){const l=a-stride;snakeFace(l-12,l,a,amount);snakeFace(l-12,a,a-12,amount)}
  }
 }
 function put(x,y,z,color,U=0,V=0,v=1){
  vertex(o,cursor,x,y,z)
  bounds(o,cursor)
  o[cursor+6]=color[0]*v;o[cursor+7]=color[1]*v;o[cursor+8]=color[2]*v
  o[cursor+11]=v;o[cursor+9]=U;o[cursor+10]=V
 }
 let P,R,ca,sa,ct,st,L=0
 if(part!=="head")surface(near?104:72,sides,1,0,(t,f)=>{
  if(!f){
   const a=body(Math.max(0,t-.004)),b=body(Math.min(1,t+.004)),last=P
   P=body(t);R=P[3]
   if(last)L+=Math.hypot(P[0]-last[0],P[1]-last[1],P[2]-last[2])
   const theta=Math.atan2(b[1]-a[1],b[0]-a[0]),tilt=Math.atan2(b[2]-a[2],Math.hypot(b[0]-a[0],b[1]-a[1]))
   ca=Math.cos(theta);sa=Math.sin(theta);ct=Math.cos(tilt);st=Math.sin(tilt)
  }
  const th=TAU*f,h=R*Math.sin(th),w=R*Math.cos(th)
  put(P[0]-sa*w-ca*h*st,P[1]+ca*w-sa*h*st,P[2]+ct*h,
   hide,f,L*.56,(.67+.33*Math.max(0,Math.sin(th)))*(1-k*.028))
 })
 if(part==="body")return
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw)
 function local(x,y,z,col,U,V,value){
  x*=1.13;y*=1.12;z*=1.34
  const b=x*sy+y*cy
  put(T[0]+S*(x*cy-y*sy),T[1]+S*(b*cp+z*sp),T[2]+S*(z*cp-b*sp),col,U,V,value)
 }
 // Folded ribs widen towards the skull. The pale ventral scutes and
 // dark ocelli follow the surface rather than being screen-space decals.
 const width=.43+.145*alert+.026*Math.sin(phase*.88-.35)+.045*jaw
 // Shared row terms stay constant around each hood ring.
 let widthScale,breathDepth,drift,bow,shade
 surface(near?72:36,near?80:40,2,0,(t,f)=>{
  const at=3*(Math.round(t*72)*81+Math.round(f*80))
  if(!f){
   bow=Math.sin(Math.PI*t)
   widthScale=(1+(width/.52-1)*bow)*(1+.084*bow-.037*Math.sin(TAU*t))
   breathDepth=.011*Math.sin(phase*.88-.5)
   drift=(.053*Math.sin(t*Math.PI+phase*.64-.24*(1-t))+.08*lunge-.062*coil)*bow
   shade=(1-.71*ease(limit((t-.67)/.29))*(1-jaw*.56))*(.78+.22*ease(limit(t/.32)))
  }
  const x=hoodRest[at]/16000*widthScale
  const d=hoodRest[at+1]/16000+breathDepth*Math.sin(f*TAU)
  // Roll the flared ribs towards the gaze. Fold the outer edges back.
  const m=d-.084+.028*(1-t)-.45*x*sy*t+.15*x*bow
  const xx=mix(base[0],T[0],t)+S*(x+drift)+sy*.16*t*t
  const yy=mix(base[1],T[1],t)-m*.72+.17*bow+.155*t*t*t
  const zz=mix(base[2],T[2],t)+m*.82-.105*bow
  put(xx,yy,zz,hide,f,t,shade)
 })
 // Head and jaw rotate about a shared hinge at the back of the mouth.
 function joint(x,y,z,angle,col,U,V,value){
  const c=Math.cos(angle),s=Math.sin(angle)
  local(x,y*c-z*s,y*s+z*c,col,U,V,value)
 }
 const open=Math.max(0,jaw-.026)*.93,upper=-open*.36,lower=open*.75
 surface(near?48:24,near?48:24,3,0,(t,f)=>{
  const at=3*(Math.round(t*48)*49+Math.round(f*48))
  joint(headRest[at]/16000,headRest[at+1]/16000,headRest[at+2]/16000,upper,hide,f,t)
 })
 surface(32,36,0,.26,(t,f)=>{
  const at=3*(Math.round(t*48)*49+Math.round(f*48))
  joint(headRest[at]/17500,headRest[at+1]/16800,-headRest[at+2]/28500,lower,Math.sin(f*TAU)<0?[126,47,39]:[224,182,112],0,0,
    Math.sin(f*TAU)<0?.41+.50*t+.17*Math.cos(4*TAU*f):.81+.11*Math.cos(18*TAU*t+.9*Math.cos(TAU*f))+.065*Math.cos(10*TAU*f))
 })
 function oval(x,y,z,rx,ry,rz,col,shine=.6,angle=upper){
  surface(8,14,0,shine,(t,f)=>{
   const a=(t-.5)*Math.PI,b=TAU*f
   joint(x+rx*Math.cos(a)*Math.cos(b),y+ry*Math.cos(a)*Math.sin(b),z+rz*Math.sin(a),angle,col)
  })
 }
 const ink=[9,7,6]
 for(const side of [-1,1]){
  // Lateral cornea, dark round pupil and reflected catchlight.
  const x=side*.169
  oval(x-side*.01,-.253,.092,.048,.062,.031,[86,51,23],.22)
  oval(x,-.258,.070,.041,.046,.038,dark)
  oval(x+side*.011,-.269,.080,.034,.037,.032,[210,139,52],.32)
  oval(x+side*.021,-.280,.086,.022,.025,.023,ink,.48)
  oval(x+side*.034,-.292,.101,.006,.007,.006,[255,247,225],-1)
  oval(side*.108,-.435,.059,.021,.024,.012,[48,30,19])
  oval(side*.113,-.443,.066,.010,.015,.008,ink)
  if(jaw>.11)surface(10,9,0,.45,(t,f)=>{
   const r=.017*(1-t**1.3)
   joint(side*(.103-.009*t)+r*Math.cos(f*TAU),-.391-.044*Math.sin(Math.PI*t)+.035*t+r*Math.sin(f*TAU),-.116*t*jaw,upper,bone)
  })
 }
 // Recessed throat and flexible skin between the two jaw hinges.
 if(jaw>.08){
  // The oral cavity is closed behind the fangs. Stretch the commissures
  // with both hinges, keeping the shaded centre behind the inner cheeks.
  surface(12,22,0,.09,(t,f)=>{
   const edge=2*f-1,side=edge*edge
   const depth=.235+.025*side-.029*Math.sin(Math.PI*t)*(1-side)
   const fold=.07*Math.sin(21*edge+3*t)*side
   const shade=.32+.39*side+.22*t+fold
   joint(edge*(.178-.019*t),-depth,.012*(1-2*t),mix(upper,lower,t),[104,31,32],0,0,shade)
  },false)
  // Palatal ridges and moist inner jaw margin follow their respective hinges.
  for(const side of [-1,1]){
   surface(13,7,0,.24,(t,f)=>{
    const w=.008+.006*Math.sin(Math.PI*t),a=TAU*f
    joint(side*(.174-.063*t)+w*Math.cos(a),-.12-.31*t,.005+w*Math.sin(a),lower,[149,69,57])
   })
   oval(side*.066,-.216,-.007,.043,.152,.023,[118,49,43],.21,upper)
  }
  oval(0,-.043,-.028,.158,.097,.076,[77,24,24],.13,0)
  for(const side of [-1,1])surface(9,8,.12,.34,(t,f)=>{
   joint(side*(.156+.045*f),-.258*f,0,mix(upper,lower,t),[123,57,48],t*3,f*2)
  },false)
 }
 const sample=(phase*1.38+.32*Math.sin(phase))%TAU
 const flick=ease(limit(sample/.29))*ease(limit((1.84-sample)/.44))*(.82+.18*Math.sin(sample*9))*(1-limit(4*jaw))
 if(flick>.015){
  for(const side of [-1,1])surface(18,6,0,.75,(t,f)=>{
   const r=.012*(1-t*.91)
   local(side*(.09+.036*Math.sin(sample*13))*limit((t-.56)/.44)**1.4+r*Math.cos(TAU*f),-.506-.52*t*flick,-.014+(.059*Math.sin(t*6+phase*9)-.046)*t+r*Math.sin(TAU*f),[75,14,23])
  })
 }
}
function castShadow(p,bodyOnly=false){
 if(bodyOnly){
 g.save()
 g.lineCap='round';g.lineJoin='round'
 // Filled tapered ribbons avoid overlapping stamps at the bends.
 const points=Array.from({length:61},(_,i)=>p.body(i/60))
 for(const [offset,width,alpha] of [[1,1.65,.048],[1,1.36,.092],[1,1.13,.16],[.38,1.19,.19],[.12,1.07,.36],[.05,.91,.38]]){
  // Projected contact contracts as the body lifts into the hood.
  const line=points.map(([x,y,z,r])=>{
   const weight=offset===1?1:1-ease(limit((z-r)/.23))
   return [...project(x-.59*z*offset,y-.24*z*offset,0),r*82*width*weight]
  })
  g.beginPath()
  for(const side of [1,-1])for(let j=0;j<=60;j++){
   const i=side>0?j:60-j,a=line[Math.max(0,i-1)],b=line[Math.min(60,i+1)]
   const dx=b[0]-a[0],dy=b[1]-a[1],q=side*line[i][2]/(Math.hypot(dx,dy)||1)
   g.lineTo(line[i][0]-dy*q,line[i][1]+dx*q)
  }
  g.closePath()
  const shade=g.createLinearGradient(...line[0].slice(0,2),...line[60].slice(0,2))
  shade.addColorStop(0,'rgba(38,16,4,'+alpha+')')
  shade.addColorStop(.69,'rgba(38,16,4,'+alpha+')')
  shade.addColorStop(1,'rgba(38,16,4,0)')
  g.fillStyle=shade;g.fill()
 }
 g.restore();return
 }
 g.save()
 const [x,y,z]=p.target
 const mid=project((p.base[0]+x)*.5-.47*z,(p.base[1]+y)*.5-.18*z,0)
 const neckShade=g.createRadialGradient(...mid,0,...mid,46)
 neckShade.addColorStop(0,'rgba(44,17,3,.32)')
 neckShade.addColorStop(1,'rgba(44,17,3,0)')
 g.fillStyle=neckShade;g.fillRect(mid[0]-46,mid[1]-46,92,92)
 g.translate(...project(x-.6*z,y-.22*z,0));g.rotate(.46-.50*p.yaw);g.scale(.9+.1*p.alert,.64+.13*p.lunge)
 const haze=g.createRadialGradient(0,0,7,0,0,54)
 haze.addColorStop(0,'rgba(41,14,1,.48)');haze.addColorStop(.65,'rgba(51,22,6,.32)');haze.addColorStop(1,'rgba(49,19,5,0)')
 g.fillStyle=haze;g.fillRect(-56,-56,112,112);g.restore()
}

