const assert=require('node:assert/strict'),fs=require('fs')
const W=1080,H=960,zoom=3,focusX=0,focusY=0,model={}
const src=fs.readFileSync('renderer.js','utf8')
eval(src.slice(src.indexOf('function vertex('),src.indexOf('function mesh('))+
fs.readFileSync('scene.js','utf8').split('// Camera math')[1].split('// End math')[0]+`
for(const climb of [true,false])for(let a=0;a<6;a+=.2){
 const c=courtCamera([1,2,0],[1+Math.cos(a),2+Math.sin(a),0],climb)
 model.camera=c
 for(const v of [c.right,c.up,c.eye])assert(Math.abs(Math.hypot(...v)-1)<.001)
 const o=[]
 vertex(o,0,...c.center)
 assert.deepEqual(o.slice(0,2),[540,480])
 for(const [i,v] of [c.right,c.up,c.eye].entries()){
  vertex(o,0,...c.center.map((x,j)=>x+v[j]))
  assert(Math.abs(o[0]-540-(i===0?c.scale:0))<.01)
  assert(Math.abs(o[1]-480+(i===1?c.scale:0))<.01)
  assert(Math.abs(o[2]-20+(i===2?1:0))<.01)
 }
}
console.log('Court camera projection and depth passed')
`)
