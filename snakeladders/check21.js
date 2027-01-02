const fs=require('fs'),assert=require('node:assert/strict')
const model=JSON.parse(require('zlib').gunzipSync(fs.readFileSync('rig.gz')))
const state={config:{}}
eval(['pieces','characters'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
const [v,f,p]=costume(0)[0]
assert(p.length>=23)
for(let j=0;j<f.length;j+=4){
 for(let i=0;i<3;i++)assert(f[j+i]%6===0&&f[j+i]<v.length)
 assert(p[f[j+3]])
}
const M=Float32Array.from(model.poses[56],n=>n/10000),prev=M.slice()
shapeHead(M)
assert.deepEqual(prev.slice(0,24),M.slice(0,24))
assert.deepEqual(prev.slice(36),M.slice(36))
assert.notDeepEqual(prev,M)
for(let i=26;i<=34;i+=4)assert(Math.abs(1.46*(M[i]-prev[i])+M[i+1]-prev[i+1])<1e-5)
console.log('Neck pivot and geometry passed',v.length/6,'vertices')
`)
