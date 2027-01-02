const assert=require('node:assert/strict'),fs=require('fs')
const W=1080,H=960,limit=x=>Math.max(0,Math.min(1,x))
eval(fs.readFileSync('scene.js','utf8').split('// Camera math')[1].split('// End math')[0]+`
for(const size of [W,H])for(const mag of [1.02,1.5,2])for(const x of [-10,0,size/2,size,size+10]){
 const d=pan(x,size,mag)
 assert(Math.abs(d)<=50*(mag-1)+1e-6)
 if(x===size/2)assert.equal(d,0)
}
console.log('Camera crop stays inside the stage')
`)
