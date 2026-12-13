import {mountGarnish} from './glassware.js'
import {cup as currentCup} from './vessels.js'
import {evaluate,journal,showTaste} from './tasting.js'
import * as T from 'three'
// name, bottle, colour, flow, absorption, in-scattering
export const shelf=[
 [
 ['龙舌兰酒','TEQUILA',0x86b5bc,32],['伏特加','VODKA',0xc4e6ef,34],['白朗姆酒','WHITE RUM',0xb6dcd7,36],['金酒','GIN',0x93bfd3,30],['苏打水','SODA',0xd7f7ff,47]
 ],[
 ['橙汁','ORANGE',0xff9406,58,[.038,.34,4.25],[.74,.57,.062]],
 ['柠檬汽水','LEMON SODA',0xe5f7cc,53,[.10,.08,.16],[.17,.24,.16]],
 ['可乐','COLA',0x572411,49,[.86,3.35,5.5],[.28,.079,.01]],
 ['西柚汁','GRAPEFRUIT',0xff8471,49,[.06,1.26,1.05],[.88,.26,.26]],
 ['汤力水','TONIC',0xc9eeee,51,[.11,.06,.05],[.09,.16,.2]],
 ['菠萝汁','PINEAPPLE',0xffd44c,45,[.10,.19,2.5],[.79,.69,.15]],
 ['蔓越莓汁','CRANBERRY',0xb92144,46,[.27,3.48,1.97],[.61,.042,.118]]
 ],[
 ['石榴糖浆','GRENADINE',0x9b1230,11,[.67,3.5,2],[.13,.008,.015]],
 ['蓝橙利口酒','BLUE CURACAO',0x008eff,19,[4.8,1.25,.03],[.004,.31,1.09]],
 ['青柠汁','LIME JUICE',0xbbde6c,17,[.24,.08,.84],[.21,.28,.07]],
 ['接骨木花糖浆','ELDERFLOWER',0xe4c680,12,[.07,.19,.62],[.34,.27,.15]],
 ['紫罗兰利口酒','VIOLET',0x7132ce,16,[1.42,3.68,.15],[.45,.07,.96]],
 ['薄荷糖浆','MINT SYRUP',0x1bad72,10,[2.75,.14,1.13],[.035,.7,.32]]
 ]]
export const trims=[[['青柠片','LIME'],['柠檬片','LEMON'],['橙片','ORANGE'],['红西柚片','GRAPEFRUIT']],[['薄荷','MINT'],['酒渍樱桃','CHERRY'],['迷迭香','ROSEMARY'],['蓝莓串','BLUEBERRY']]]
export const list=[
 ['龙舌兰日出','Tequila Sunrise',[0,0,0],[45,120,15],[0,0],'#ffbe33','#d72229','橙香 · 石榴渐层'],
 ['蓝色珊瑚礁','Blue Lagoon',[1,1,1],[40,115,25],[1,1],'#89f6ff','#1565ef','柠檬 · 蓝橙'],
 ['自由古巴','Cuba Libre',[2,2,2],[45,120,15],[0,1],'#d88437','#421912','朗姆 · 可乐'],
 ['粉色帕洛玛','Pink Paloma',[0,3,2],[45,120,15],[3,2],'#ffbd99','#ed6370','西柚 · 青柠'],
 ['紫罗兰暮色','Violet Dusk',[3,4,4],[40,115,25],[1,3],'#cbdfff','#762fbf','金酒 · 花香'],
 ['翡翠海岸','Emerald Coast',[2,5,5],[40,120,20],[2,0],'#ffe16a','#179957','菠萝 · 薄荷'],
 ['莓果气泡','Berry Fizz',[4,6,3],[60,105,15],[2,2],'#ff8571','#a31551','无酒精 · 接骨木花']
]
function citrus(id){
 const g=new T.Group(),canvas=document.createElement('canvas');canvas.width=canvas.height=768
 const c=canvas.getContext('2d'),peel=['','#ebc91d','#f47b0c','#eda435'][id]
 c.translate(384,384);c.fillStyle=peel;c.fillRect(-384,-384,768,768)
 const circle=(r,color)=>{c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,7);c.fill()}
 circle(361,'#fff2c9')
 let seed=10,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let k=0;k<11;k++){
  c.rotate(2*Math.PI/11);c.save()
  c.beginPath();c.moveTo(36,0);c.arc(0,0,337,-.27,.27);c.closePath();c.clip()
  c.fillStyle=['','#ffe14b','#ff9823','#ff6556'][id];c.fillRect(0,-110,350,220)
  for(let j=0;j<1250;j++){
   const x=36+300*Math.sqrt(rand()),y=x*(rand()-.5)*.58
   c.fillStyle=rand()>.33?'#fff7c041':'#c439161c'
   c.beginPath();c.ellipse(x,y,4+rand()*13,1+rand()*2,y/x+(rand()-.5)*.52,0,7);c.fill()
  }
  c.restore()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const face=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.003,roughness:.37,emissiveMap:map,emissive:0x554739})
 const slice=new T.Mesh(new T.CylinderGeometry(.434,.434,.088,96,1,false,.052,Math.PI*2-.104),[new T.MeshStandardMaterial({color:peel}),face,face])
 slice.rotation.x=Math.PI/2;g.add(slice);return g
}
function botanical(id){
 const g=new T.Group()
 function part(geo,color,x,y,z,rough=.48){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:rough}));m.position.set(x,y,z);g.add(m);return m
 }
 if(id===2){
  part(new T.CylinderGeometry(.014,.009,.49,10),0x596427,0,-.235,0)
  const leaves=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({roughness:.48}),96)
  const m=new T.Object3D()
  g.add(leaves)
  for(let k=-1;k<=1;k++){
   const a=k*.36,h=.64-Math.abs(k)*.11
   part(new T.CylinderGeometry(.008,.015,h),0x596427,.5*h*Math.sin(a),.5*h*Math.cos(a),0).rotation.z=-a
   for(let j=0;j<32;j++){
    const t=.1+h*.82*j/32,phi=j*2.399
    const v=new T.Vector3(.098*Math.cos(phi)+.11*Math.sin(a),.11,.105*Math.sin(phi))
    m.position.set(t*Math.sin(a)+v.x*.5,t*Math.cos(a)+v.y*.5,v.z*.5)
    const index=(k+1)*32+j
    leaves.setColorAt(index,new T.Color([0x497934,0x689144,0x365c34][j%3]))
    m.scale.set(.017,.084,.011);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());m.updateMatrix();leaves.setMatrixAt(index,m.matrix)
   }
  }
 }else{
  const blue=id===3
  part(new T.CylinderGeometry(.012,.008,1.16,12),0xe8be7d,0,.125,.06).rotation.z=-.68
  for(let j=0;j<(blue?3:2);j++){
   const t=.02+j*(blue?.207:.306),x=t*Math.sin(.68),y=.125+t*Math.cos(.68)
   const m=part(new T.SphereGeometry(blue?.113:.164,30,22),blue?0x26255f:0x9e0418,x,y,.06,blue?.46:.17)
   m.scale.y=.93
   if(blue)part(new T.TorusGeometry(.026,.009,6,5),0x130f37,x,y+.033,.164).rotation.x=-.27
   else{
    const path=new T.CatmullRomCurve3([new T.Vector3(x,y+.115,.06),new T.Vector3(x-.05,y+.24,.04),new T.Vector3(x-.17,y+.34,.04)])
    part(new T.TubeGeometry(path,14,.009,7,false),0x504619,0,0,0)
   }
  }
 }
 return g
}
export function library(lime,mint,expose){
 const assets=[[...lime.children,...[1,2,3].map(citrus)],[...mint.children,...[1,2,3].map(botanical)]]
 for(const g of assets.flat())g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
 expose(assets)
 return ids=>{[lime,mint].forEach((group,i)=>{group.clear();group.add(assets[i][ids[i]])});mountGarnish(lime,mint,currentCup,ids[1])}
}

export function menu(apply,bench){
 const $=s=>document.querySelector(s),dialog=$('#catalog'),key='vesper.recipes.v1'
 const classics=list.map(([title,en,base,ml,trim,a,b,note])=>({
  title,en,note,a,b,trim,ice:4,parts:base.map((id,i)=>({i,id,ml:ml[i]}))
 }))
 let saved=[],chosen=0,live=0,config=[0,0,0,0,0],personal=null,own=false
 const valid=r=>r&&typeof r.title==='string'&&Array.isArray(r.parts)&&r.parts.length&&
  r.parts.every(p=>shelf[p.i]?.[p.id]&&Number.isFinite(p.ml)&&p.ml>0)&&
  Number.isInteger(r.ice)&&r.ice>=0&&r.ice<=6&&r.trim?.length===2&&r.trim.every((id,i)=>id===null||trims[i][id])
 function read(){
  const data=JSON.parse(localStorage.getItem(key)||'[]')
  if(!Array.isArray(data)||!data.every(valid))throw Error('Invalid recipe data')
  return data
 }
 function load(){try{saved=read()}catch{$('#saveNote').textContent='本地收藏不可用，请检查浏览器存储权限'}}
 load()
 let recent=null
 const pages=()=>recent||(own?saved:classics)
 const num=x=>String(x).padStart(2,'0')
 const amount=x=>x<.05?'<0.1 ml':+x.toFixed(1)+' ml'
 const totals=r=>shelf.map((_,i)=>r.parts.reduce((n,p)=>n+(p.i===i?p.ml:0),0))
 function store(){
  const r=bench.snapshot()
  const note=$('#saveNote')
  if(!r.parts.length){note.textContent='先倒入原料，再收藏这杯酒';return}
  if(!r.title){note.textContent='请先写下酒名';$('#signature').focus();return}
  try{
   const all=read(),idx=all.findIndex(x=>x.title===r.title)
   if(idx>=0){
    if(!confirm('已收藏「'+r.title+'」，要用当前配方替换吗？'))return
    all[idx]=r
   }else all.push(r)
   localStorage.setItem(key,JSON.stringify(all));saved=all
   note.textContent='已收藏「'+r.title+'」'
   $('#favorites').textContent='我的收藏 · '+saved.length
  }catch{note.textContent='保存失败，请检查本地存储权限及空间'}
 }
 $('#saveRecipe').onclick=store
 const fields=[...shelf,...trims].map((rows,i)=>{
  const label=document.createElement('label'),sel=document.createElement('select')
  label.textContent=['基底','调和饮料','风味层','水果','配饰'][i]
  rows.forEach(([name],j)=>sel.add(new Option(name,j)))
  sel.id='choice'+i;sel.onchange=summary;label.append(sel);$('#pairing').append(label);return sel
 })
 function summary(){
  const r=pages()[chosen],ids=fields.map(s=>+s.value)
  if(!r)return
  const rows= r.parts.map(p=>[shelf[p.i][own?p.id:ids[p.i]][0],amount(p.ml)])
  if(r.ice)rows.push([['方冰','球冰','钻石冰'][r.iceStyle||0],r.ice+' 块'])
  ;(own?r.trim:ids.slice(3)).forEach((id,i)=>{if(id!=null)rows.push([trims[i][id][0],'装饰'])})
  $('#menuRows').replaceChildren(...rows.map(([a,b])=>{
   const el=document.createElement('li'),v=document.createElement('b')
   v.textContent=b;el.append(a,v);return el
  }))
  showTaste($('#menuRating'),own?evaluate(r):evaluate({...r,trim:ids.slice(3),parts:r.parts.map(p=>({...p,id:ids[p.i]}))}))
  $('#menuTotal').textContent=amount(totals(r).reduce((a,b)=>a+b))
  const art=$('#glassArt'),[fruit,herb]=own?r.trim:ids.slice(3)
  art.style.setProperty('--fruit',['#bacc4f','#f1d454','#f7a440','#f0846a'][fruit]||'transparent')
  art.style.setProperty('--peel',['#879138','#d6a42b','#ef8422','#d36847'][fruit]||'transparent')
  art.dataset.herb=herb
  $('#trimOnly').disabled=own||!!personal||live!==chosen||ids.slice(0,3).some((v,i)=>v!==config[i])
 }
 function show(n){
  chosen=n
  const r=pages()[n],count=pages().length
  $('#prevPage').disabled=n<=0;$('#nextPage').disabled=n>=count-1
  $('#pageNo').textContent=num(count?n+1:0)+'  /  '+num(count)
  $('#classicsTab').setAttribute('aria-pressed',!own)
  $('#menuRating').textContent=''
  $('#savedTab').setAttribute('aria-pressed',own&&!recent)
  $('#historyTab').setAttribute('aria-pressed',!!recent)
  $('#make').textContent=own?'按配方备料':'带单去酒柜'
  $('#actions p').textContent=own?'预览或备料将清空当前杯和吧台':'从空杯开始 · 请亲手开柜取料'
  $('#menuTitle').textContent=r?.title||(recent?'暂无出杯记录':'尚未收藏')
  $('#menuEnglish').textContent=own?'House Signature':r.en
  $('#menuNote').textContent=r?(own?['高球杯','水晶古典杯','马天尼杯'][r.cup||0]:r.note):recent?'按铃出杯后自动记录最近 30 杯':'在本杯酒单中写下酒名，点击「收藏本杯」'
  $('#changes').hidden=own;$('#changes').open=false
  $('#actions').hidden=!r;$('#trimOnly').hidden=own
  $('#menuRows').replaceChildren();$('#menuTotal').textContent=''
  $('#glassArt').hidden=!r
  if(r){
   const colors=r.parts.map(p=>'#'+shelf[p.i][p.id][2].toString(16).padStart(6,'0'))
   $('#glassArt').style.setProperty('--top',r.a||colors.find((_,i)=>r.parts[i].i===1)||colors[0])
   $('#glassArt').style.setProperty('--foot',r.b||colors.at(-1))
   $('#glassArt').classList.toggle('fruit',r.trim[0]!=null)
   $('#glassArt').classList.toggle('herb',r.trim[1]!=null)
   $('#glassArt').replaceChildren(...Array.from({length:r.ice},()=>document.createElement('i')))
   if(!own)fields.forEach((f,i)=>f.value=r.parts[i]?.id??r.trim[i-3])
   summary()
  }
  $('#menuRows').scrollTop=0
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   $('#catalog .rightPage').animate([{transform:'perspective(1200px) rotateY(-30deg)',filter:'brightness(.8)'},{transform:'none',filter:'none'}],{duration:330})
 }
 function open(savedPage=false){
  load();recent=null;own=savedPage
  dialog.showModal()
  show(own?Math.max(0,saved.findIndex(r=>r.title===personal?.title)):live)
 }
 $('#historyTab').onclick=()=>{recent=journal().filter(valid);own=true;show(0)}
 $('#classicsTab').onclick=()=>{recent=null;own=false;show(0)}
 $('#savedTab').onclick=()=>{recent=null;own=true;show(0)}
 $('#prevPage').onclick=()=>show(chosen-1)
 $('#nextPage').onclick=()=>show(chosen+1)
 dialog.onkeydown=e=>{
  if(e.target.tagName==='SELECT')return
  if(e.key==='ArrowLeft')$('#prevPage').click()
  if(e.key==='ArrowRight')$('#nextPage').click()
 }
 $('#openMenu').onclick=()=>open(false)
 $('#favorites').onclick=()=>{bench.closeBook();open(true)}
 $('#favorites').textContent='我的收藏 · '+saved.length
 $('#cancelMenu').onclick=()=>dialog.close()
 function enter(action){
  const r=personal||classics[live],custom=!personal&&r.parts.some(p=>config[p.i]!==p.id)
  $('h1').textContent=custom?'自由调配':r.title
  $('h1+p').textContent=personal?'House Signature':custom?'House Blend':r.en
  $('aside>small').textContent=personal?'PRIVATE　/　VESPER':num(live+1)+'　/　COCKTAIL STUDIO'
  apply(shelf.map((a,k)=>a[config[k]]),totals(r),trims.map((a,k)=>a[config[k+3]]),config.slice(3),action,personal)
 }
 for(const id of ['make','preview','trimOnly'])$('#'+id).onclick=()=>{
  if(own){
   personal=pages()[chosen]
   config=[...shelf.map((_,i)=>personal.parts.find(p=>p.i===i)?.id??0),...personal.trim.map(v=>v??0)]
  }else{
   personal=null;live=chosen;config=fields.map(s=>+s.value)
  }
  enter(id);dialog.close()
 }
 $('#openMenu').disabled=false
 function swap(slot,id){
  const k=slot<3?slot:slot-2
  if(config[k]===id)return
  config[k]=id;enter('cabinet')
 }

 swap.release=()=>{personal=null;live=0}
 return swap
}
