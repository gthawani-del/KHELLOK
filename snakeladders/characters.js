// Costume geometry is built once per look, in the existing rig's rest coordinates.
// The seat number, shape, clothing dye and material finish are independent.
const characterNames=['Rajput','Sentinel','Maharaja']
const skinNames=['Silk','Obsidian','Ivory','Temple Gold']
const characterId=i=>state.config.characters?.[i]??0
const finishId=i=>state.config.skins?.[i]??0
function characterScale(i){return [1,1.045,1.02][characterId(i)]}

const lookCache=[]
function characterPalette(i){return lookFor(i).palette}
function costume(i){return lookFor(i).parts}
function lookFor(i){
 const who=characterId(i),finish=finishId(i)
 const key=[who,finish,kit(i),dye(i)].join('/')
 if(lookCache[i]?.key===key)return lookCache[i]
 const p=wardrobe(i),cloth=p[0]
 // Preserve the main wrap and sash colour even when materials change.
 if(finish===1){
  p[0]=tint(cloth,.68);p[1]=[18,21,32];p[2]=cloth
  p[3]=[181,197,210];p[4]=[80,104,129];p[8]=[69,82,106];p[9]=[36,29,32];p[13]=[25,30,41]
 }else if(finish===2){
  p[0]=cloth.map(v=>Math.round(159+v*.36));p[1]=cloth;p[2]=[255,244,218]
  p[3]=[238,185,89];p[4]=[198,135,69];p[8]=[255,250,228];p[13]=cloth
 }else if(finish===3){
  p[0]=[231,154,44];p[1]=cloth;p[2]=[255,218,114]
  p[3]=[255,237,162];p[4]=[190,107,29];p[8]=[255,205,96];p[13]=cloth
 }
 if(who===2){p[6]=[121,108,88];p[16]=[164,151,128]}
 const steel=[[54,68,87],[33,41,55],[206,203,186],[181,112,40]][finish]
 const materials=[cloth,p[1],p[3],p[4],steel,tint(steel,1.46),p[6],[27,136,112],[32,57,93],p[8]]
 const v=[],f=[]
 // Successive elliptical profiles form rigid pieces weighted to the named bone.
 function shell(bone,profiles,n=10){
  const b=model.bones.indexOf(bone)*12
  let base=-1
  for(const [x,y,z,rx,ry,slot,ribs=0] of profiles){
   const row=v.length
   for(let k=0;k<n;k++){
    const a=2*Math.PI*k/n,r=k%2?1-ribs:1
    v.push(x+rx*r*Math.cos(a),y+ry*r*Math.sin(a),z,b,b,0)
    if(base<0)continue
    const l=6*k,h=6*((k+1)%n)
    f.push(base+l,base+h,row+l,slot,row+l,base+h,row+h,slot)
   }
   base=row
  }
 }
 function gem(bone,x,y,z,r,c){
  shell(bone,[[x,y,z-r,0,0,c],[x,y,z,r,r,c],[x,y,z+r,0,0,c]],6)
 }
 // Tapered curled moustache, dark for the warrior and grey for the king.
 materials.push([129,70,48],[224,158,111],[32,21,18],[239,214,172],tint(steel,.52),tint(cloth,.79),tint(cloth,1.16))
 // Carved planes and softer skin tones, independent of the clothing dye.
 materials.push([190,116,76],[233,165,111],[124,63,42],[55,32,22],[136,60,44],[255,226,161],[135,76,28])
 const head='WHead'
 shell(head,[[.045,0,1.462,.028,.034,19],[.057,0,1.48,.057,.057,19],
  [.05,0,1.507,.068,.078,17],[.03,0,1.55,.085,.091,17],
  [.018,0,1.602,.096,.1,17],[.024,0,1.645,.079,.091,19],
  [.018,0,1.688,.097,.098,17]],18)
 shell(head,[[.105,0,1.493,0,0,19],[.115,0,1.508,.01,.027,18],
  [.116,0,1.519,.013,.031,22],[.119,0,1.527,.01,.027,19]],10)
 for(const sign of [-1,1]){
  const y=sign*.042
  shell(head,[[.094,y,1.557,.009,.017,19],[.096,y,1.602,.021,.037,17],
   [.095,y,1.621,.019,.033,18],[.095,y,1.632,.014,.029,19]],10)
  // Upper lid, dark lash line, sloping brow and iris.
  shell(head,[[.102,y,1.626,0,.017,19],[.108,y,1.634,.01,.021,13],
   [.105,y,1.641,.012,.022,13],[.108,y,1.645,.011,.024,12],
   [.102,y,1.652,.016,.029,17],[.11,y,1.658,.012,.03,6],
   [.103,y*1.12,1.666,.011,.03,6],[.091,y*1.46,1.671,0,.014,17]],10)
  gem(head,.118,y,1.637,.009,20)
  gem(head,.124,y,1.638,.006,12)
  gem(head,.13,y-.003,1.641,.0025,13)
  gem(head,.124,sign*.014,1.592,.011,17)
  gem(head,.132,sign*.013,1.588,.005,20)
  gem(head,-.005,sign*.099,1.55,.013,2)
  gem(head,-.005,sign*.099,1.531,.011,7)
  shell(head,[[.127,.014*sign,1.535,.01,.018,6],[.123,.038*sign,1.546,.014,.043,6],
   [.112,.065*sign,1.557,.013,.029,6],[.103,.088*sign,1.578,.007,.013,6],
   [.101,.085*sign,1.592,0,0,6]],9)
 }
 shell(head,[[.117,0,1.576,.009,.009,19],[.137,0,1.595,.014,.019,17],
  [.137,0,1.607,.014,.016,18],[.113,0,1.644,.012,.01,17],
  [.102,0,1.657,0,0,18]],10)
 if(who===0){
  // Diagonal dyed silk pleats over the crest, with a gilt selvedge.
  for(let j=0;j<4;j++){
   const z=1.693+j*.036,r=.158-.003*j*j
   const start=v.length
   shell('WHead',[[-.01,0,z,r-.007,r-.009,15],[-.01,0,z+.013,r,r-.003,j===0?2:16],
    [-.01,0,z+.034,r-.004,r-.007,0]],24)
   for(let k=start;k<v.length;k+=6)v[k+2]+=v[k+1]*.19
  }
  // Overlapping blued shoulder plates and brass rivets.
  for(const side of [-1,1]){
   const bone='WUpper'+side,y=side*.219
   for(let j=0;j<3;j++){
    const z=1.278+.051*j,r=.114-.009*j
    shell(bone,[[0,y,z,r,r,14],[0,y,z+.012,r+.003,r+.003,2],
     [0,y,z+.049,r-.004,r-.005,4],[0,y,z+.078,j===2?0:r-.02,j===2?0:r-.02,5]],14)
    for(const a of [.55,1.57,2.59])gem(bone,r*Math.cos(a),y+side*r*Math.sin(a),z+.026,.009,2)
   }
  }
  shell('WChest',[[0,0,1.09,.17,.168,3],[0,0,1.115,.176,.174,2],
   [0,0,1.275,.185,.204,4,.07],[0,0,1.37,.175,.197,5,.045],
   [0,0,1.427,.132,.14,4],[0,0,1.445,.105,.107,2]],24)
  for(let j=-4;j<=4;j++){
   const a=j*.34
   gem('WChest',.182*Math.cos(a),.202*Math.sin(a),1.263+.05*a*a,j? .012:.036,2)
  }
  gem('WChest',.208,0,1.263,.019,7)
  // Scalloped gilt gorget, borders and cabochons over the steel shell.
  shell('WChest',[[0,0,1.356,.183,.201,23],[0,0,1.374,.18,.202,2],
   [0,0,1.403,.161,.176,23,.05],[0,0,1.418,.151,.16,21],
   [0,0,1.447,.126,.127,3],[0,0,1.456,.115,.12,2]],24)
  for(let i=-5;i<=5;i++){
   const a=i*.27
   gem('WChest',.178*Math.cos(a),.197*Math.sin(a),1.383,.012,21)
  }
  for(const side of [-1,1]){
   const y=.219*side
   shell('WUpper'+side,[[0,y,1.381,.099,.104,23],[0,y,1.402,.112,.107,2],
    [0,y,1.432,.109,.104,23,.09],[0,y,1.444,.101,.095,21],
    [0,y,1.469,.076,.071,3,.08],[0,y,1.49,0,0,2]],16)
   shell('WFore'+side,[[0,.23*side,.844,.072,.072,23],[0,.23*side,.862,.078,.078,2],
    [0,.23*side,.97,.079,.079,23,.09],[0,.23*side,.991,.081,.081,21]],12)
  }
  // Crested turban pin and side-worn, fan-shaped silk tail.
  gem('WHead',.157,-.034,1.759,.029,2)
  shell('WHead',[[-.08,.085,1.73,.055,.036,1],[-.145,.124,1.84,.068,.028,0],
   [-.202,.147,1.89,.066,.021,3],[-.244,.17,1.96,.054,.017,0],[-.308,.18,1.99,0,0,2]],8)
 }else if(who===1){
  // Fluted steel helmet, nasal guard, articulated pauldrons and cuirass.
  shell('WHead',[[-.009,0,1.662,.178,.161,4],[-.009,0,1.69,.19,.174,3],
   [-.009,0,1.715,.182,.166,2],[-.009,0,1.82,.182,.166,4,.075],
   [-.009,0,1.902,.121,.11,4,.12],[-.009,0,1.942,.054,.051,5],
   [-.009,0,1.956,.051,.049,2],[-.009,0,2.086,0,0,3]],20)
  shell('WHead',[[.155,0,1.56,.009,.012,4],[.169,0,1.699,.013,.016,2],[.175,0,1.767,.008,.01,3]],6)
  shell('WChest',[[0,0,1.084,.16,.165,3],[0,0,1.115,.167,.172,2],
   [0,0,1.304,.187,.216,4,.06],[0,0,1.40,.166,.196,4],[0,0,1.437,.115,.136,3]],14)
  for(const sign of [-1,1]){
   const y=sign*.229
   shell('WUpper'+sign,[[0,y,1.30,.109,.103,4],[0,y,1.33,.138,.131,2],
    [0,y,1.412,.128,.112,4,.105],[0,y,1.474,.092,.076,5],[0,y,1.50,0,0,4]],12)
   gem('WUpper'+sign,0,y,1.501,.024,2)
  }
  gem('WChest',.19,0,1.29,.044,0)
 }else{
  // Jeweled turban, three swept peacock feathers and court mantle.
  shell('WHead',[[-.016,0,1.693,.166,.158,0],[-.018,0,1.735,.20,.188,1],
   [-.017,0,1.768,.201,.188,2],[-.017,0,1.868,.182,.173,0],
   [-.017,0,1.899,.146,.143,2],[-.017,0,1.948,0,0,1]],16)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   gem('WHead',.188*Math.cos(a)-.014,.182*Math.sin(a),1.79,.023,j%2?2:7)
  }
  for(const sign of [-1,0,1]){
   const y=sign*.15,h=sign?2.11:2.21
   shell('WHead',[[.056,0,1.833,.03,.024,2],[-.04,y*.49,1.96,.06,.042,2],
    [-.183,y,h-.085,.103,.064,7],[-.225,y*1.13,h-.039,.086,.055,8],
    [-.324,y*1.3,h,0,0,7]],8)
   gem('WHead',-.201,y*1.095,h-.041,.031,2)
  }
  shell('WChest',[[0,0,1.195,.185,.292,3],[0,0,1.23,.186,.295,2],
   [0,0,1.385,.20,.318,0],[0,0,1.446,.166,.284,2],
   [0,0,1.496,.089,.113,9]],16)
  for(let j=-3;j<=3;j++){
   const a=j*.32
   gem('WChest',.199*Math.cos(a),.313*Math.sin(a),1.309+.08*a*a,.030,j===0?7:9)
  }
 }
 return lookCache[i]={key,palette:p,parts:[[v,f,materials,new Float32Array(v.length)]]}
}

// Lift the gaze around the exported neck anchor and keep the wrap attached.
function shapeHead(m,tilt=.24){
 const c=Math.cos(tilt),s=Math.sin(tilt)
 for(let j=24;j<36;j+=4){
  const x=m[j],h=m[j+2]
  m[j]=1.13*(c*x+s*h)
  m[j+1]*=1.13
  m[j+2]=1.10*(c*h-s*x)
  m[j+3]+=1.46*(h-m[j+2])
 }
}
// Local pivot rotations preserve planted feet and the exported root trajectory.
function refinePose(frame){
 const walk=frame>143&&frame<169
 if(!walk&&!(frame>169&&frame<192))return
 const t=walk?(frame-143)/26:(frame-169)/23
 const envelope=Math.sin(Math.PI*t),swing=envelope*Math.sin(2*Math.PI*t)
 function turn(bone,axis,z,a){
  const c=Math.cos(a),s=Math.sin(a)
  for(let j=bone*12;j<bone*12+12;j+=4){
   const x=M[j+axis],h=M[j+2]
   M[j+axis]=x*c-h*s
   M[j+2]=x*s+h*c
   M[j+3]+=z*(h-M[j+2])
  }
 }
 turn(1,0,1.05,walk?.055*envelope:-.10*envelope)
 turn(2,0,1.46,walk?-.035*swing:-.18*envelope)
 turn(2,1,1.46,.035*swing)
 turn(3,1,1.68,.09*swing)
 turn(4,1,1.02,-.08*swing)
 for(const side of [-1,1]){
  const upper=side===1?7:5
  const arc=walk?.098*side*swing:-.14*envelope
  turn(upper,0,1.38,arc)
  turn(upper+1,0,1.38,arc)
 }
}

