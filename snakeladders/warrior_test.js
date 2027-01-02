const assert=require('node:assert/strict'),fs=require('fs')
const model=JSON.parse(require('zlib').gunzipSync(fs.readFileSync('rig.gz')))
const state={config:{}}
eval(['pieces','characters'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let who=0;who<3;who++)for(let finish=0;finish<4;finish++){
 state.config={characters:[who],skins:[finish]}
 const [v,f,p]=costume(0)[0]
 assert(p.length>=15)
 assert(v.every(Number.isFinite))
 for(let j=3;j<v.length;j+=6)assert(v[j]>=0&&v[j]<192)
 for(let j=3;j<f.length;j+=4)assert(p[f[j]])
}
const M=new Float32Array(192)
function reset(){M.fill(0);for(let i=0;i<M.length;i+=12)M[i]=M[i+5]=M[i+10]=1}
reset();const base=M.slice()
for(const frame of [143,169,192]){refinePose(frame);assert.deepEqual(M,base)}
refinePose(149);assert.notDeepEqual(M,base);assert.deepEqual(M.slice(120),base.slice(120))
console.log('12 looks and motion boundaries passed')
`)
