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
 const steel=[[76,93,111],[33,41,55],[206,203,186],[181,112,40]][finish]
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
 // Cheek planes, brows and deep-set eyes under the wrap.
 for(const side of [-1,1]){
  const y=side*.036
  shell('WHead',[[.085,y,1.579,.013,.012,10],[.093,y,1.605,.021,.027,10],
   [.095,y,1.622,.019,.026,11],[.092,y,1.635,.013,.022,10]],8)
  shell('WHead',[[.101,y,1.633,0,0,10],[.106,y,1.639,.009,.017,13],
   [.102,y,1.645,0,.018,10],[.108,y,1.65,.011,.024,12],[.097,1.2*y,1.659,0,.014,12]],8)
  gem('WHead',.115,y,1.639,.0065,12)
  gem('WHead',.12,y-.002,1.642,.0025,13)
 }
 shell('WHead',[[.111,0,1.594,.01,.016,10],[.128,0,1.61,.016,.014,10],
  [.114,0,1.644,.009,.008,11],[.1,0,1.656,0,0,11]],8)
 for(const sign of [-1,1]){
  shell('WHead',[[.113,.017*sign,1.521,0,0,6],[.115,.031*sign,1.534,.012,.038,6],
   [.111,.058*sign,1.545,.009,.024,6],[.10,.083*sign,1.565,0,0,6]],6)
 }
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
