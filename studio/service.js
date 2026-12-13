import {finish,turned,detail,bead} from './detailing.js'
import {registerDesk} from './worktop.js'
import {typeface} from './typeface.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {chime,sound} from './sound.js'

export function service(scene,camera,canvas,bench){
 const $=s=>document.querySelector(s)
 const bell=new T.Group(),book=new T.Group(),knob=new T.Group()
 scene.add(bell,book);bell.add(knob)
 const mat=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const brass=new T.MeshPhysicalMaterial({color:0xeabd78,metalness:.94,roughness:.315,clearcoat:.32,clearcoatRoughness:.16,envMapIntensity:1.32})
 const trim=mat(0xffd48e,.87,.24),dark=mat(0x241712,.24,.28),leather=mat(0x193431,.12,.54)
 finish(brass,'turned',.00065);finish(leather,'hide',.003)
 const blackwood=new T.MeshPhysicalMaterial({color:0x2b130e,roughness:.31,clearcoat:.64,clearcoatRoughness:.22})
 function mesh(g,shape,m,y,z=0,x=0){
  const o=new T.Mesh(shape,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o
 }
 function lathe(g,points,m){
  return mesh(g,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),96),m,0)
 }
 lathe(bell,[[0,0],[.565,0],[.589,.009],[.607,.026],[.613,.041],[.611,.066],[.604,.082],[.59,.092],[.563,.101],[.554,.115],[.548,.136],[.541,.143],[.533,.15],[.541,.163],[.541,.183],[.532,.196],[.491,.209],[.468,.218],[0,.218]],blackwood)
 detail(bell,trim,[bead(.61,.053,.009),bead(.54,.166,.012),bead(.532,.198,.005),bead(.604,.075,.004)])
 detail(bell,dark,[bead(.545,.134,.006),bead(.514,.26,.004)])
 detail(knob,trim,[bead(.123,.9,.004),bead(.102,.939,.004)])
 const profile=[[0,.23],[.493,.23],[.515,.244],[.515,.272],[.489,.287]]
 for(let i=0;i<=36;i++){
  const a=i/36*Math.PI/2
  profile.push([.488*Math.cos(a),.295+.431*Math.sin(a)])
 }
 const shell=lathe(bell,profile,brass)
 detail(bell,trim,[bead(.487,.317),bead(.482,.35,.004)])
 lathe(bell,[[.095,.712],[.097,.74],[.075,.757],[0,.757]],trim)
 lathe(bell,[[.037,.744],[.066,.751],[.07,.76],[.067,.774],[.036,.781]],dark)
 lathe(knob,[[.033,.665],[.033,.855],[.105,.87],[.124,.89],[.124,.922],[.112,.941],[.05,.951],[0,.951]],brass)
 function box(g,w,h,d,m,y,z,x=0){return mesh(g,new RoundedBoxGeometry(w,h,d,3,.022),m,y,z,x)}
 const cover=new T.Group();book.add(cover)
 const paper=finish(mat(0xe4c89c,.16,.68),'turned',.003)
 box(book,1.18,1.58,.13,paper,.8,0)
 const fittings=[]
 for(const y of [.032,1.598]){
  fittings.push(new T.BoxGeometry(.16,.03,.234).translate(.54,y,0),new T.BoxGeometry(.025,.132,.234).translate(.608,y<1?.078:1.552,0))
 }
 detail(book,trim,fittings)
 const ribbon=box(book,.071,.21,.014,mat(0x8f3125,.1,.56),1.53,.117,.375)
 ribbon.rotation.z=-.04
 for(const z of [-.083,.083])box(book,1.24,1.63,.058,leather,.815,z)
 box(book,.107,1.63,.226,leather,.815,0,-.578)
 for(const y of [.17,.24,1.39,1.46])box(book,.112,.021,.231,trim,y,0,-.578)
 const page=document.createElement('canvas');page.width=512;page.height=704
 const c=page.getContext('2d')
 c.strokeStyle=c.fillStyle='#e8bf80';c.textAlign='center'
 c.lineWidth=2;c.strokeRect(24,24,464,656);c.strokeRect(33,33,446,638)
 c.save();c.lineWidth=1.6;c.setLineDash([5,5]);c.strokeStyle='#bd9768';c.strokeRect(12,12,488,680);c.restore()
 for(const x of [49,463])for(const y of [49,655]){
  c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillRect(-6,-6,12,12);c.restore()
 }
 for(const y of [188,503]){
  c.beginPath();c.moveTo(100,y);c.lineTo(231,y);c.moveTo(281,y);c.lineTo(412,y);c.stroke()
  c.save();c.translate(256,y);c.rotate(Math.PI/4);c.strokeRect(-7,-7,14,14);c.restore()
 }
 c.font='32px '+typeface;c.fillText('V E S P E R',256,139)
 c.font='100px '+typeface;c.fillText('酒 单',256,369)
 c.font='italic 43px '+typeface;c.fillText('Cocktails',256,455)
 c.font='54px '+typeface;c.fillText('✧',256,586)
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 mesh(cover,new T.PlaneGeometry(1.12,1.54),new T.MeshStandardMaterial({map,transparent:true,metalness:.48,roughness:.34,emissiveMap:map,emissive:0xb48851,depthWrite:false}),.815,.115,.03).castShadow=false
 // Lean the leather folio against a folding support.
 const prop=box(book,1.01,1.29,.053,leather,.61,-.397);prop.rotation.x=.53
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 const coverArt=c.getImageData(0,0,512,704)
 let inscribed=''
 function signCover(title){
  c.putImageData(coverArt,0,0)
  if(title){
   c.clearRect(45,215,422,285)
   c.font='64px '+typeface
   c.fillText(title,256,363,402)
   c.font='27px '+typeface;c.fillText('SIGNATURE',256,451)
  }
  map.needsUpdate=true
 }
 let onClear=null,hitTime=-10,bookTime=-10,hover=null,pending=false
 function pick(e){
  if(e.target!==canvas||!bell.visible||(!onClear&&!bench.canOpen()))return null
  const r=canvas.getBoundingClientRect()
  mouse.set((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height)
  ray.setFromCamera(mouse,camera)
  for(const o of [bell,book])if(o.visible&&ray.intersectObject(o,true).length)return o
 }
 canvas.addEventListener('dblclick',e=>{
  if(bell.visible&&!pick(e)&&bench.canOpen())$('#view').click()
 })
 window.addEventListener('pointermove',e=>{
  if(e.buttons)return
  const o=pick(e)
  if(o===hover)return
  hover=o;canvas.style.cursor=o?'pointer':''
  if(o)$('#hint').textContent=o===bell?onClear?'再按铃清台 · 准备下一杯':(!bench.canServe()?'先调一杯酒，再按铃出杯':'按铃出杯'):'翻开酒单 · 编辑酒名与查看配方'
  else if(['按铃出杯','翻开酒单 · 编辑酒名与查看配方','先调一杯酒，再按铃出杯'].includes($('#hint').textContent))$('#hint').textContent=''
 },true)
 function strike(){
  if(pending||!bell.visible||(!onClear&&!bench.canOpen()))return
  const now=performance.now()/1000
  if(now-hitTime<.42)return
  hitTime=now;chime();if(onClear){onClear();return}
  if(!bench.canServe()){$('#hint').textContent='先调一杯酒，再按铃出杯';return}
  pending=true
  setTimeout(()=>{
   pending=false
   if(bell.visible&&bench.canOpen()&&!document.querySelector('dialog[open]'))bench.canServe()&&bench.serve()
  },310)
 }
 window.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  const o=pick(e);if(!o)return
  e.stopImmediatePropagation();e.preventDefault()
  if(o===bell)strike()
  else{bookTime=performance.now()/1000;sound(6,.41,-1.2,.82);bench.openBook()}
 },true)
 window.addEventListener('keydown',e=>{
  if(!onClear&&e.key==='Enter'&&e.target===document.body&&!e.repeat&&!document.querySelector('dialog[open]'))strike()
 })
 registerDesk(bell,.62,.62,{name:'bell'})
 registerDesk(book,.76,.56,{name:'book'})
 const saved=new T.Vector3()
 let reviewing=false
 return function tick(t,enabled,clear){
  onClear=clear
  bell.visible=enabled;book.visible=enabled&&!clear
  if(!enabled)return
  if(inscribed!==bench.signature){inscribed=bench.signature;signCover(inscribed)}
  const z=-4.18
  const width=camera.aspect*Math.tan(camera.fov*Math.PI/360)*(camera.position.length()-z)
  const x=Math.min(4.94,Math.max(1.64,width*.78))
  const size=T.MathUtils.clamp(width/3.6,.79,1.16)
  if(reviewing&&!clear)bell.position.copy(saved)
  if(!reviewing&&clear)saved.copy(bell.position)
  reviewing=!!clear
  if(!bell.userData.placed)bell.position.set(x,-.073,z)
  if(!book.userData.placed)book.position.set(-x,-.073,z)
  bell.scale.setScalar(size*1.15);book.scale.setScalar(size*.88)
  if(clear){
   camera.updateMatrixWorld()
   const depth=-bell.position.set(0,-.073,-.55).applyMatrix4(camera.matrixWorldInverse).z
   const span=depth*Math.tan(camera.fov*Math.PI/360)*camera.aspect
   bell.position.set(.76*span,-.073,-.55)
   bell.scale.setScalar(Math.min(.85,depth*.042,span*.34))
  }
  book.rotation.y=.31+.15*Math.exp(-5*Math.max(0,t-bookTime))
  const u=Math.max(0,t-hitTime)
  knob.position.y=-.102*Math.sin(Math.PI*Math.min(1,u/.23))
  shell.rotation.z=.022*Math.sin(94*u)*Math.exp(-8*u)
  brass.emissive.setHex(0xffb453);brass.emissiveIntensity=(hover===bell?.115:0)+.22*Math.exp(-7*u)
 }
}
