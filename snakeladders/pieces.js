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
