const fs=require('fs'),assert=require('node:assert/strict')
const model=JSON.parse(require('zlib').gunzipSync(fs.readFileSync('rig.gz')))
const M=new Float32Array(192),split=16
const src=n=>fs.readFileSync(n+'.js','utf8')
const section=(n,a,b)=>src(n).split(a)[1].split(b)[0]
const state={active:0,players:[{square:83}],config:{snakes:[[84,40]]}}
const characterScale=()=>1
eval('function sample('+section('renderer','function sample(','function shadeFace')+
 'function refinePose'+src('characters').split('function refinePose')[1]+'\n'+src('cobra').split('// Packed')[0]+
 'let pos=83,route=state.config.snakes[0],action="strike",u=0;const mix='+section('scene',',mix=','let focusX')+
 'function location3('+section('scene','function location3(','// Occlusion')+`
let checks=0
for(let i=0;i<=90;i++){
 sample(1+i,0,split);contactPose(1+i,0)
 for(const side of [-1,1])for(const hand of [true,false]){
  const step=Math.floor(i/9)
  if((step%2===0)===(hand?side===-1:side===1))continue
  const pt=anchor(hand?(side<0?6:8):(side<0?14:15),hand?0:.025,side*(hand?.23:.1),hand?.78:0)
  const n=((pt[0]-.5)*-3.04+(pt[1]-.5)*2.77)*12/(3.04**2+2.77**2)
  assert(Math.abs(n-Math.round(n))<.001)
  assert(Math.abs(pt[2]-(hand?.133:.125)-Math.round(n)*.011)<.001)
  checks++
 }
}
for(pos of [83,84]){
 u=.55;const p=snakePose(0,1000),a=actorPose(0,u,[p])
 const f=fangOffset(p.jaw,p.pitch,p.size)
 const chest=anchor(1,0,.13,1.31)
 for(let j=0;j<3;j++)assert(Math.abs(p.target[j]+f[j]-chest[j]-a[2][j])<.001)
 let prev
 for(let i=0;i<=100;i++){
  const [frame,,o]=actorPose(0,i/100,[p],"swallow");sample(frame,0,split);contactPose(frame,0,o[3]);for(const b of [14,15])assert(anchor(b,0,b===14?-.1:.1,0)[2]+o[2]>=0)
  const pt=actorPose(0,i/100,[p],'swallow')[2].slice(4)
  if(prev)assert(Math.hypot(pt[0]-prev[0],pt[1]-prev[1])<.21)
  prev=pt
 }
 assert(Math.hypot(prev[0]+4.5,prev[1]+1.5)<.001)
}
console.log(checks,'planted contacts, two fang targets and slide endpoints passed')
`)
