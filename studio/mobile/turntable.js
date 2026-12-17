import {finish,turned,detail,bead} from '../detailing.js'
import {registerDesk} from '../worktop.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {typeface} from '../typeface.js'
import {sound} from '../sound.js'

export function turntable(scene,camera,canvas,player,ready){
 const $=s=>document.querySelector(s),clamp=T.MathUtils.clamp
 const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
 const body=group(scene),targets=[],keys=[]
 body.visible=false
 const mat=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const gold=mat(0xe3b36a,.9,.23),ink=mat(0x10151a,.37,.33),rubber=mat(0x090b0c,.06,.62)
 const brass=mat(0xa17640,.81,.34),steel=mat(0xdac3a2,.91,.18)
 finish(gold,'turned',.00075);finish(steel,'turned',.0005)
 const make=(p,g,m,x,y,z)=>{
  const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);o.castShadow=o.receiveShadow=true;return o
 }
 const box=(p,m,x,y,z,w,h,d,r=.012)=>make(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
 const disc=(p,m,x,y,z,r,h)=>make(p,new T.CylinderGeometry(r,r,h,96),m,x,y,z)
 const map=(w,h,paint)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
 }
 const face=(p,m,x,y,z,w,h)=>make(p,new T.PlaneGeometry(w,h),m,x,y,z)
 const walnut=mat(0xffffff,.05,.38)
 walnut.map=map(512,128,(c,w,h)=>{
  c.fillStyle='#502616';c.fillRect(0,0,w,h)
  for(let i=0;i<740;i++){
   c.strokeStyle=i%2?'#ec97541a':'#10050226';c.beginPath()
   const row=(i*37.7)%h
   for(let x=0;x<=w;x+=4)c.lineTo(x,row+1.75*Math.sin(x*.022+row*.12)+.41*Math.sin(x*.19+row))
   c.stroke()
  }
 })
 walnut.bumpMap=walnut.map;walnut.bumpScale=.0025;walnut.roughness=.31
 const shade=new T.MeshBasicMaterial({map:map(128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,15,64,64,64);g.addColorStop(0,'#080301ed');g.addColorStop(.65,'#08030199');g.addColorStop(1,'#08030100')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }),transparent:true,depthWrite:false})
 const pool=face(body,shade,0,.005,0,3.38,2.54);pool.rotation.x=-Math.PI/2;pool.castShadow=false
 for(const x of [-.94,.94])for(const z of [-.58,.58])disc(body,rubber,x,.044,z,.103,.082)
 box(body,walnut,0,.3,0,2.38,.46,1.66,.07)
 for(const y of [.123,.488])box(body,brass,0,y,0,2.385,.018,1.664,.008)
 box(body,ink,0,.535,0,2.225,.034,1.52,.015)
 box(body,brass,0,.303,.832,2.24,.315,.024)
 box(body,ink,0,.303,.847,2.215,.285,.02)
 const platter=group(body,-.31,.55,-.015)
 disc(platter,brass,0,.037,0,.751,.072)
 disc(platter,rubber,0,.078,0,.742,.025)
 detail(platter,steel,[bead(.751,.022,.005),bead(.751,.056,.004)])
 const vinyl=mat(0x121419,.31,.24)
 const groove=map(768,768,(c,w,h)=>{
  c.fillStyle='#111217';c.fillRect(0,0,w,h)
  for(let r=112;r<385;r+=2){c.strokeStyle=r%38===0?'#505056':'#292931';c.beginPath();c.arc(384,384,r,0,7);c.stroke()}
  const g=c.createConicGradient(.4,384,384)
  for(const [v,a] of [[0,0],[.13,.37],[.21,0],[.55,0],[.63,.35],[.72,0],[1,0]])g.addColorStop(v,'rgba(216,207,171,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
 vinyl.color.set(0xffffff);vinyl.map=groove;vinyl.envMapIntensity=.56;vinyl.bumpMap=groove;vinyl.bumpScale=.0006
 const record=disc(platter,vinyl,0,.102,0,.722,.021)
 const label=mat(0x903821,.15,.46),rotor=group(platter,0,.115,0)
 disc(rotor,label,0,0,0,.227,.009)
 const crest=map(128,128,c=>{c.fillStyle='#ffe0a2';c.font='bold 73px Georgia';c.fillText('V',37,88);c.strokeStyle='#ffdf95';c.lineWidth=3;c.beginPath();c.arc(64,64,60,0,7);c.stroke()})
 const seal=face(rotor,new T.MeshBasicMaterial({map:crest,transparent:true}),0,.006,0,.438,.438);seal.rotation.x=-Math.PI/2
 disc(platter,gold,0,.14,0,.031,.047)
 const arm=group(body,.835,.703,-.424)
 disc(body,brass,.835,.63,-.424,.153,.156)
 disc(arm,gold,0,.043,0,.102,.098)
 const armTube=new T.CylinderGeometry(.024,.024,1.025,24).rotateX(Math.PI/2)
 make(arm,armTube,steel,0,.066,.352)
 detail(arm,brass,[bead(.102,.053,.005),bead(.104,.024,.004),bead(.095,.089,.006),
  new T.CylinderGeometry(.076,.076,.14,32).rotateX(Math.PI/2).translate(0,.064,-.21)])
 detail(body,steel,[bead(.15,.691,.007).translate(.835,0,-.424),bead(.049,.562,.006).translate(.91,0,.548)])
 box(arm,ink,0,.064,-.136,.147,.125,.186)
 box(arm,gold,-.033,.058,.862,.141,.077,.203).rotation.y=-.25
 box(arm,rubber,-.055,.012,.931,.081,.059,.091)
 const lamp=new T.MeshBasicMaterial({color:0x603921})
 disc(body,lamp,.91,.558,.548,.042,.018)
 const knob=group(body,.906,.303,.872)
 const wheel=disc(knob,gold,0,0,.04,.129,.122);wheel.rotation.x=Math.PI/2
 disc(knob,ink,0,0,.106,.105,.017).rotation.x=Math.PI/2
 box(knob,gold,0,.067,.12,.014,.063,.01)
 const ridges=[]
 for(let i=0;i<48;i++)ridges.push(new T.BoxGeometry(.006,.009,.078).translate(0,.129,.043).rotateZ(i*Math.PI/24))
 ridges.push(bead(.126,0,.006).rotateX(Math.PI/2).translate(0,0,.095))
 detail(knob,steel,ridges)
 const bezel=[]
 for(const x of [-1.075,1.075])for(const y of [.197,.409]){
  bezel.push(new T.CylinderGeometry(.016,.016,.012,12).rotateX(Math.PI/2).translate(x,y,.86))
 }
 for(const y of [.183,.417])bezel.push(new T.BoxGeometry(.863,.009,.013).translate(.312,y,.862))
 for(const x of [-.119,.743])bezel.push(new T.BoxGeometry(.009,.236,.013).translate(x,.3,.862))
 detail(body,brass,bezel)
 const display=map(512,132,()=>{}),ctx=display.image.getContext('2d')
 face(body,new T.MeshBasicMaterial({map:display}),.312,.3,.865,.846,.22)
 function hit(id,x,y,z,w,h,d){
  const o=make(body,new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}),x,y,z)
  o.castShadow=false;o.userData.action=id;targets.push(o)
 }
 hit('playDisc',-.31,.661,0,1.47,.075,1.43)
 hit('musicKey',.32,.302,.888,.865,.35,.052)
 hit('volume',.918,.31,.939,.33,.36,.146)
 hit('musicKey',.684,.568,.03,.742,.053,1.433)
 for(const [i,id] of ['prevDisc','playDisc','nextDisc'].entries()){
  const x=-.925+i*.316,key=group(body,x,.3,.872)
  const cap=box(key,gold.clone(),0,0,0,.286,.235,.093,.023)
  const sign=new T.MeshBasicMaterial({transparent:true})
  face(key,sign,0,0,.049,.23,.18)
  function icon(paused){
   return map(128,100,c=>{
    c.fillStyle='#211910';c.translate(64,50)
    if(i===1&&paused){c.fillRect(-23,-26,15,52);c.fillRect(8,-26,15,52);return}
    if(i===0)c.scale(-1,1)
    c.beginPath();c.moveTo(-22,-27);c.lineTo(21,0);c.lineTo(-22,27);c.fill()
    if(i!==1)c.fillRect(21,-27,8,54)
   })
  }
  const idle=icon(false);sign.map=idle
  keys.push({key,cap,sign,id,idle,playing:i===1?icon(true):idle,press:-10})
  hit(id,x,.3,.932,.313,.356,.096)
 }
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 let drag,hover='',previous='',lastIndex=-1,spin=0,t=0,changeTime=-2,restore=''
 function pick(e){
  if(e.target!==canvas||!body.visible||!ready()||document.querySelector('dialog[open]'))return ''
  const rect=canvas.getBoundingClientRect()
  pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
  ray.setFromCamera(pointer,camera)
  return ray.intersectObjects(targets,false)[0]?.object.userData.action||''
 }
 function volume(value){
  const input=$('#musicLevel');input.value=clamp(Math.round(value),0,100);input.oninput({target:input})
  $('#hint').textContent='音乐音量 · '+input.value+'%'
 }
 window.addEventListener('pointerdown',e=>{
  const id=pick(e);if(!id||e.button!==0)return
  if(e.pointerType==='touch'&&canvas.clientHeight<550&&canvas.getBoundingClientRect().height<canvas.clientHeight*1.4){e.stopImmediatePropagation();$('#musicKey').click();return}
  e.preventDefault();e.stopImmediatePropagation()
  if(id==='volume'){
   drag={pointer:e.pointerId,y:e.clientY,v:+$('#musicLevel').value}
   canvas.setPointerCapture(e.pointerId);volume(drag.v);return
  }
  const k=keys.find(k=>k.id===id)
  if(k)k.press=t
  if(id==='musicKey'||id==='playDisc')sound(6,.13,1.35)
  $('#'+id).click()
 },true)
 window.addEventListener('pointermove',e=>{
  if(drag){e.stopImmediatePropagation();volume(drag.v+drag.y-e.clientY);return}
  if(e.buttons)return
  const id=pick(e)
  if(id){
   if(!hover)restore=$('#hint').textContent
   canvas.style.cursor=id==='volume'?'ns-resize':'pointer'
   if(id==='volume')$('#hint').textContent='上下拖动或滚轮调音量 · '+$('#musicLevel').value+'%'
   e.stopImmediatePropagation()
  }else if(hover){canvas.style.cursor='';$('#hint').textContent=restore}
  hover=id
 },true)
 const release=e=>{if(drag&&drag.pointer===e.pointerId){drag=null;e.stopImmediatePropagation()}}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,release,true)
 window.addEventListener('wheel',e=>{
  if(pick(e)!=='volume')return
  e.preventDefault();e.stopImmediatePropagation();volume(+$('#musicLevel').value-Math.sign(e.deltaY)*4)
 },{capture:true,passive:false})
 canvas.addEventListener('dblclick',e=>{if(pick(e))e.stopImmediatePropagation()},true)
 registerDesk(body,1.23,.97,{name:'deck'})
 return (dt,enabled)=>{
  body.visible=enabled
  if(!enabled){drag=null;if(hover)canvas.style.cursor='';hover='';return}
  t+=dt
  const depth=camera.position.length()-.99
  const width=camera.aspect*Math.tan(camera.fov*Math.PI/360)*depth
  const scale=clamp((width-1.04)/3.62,.48,1)
  body.scale.setScalar(scale)
  if(!body.userData.placed)body.position.set(Math.min(3.29,width-1.71*scale),-.073,1.02)
  const on=player.playing
  if(hover&&!drag&&hover!=='volume'&&!document.querySelector('dialog[open]')){
   $('#hint').textContent=({musicKey:'翻看唱片库',prevDisc:'上一张',nextDisc:'下一张',playDisc:on?'暂停':'播放'})[hover]+' · '+player.name
  }
  if(lastIndex!==player.index){
   if(lastIndex>=0)changeTime=t
   lastIndex=player.index;label.color.set(player.color)
   ctx.fillStyle='#081414';ctx.fillRect(0,0,512,132);ctx.fillStyle='#efc381'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 69px '+typeface
   ctx.fillText(player.name,256,65,484);display.needsUpdate=true
  }
  const lift=Math.sin(Math.PI*clamp((t-changeTime)/.58,0,1))
  rotor.position.y=.115+.13*lift;record.position.y=.102+.13*lift
  spin=T.MathUtils.damp(spin,on?3.49:0,5,dt)
  rotor.rotation.y-=dt*spin;record.rotation.y=rotor.rotation.y
  arm.rotation.y=T.MathUtils.damp(arm.rotation.y,on?-.71-.39*player.progress+.44*lift:-.04,7,dt)
  arm.position.y=.703+.094*lift+(on?0:.042)
  knob.rotation.z=2.36-4.72*player.volume
  lamp.color.setHex(on?0xffb94d:0x623f28)
  for(const k of keys){
   k.key.position.z=.872-.042*Math.sin(Math.PI*clamp((t-k.press)/.24,0,1))
   k.cap.material.emissive.setHex(hover===k.id?0x563614:0)
   k.sign.map=on?k.playing:k.idle
  }
 }
}
