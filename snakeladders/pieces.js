// Each pawn uses a separate cloth palette. Keep skin, steel, eyes and hair unchanged.
const house=['#d42a35','#1876d9','#f6a620','#119266']
const liveries=['Warrior','Shield guard','Royal guard']
const dye=i=>state.config.dyes?.[i]||house[i]
const kit=i=>state.config.kits?.[i]??i%3
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
const tint=(a,t)=>a.map(x=>Math.min(255,x*t))
function wardrobe(i){
 const c=rgb(dye(i)),p=model.parts[0][2].slice()
 p[0]=c;p[1]=tint(c,.65);p[2]=tint(c,1.23)
 if(kit(i)===1){p[3]=[211,227,231];p[4]=[150,169,192]}
 return p
}
// Revolved shield with brass bosses, jewelled bands and turban ornament.
function ornament(bone,rings,palette){
 const v=[],f=[],steps=18
 rings.forEach(([x,y,z,ry,rz,material],j)=>{
  for(let k=0;k<steps;k++){
   const a=2*Math.PI*k/steps
   v.push(x,y+ry*Math.cos(a),z+rz*Math.sin(a),bone*12,bone*12,0)
   if(j){
    const l=6*((j-1)*steps+k),r=6*((j-1)*steps+(k+1)%steps),d=6*steps
    f.push(l,l+d,r,material,r,l+d,r+d,material)
   }
  }
 })
 return [v,f,palette,new Float32Array(v.length)]
}
function regalia(){
 const p=[[62,34,20],[248,184,75],[35,41,46],[238,218,146],[20,155,124]],items=[]
 const disc=(x,y,z,r)=>ornament(1,[[x+.04,y,z,0,0,0],[x+.03,y,z,r,r,0],[x,y,z,r,r,1],[x-.008,y,z,r*.91,r*.91,1],[x-.03,y,z,r*.78,r*.78,2],[x-.06,y,z,r*.33,r*.33,2],[x-.07,y,z,r*.26,r*.26,1],[x-.09,y,z,0,0,3]],p)
 items.push(disc(-.248,0,1.18,.333))
 for(const y of [-.104,.104])for(const z of [1.08,1.28])items.push(disc(-.30,y,z,.037))
 const plume=ornament(2,[[.045,0,2.04,0,0,3],[.07,0,2.04,.044,.148,3],[.084,0,2.04,.032,.13,1],[.094,0,2.04,0,0,3]],p)
 return [[],items,items.concat([plume])]
}
const spine=
[[-4.64, -1.46, 0.006], [-4.581, -1.241, 0.023], [-4.484, -1.038, 0.039], [-4.316, -0.886, 0.049], [-4.129, -0.758, 0.057], [-3.952, -0.616, 0.065], [-3.851, -0.416, 0.075], [-3.861, -0.19, 0.084], [-3.919, 0.029, 0.094], [-3.991, 0.244, 0.103], [-4.039, 0.466, 0.113], [-4.017, 0.691, 0.124], [-3.921, 0.896, 0.133], [-3.775, 1.069, 0.138], [-3.6, 1.213, 0.141], [-3.419, 1.351, 0.143], [-3.252, 1.505, 0.145], [-3.136, 1.699, 0.148], [-3.118, 1.924, 0.151], [-3.171, 2.144, 0.153], [-3.256, 2.354, 0.156], [-3.333, 2.568, 0.158], [-3.342, 2.847, 0.158], [-3.192, 3.203, 0.156], [-2.844, 3.507, 0.152], [-2.445, 3.743, 0.149], [-2.041, 3.89, 0.145], [-1.665, 3.924, 0.142], [-1.367, 3.947, 0.138], [-1.226, 4.061, 0.215]]
const angleOf=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
function ladderMap(pair){
 const A=location3(pair[0]),B=location3(pair[1])
 const theta=angleOf(A,B)-Math.atan2(2.77,-3.04),c=Math.cos(theta),s=Math.sin(theta)
 const scale=Math.hypot(B[0]-A[0],B[1]-A[1])/Math.hypot(3.04,2.77)
 return (x,y,z,person=false)=>{
  const t=((x-.5)*-3.04+(y-.5)*2.77)/(3.04**2+2.77**2)
  const k=person?1:Math.min(1,.62+.38*scale)
  return [mix(A[0],B[0],t)+k*(c*(x-.5+3.04*t)-s*(y-.5-2.77*t)),mix(A[1],B[1],t)+k*(s*(x-.5+3.04*t)+c*(y-.5-2.77*t)),z]
 }
}
function spineAt(t){
 const a=limit(t)*28.9999,i=Math.floor(a)
 return spine[i].map((x,j)=>mix(x,spine[i+1][j],a-i))
}
function snakeMap(pair){
 const A=location3(pair[1]),B=location3(pair[0]),dx=B[0]-A[0],dy=B[1]-A[1],len=Math.hypot(dx,dy)
 const size=Math.min(1,.67+.058*len)
 const line=t=>{
  const wave=Math.min(.30,len*.09)*Math.sin(t*Math.PI*3)
  return [A[0]+t*(dx+(pair[0]===97?1.21:.3)*size)-wave*dy/len,A[1]+t*(dy+(pair[0]===97?.28:.42)*size)+wave*dx/len]
 }
 // Rest-space arc coordinates keep the scale pattern aligned when fitting the spine.
 function fit(x,y,z,t){
  if(pair[0]===84)return [x,y,z]
  let i=Math.min(28,Math.floor(t*29))
  const a=spine[i],b=spine[i+1],p=line(t),q=line(Math.min(1,t+.012))
  const theta=(angleOf(p,q)-angleOf(a,b))*(1-ease(limit((t-.82)/.17)))
  const c=Math.cos(theta),s=Math.sin(theta),ref=spineAt(t)
  return [p[0]+size*(c*(x-ref[0])-s*(y-ref[1])),p[1]+size*(s*(x-ref[0])+c*(y-ref[1])),z*size]
 }
 return {fit,size,line}
}
function nearest(x,y){
 let best=Infinity,t=0
 for(let i=0;i<29;i++){
  const [a,b]=spine[i],dx=spine[i+1][0]-a,dy=spine[i+1][1]-b
  const f=limit(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy))
  const d=(x-a-f*dx)**2+(y-b-f*dy)**2
  if(d<best){best=d;t=(i+f)/29}
 }
 return t
}
