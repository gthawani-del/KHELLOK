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
 for(const sign of [-1,1]){
  shell('WHead',[[.113,.017*sign,1.521,0,0,6],[.115,.031*sign,1.534,.012,.038,6],
   [.111,.058*sign,1.545,.009,.024,6],[.10,.083*sign,1.565,0,0,6]],6)
 }
 if(who===0){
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
