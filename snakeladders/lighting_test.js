// A raised actor loses contact occlusion. The sun side must face the same
// direction in software-rendered costumes, ladders and the cobra.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=f=>fs.readFileSync(f+'.js','utf8')
const fn=(file,name)=>vm.runInNewContext('('+src(file).split('function '+name+'(')[1]?.replace(/^/,'function '+name+'(').split('\n}')[0]+'\n})')
const contact=fn('scene','groundOcclusion')
assert.equal(contact(0),1)
assert.equal(contact(1),0)
assert.ok(contact(.12)>contact(.3))
const shade=fn('renderer','shadeFace')
function lighting(y){
 const v=[0,0,0,0,0,1.25,0,0,0,1,0,1.25,0,0,0,0,1,1.25-y]
 return shade(v,0,6,12,[125,125,125]) & 255
}
assert.ok(lighting(1)>lighting(-1))
console.log('PASS: ground falloff and sun direction')
