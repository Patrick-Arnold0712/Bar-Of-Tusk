import {prep,cellar} from '../cellar.js'
import {orderSlip} from './ticket.js'
import {typeface} from '../typeface.js'
import {hands} from './hands.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {shelf,trims} from '../menu.js'
import {sound} from '../sound.js'
const $=s=>document.querySelector(s)
export function cabinet({chooseWare,bench,canvas,camera,room,studio,assets,tools,current,choose,counts,ready}){
 const scene=new T.Group();room.add(scene)
 scene.position.set(0,4,42);scene.rotation.y=Math.PI
 const lamp=new T.PointLight(0xffd7a1,9,13);lamp.position.set(0,3,5);scene.add(lamp)
 const world=new R.World({x:0,y:-17,z:0});world.timestep=1/90
 const fixed=world.createRigidBody(R.RigidBodyDesc.fixed())
 const entries=[],ray=new T.Raycaster(),cursor=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,0,1),-1.4)
 let elapsed=0
 const gold=new T.MeshStandardMaterial({color:0xc19153,metalness:.88,roughness:.24})
 const black=new T.MeshStandardMaterial({color:0x061517})
 const paint=(w,h,fn)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=12;return tex
 }
 const wood=new T.MeshStandardMaterial({map:paint(1024,256,(c,w,h)=>{
  c.fillStyle='#221311';c.fillRect(0,0,w,h)
  for(let k=0;k<1500;k++){
   const y=Math.random()*h;c.strokeStyle=k%2?'#1d0c081a':'#fbaf640a';c.beginPath()
   for(let x=0;x<=w;x+=8)c.lineTo(x,y+Math.sin(x*.013+y*.11)*2.3+Math.random()*.6)
   c.stroke()
  }
 }),roughness:.42,envMapIntensity:.18,bumpScale:.0025})
 wood.bumpMap=wood.map
 function box(x,y,z,w,h,d,mat){
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.036,w*.2,h*.2,d*.2)),mat);m.position.set(x,y,z);scene.add(m);return m
 }
 function panel(x,y,z,w,h,tex){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
  m.position.set(x,y,z);scene.add(m);return m
 }
 function label(x,y,z,w,h,text,color='#efdbad'){
  // Match the texture aspect to the plaque so ideographs keep square strokes.
  const a=Math.ceil(128*w/h)
  return panel(x,y,z,w,h,paint(Math.min(2048,a),128,(c,W,H)=>{
   const chinese=/[\u3400-\u9fff]/.test(text)
   const family=chinese?typeface:'Georgia,serif'
   const size=chinese?103:106
   c.font=(chinese?'600 ':'500 ')+size+'px '+family
   c.letterSpacing=chinese?'5px':'1px'
   const scale=Math.min(1,(W-9)/c.measureText(text).width)
   c.translate(W/2,H/2);c.scale(scale,scale)
   c.textAlign='center';c.textBaseline='middle'
   c.shadowColor='#0c0805';c.shadowBlur=4;c.shadowOffsetY=3
   c.fillStyle=color;c.fillText(text,0,5)
  }))
 }
 const light=paint(32,256,(c,w,h)=>{
  const gradient=c.createLinearGradient(0,0,0,h);gradient.addColorStop(0,'#ffc36b77');gradient.addColorStop(.07,'#f0a15355');gradient.addColorStop(.45,'#672b141a');gradient.addColorStop(1,'#08060866');c.fillStyle=gradient;c.fillRect(0,0,w,h)
 })
 const glow=new T.MeshBasicMaterial({color:0xffdb9e})
 const foot=paint(128,32,(c,w,h)=>{c.scale(4,1);const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#000e');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,32,32)})
 const liner=new T.MeshStandardMaterial({color:0x12201c,roughness:.89,metalness:.08,envMapIntensity:.12})
 function board(x,y,w){
  box(x,y-.005,-.13,w-.06,.014,1.51,liner)
  box(x,y-.13,-.12,w,.26,1.56,wood);box(x,y-.13,.68,w,.21,.05,black)
  box(x,y-.01,.72,w,.022,.025,gold);box(x,y-.257,.6,w,.014,.012,glow)
  world.createCollider(R.ColliderDesc.cuboid(w/2,.13,.76).setTranslation(x,y-.13,-.12),fixed)
 }
 const rows=[2.70,1.06,-.58,-2.22],bottom=-4.25
 box(0,1,-1.04,13.9,6.85,.2,wood);board(0,4.34,13.96)
 for(const x of [-6.9,4.45,6.9]){
  box(x,1,0,.17,6.85,1.57,wood);box(x,1,.8,.035,6.85,.02,gold)
  world.createCollider(R.ColliderDesc.cuboid(.085,3.42,.8).setTranslation(x,1,0),fixed)
 }
 for(const [j,y] of rows.entries()){
  board(-1.23,y,11.28);panel(-1.23,y+.69,-.91,11.18,1.37,light)
  box(-6.14,y+.68,.44,1.26,1.31,.07,black)
  for(const sign of [-1,1])box(-6.14,y+.68+sign*.51,.485,.86,.012,.015,gold)
  label(-6.14,y+.81,.49,1.15,.28,['基底','调和','风味','装饰'][j])
  label(-6.14,y+.46,.49,1.12,.17,['SPIRITS','MIXERS','CORDIALS','GARNISH'][j],'#dba565')
  box(-5.47,y+.68,0,.04,1.36,1.34,black)
  box(-5.47,y+.68,.69,.018,1.36,.02,gold)
  box(-1.24,y+1.317,.43,10.95,.019,.064,glow)
  const wash=new T.PointLight(0xffbc72,2.15,5,1.7)
  wash.position.set(-1.1,y+1.18,.92);scene.add(wash)
 }
 const stations=[1.71,-.255,-2.22]
 label(5.67,3.97,.28,1.92,.25,'器具');label(5.67,3.69,.28,1.9,.15,'T O O L S','#e2bd80')
 for(const y of stations){board(5.67,y,2.3);panel(5.67,y+.85,-.91,2.29,1.7,light)}
 function bottle(row,i){
  const g=new T.Group(),r=.237
  const path=[[0,0],[r*.9,0],[r,.048],[r,.68],[.184,.75],[.074,.87],[.067,1.12],[0,1.12]]
  const mat=new T.MeshPhysicalMaterial({color:row[2],clearcoat:1,roughness:.12})
  const skin=new T.MeshPhysicalMaterial({transparent:true,color:0xadc9c7,opacity:.22,clearcoat:1,depthWrite:false,roughness:.08})
  const shell=new T.Mesh(new T.LatheGeometry(path.map(a=>new T.Vector2(...a)),48),skin)
  shell.renderOrder=4;g.add(shell)
  path.splice(3);path.push([r,.678],[0,.678]);path.forEach(p=>p[0]*=.94)
  g.add(new T.Mesh(new T.LatheGeometry(path.map(a=>new T.Vector2(...a)),36),mat))
  const band=(r,h,y,m)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,36),m);o.position.y=y;g.add(o)}
  band(.076,.14,1.12,gold);band(.24,.29,.403,black)
  for(const y of [.075,.26,.545,.95])band(y>.8?.074:.242,.014,y,gold)
  const badge=label(0,.39,.244,.38,.088,row[1]);g.add(badge)
  g.add(label(0,.472,.244,.29,.05,'V E S P E R'))
  g.add(label(0,.312,.244,.19,.047,'N° 0'+(i+1)))
  band(.068,.025,1.211,black)
  return g
 }
 function add(slot,id,name,model,x,y,height,width){
  const group=new T.Group();group.add(model)
  const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
  const scale=Math.min(height/size.y,width/size.x,1/size.z)
  model.scale.multiplyScalar(scale);model.position.set(-center.x*scale,-(bounds.min.y+size.y/2)*scale,-center.z*scale)
  const half=size.y*scale*.5,wide=size.x*scale*.5
  model.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y+half+.01,0).lockRotations().setCcdEnabled(true))
  world.createCollider(R.ColliderDesc.cuboid(wide,half,Math.min(.46,size.z*scale*.5)).setRestitution(.16).setFriction(.66).setDensity(slot<3?4:1),body)
  const tag=label(x,y-.128,.725,slot<3?1.34:1.17,.247,name)
  if(slot<3){
   for(const sign of [-1,1])box(x+sign*.64,y-.13,.719,.012,.09,.012,gold)
  }
  const hit=new T.Mesh(new T.BoxGeometry(Math.max(wide*2,.78),Math.max(.9,half*2),.85),new T.MeshBasicMaterial({visible:false}))
  group.add(hit);scene.add(group)
  const mark=box(x,y+.013,.58,.69,.018,.022,glow)
  const e={bodyRack:body,mark,slot,id,name,group,half,home:{x,y},tag,hit,shadow:panel(x,y+.016,.49,1,.12,foot)}
  hit.userData.entry=e;entries.push(e)
 }
 shelf.forEach((group,k)=>group.forEach((row,j)=>add(k,j,row[0],bottle(row,j),-5.43+(j+.5)*9.8/group.length,rows[k],1.24,.62)))
 trims.forEach((group,k)=>group.forEach(([name],j)=>{
  const wrap=new T.Group(),item=assets[k][j].clone();wrap.add(item);item.visible=true
  add(5+k,j,name,wrap,-5.43+(j+4*k+.5)*9.8/8,rows[3],.92,.94)
 }))
 ;[3,4,7].forEach((slot,j)=>{
  const wrap=new T.Group(),obj=tools[slot].clone();obj.visible=true;obj.position.set(0,0,0);wrap.add(obj)
  if(slot===7)obj.rotation.x=.43
  add(slot,0,['冰桶','吧勺','抹布'][j],wrap,5.67,stations[j],1.35,1.44)
 })
 // Walnut housing, side walls and brass rails share the bar's world.
 const dark=new T.MeshStandardMaterial({color:0x071d1d,roughness:.39,metalness:.25,envMapIntensity:.21})
 box(0,4.54,0,14.4,.34,1.94,wood)
 box(0,4.41,1,14.32,.045,.06,gold)
 box(0,3,-1.75,80,27,.25,dark)
 box(0,-4.75,14,70,.2,34,wood)
 for(const side of [-1,1]){
  box(side*10,4,14,.24,32,36,dark)
  for(let z=0;z<34;z+=3){
   box(side*9.8,3,z,.18,20,.18,wood)
   box(side*9.67,3,z,.04,20,.026,gold)
   box(side*9.6,2,z+.8,.11,1.35,.15,glow)
  }
  box(side*8.35,2,-.4,.21,2.75,.21,glow)
  box(side*8.35,2,-.6,.42,3.1,.16,gold)
 }
 const sections=[],handles=[]
 function joint(kind,x,y,sign,name,w,h){
  const node=new T.Group();scene.add(node);node.position.set(x,y,.94)
  const j={node,kind,sign,name,u:0,v:0,to:0}
  const part=(a,b,z,l,k,d,m)=>{
   const o=box(a,b,z,l,k,d,m);node.add(o);o.userData.joint=j;handles.push(o);return o
  }
  if(kind==='hinge'){
   const pane=new T.MeshPhysicalMaterial({color:0x647c79,transparent:true,opacity:.063,roughness:.11,clearcoat:1,depthWrite:false})
   part(sign*w/2,0,0,w,h,.055,pane)
   for(const a of [.105,w-.105])part(sign*a,0,0,.137,h,.15,wood)
   for(const b of [-1,1]){
    part(sign*w/2,b*(h/2-.13),0,w,.26,.21,wood)
    part(sign*w/2,b*(h/2-.26),.105,w,.028,.04,gold)
    part(sign*.065,b*1.52,.1,.12,.45,.16,gold)
    part(sign*(w-.32),b*.4,.19,.085,.09,.3,gold)
   }
   part(sign*(w-.32),0,.34,.114,1.03,.126,gold)
  }else{
   part(0,0,0,w,h,.15,wood)
   part(0,0,.083,w-.22,h-.2,.04,dark)
   for(const sign of [-1,1]){
    part(0,sign*(h*.5-.152),.112,w-.32,.014,.018,gold)
    part(sign*(w*.5-.16),0,.112,.014,h-.3,.018,gold)
    part(sign*.35,-.39,.178,.055,.08,.16,gold)
   }
   part(0,-.39,.25,.88,.066,.085,gold)
   const title=label(0,.206,.122,Math.min(2.5,w-.32),.28,name)
   const sub=label(0,-.078,.122,Math.min(2.6,w-.34),.148,name==='鲜切水果'?'F R E S H   F R U I T':name==='清洁布'?'L I N E N':'B O T A N I C A L S','#d7b077')
   node.add(title,sub)
   j.front=node.children.slice()
   part(0,-h/2,-.69,w,.09,1.35,wood)
   for(const a of [-1,1])part(a*(w/2-.06),-h*.27,-.68,.085,h*.44,1.34,wood)
  }
  sections.push(j);return j
 }
 const left=joint('hinge',-6.9,1.78,1,'左柜门',5.64,4.99)
 const right=joint('hinge',4.45,1.78,-1,'右柜门',5.64,4.99)
 const fruits=joint('slide',-3.68,-1.51,1,'鲜切水果',6.3,1.39)
 const herbs=joint('slide',1.97,-1.51,1,'香草与果签',4.84,1.39)
 const cloth=joint('slide',5.67,-1.51,1,'清洁布',2.16,1.39)
 for(const e of entries){
  e.gate=e.slot<3?(e.home.x< -1.225?left:right):({5:fruits,6:herbs,7:cloth})[e.slot]
  if(e.gate?.kind==='slide'){
   // Recess the handle below the garnish, so it remains accessible from above.
   e.home.y+=.05
  }
 }
 let target=0,turn=0,grab=null,margin=0
 const hint=text=>$('#hint').textContent=navigator.maxTouchPoints?text.replaceAll('右键','长按').replace('左键使用','轻触使用').replace('或滚轮倾倒','倾倒'):text
 function face(back){
  if(back&&(!ready()))return
  if(!back)unit.scoop.reset()
  ticket.face(back)
  if(back&&!document.body.classList.contains('fold'))$('#fold').click()
  $('#belt').classList.toggle('byCabinet',back)
  target=back?1:0
  $('#shelf').textContent=back?'↶ 转回吧台':'转身 · 酒柜 ↷'
  hint(back?'连续取物 · 点击空位归还 · 转回自动摆放':'自动整理吧台 · 按住使用 · 右键拿起')
 }
 function open(i){face(true);if(target&&typeof i==='number')hint('寻找 '+counts(i)+' · 先打开柜门或抽屉')}
 function close(){face(false)}
 $('#shelf').onclick=()=>face(!target)
 window.addEventListener('keydown',ev=>{
  if(document.querySelector('dialog[open]')||ev.target.matches('select,input,textarea')||!ready()||grab)return
  if(ev.key==='Escape'&&unit.scoop.active){ev.stopImmediatePropagation();unit.scoop.reset();hint('冰铲已挂回');return}
  if(ev.key==='Escape'&&target){ev.stopImmediatePropagation();close()}
  if(['a','d','A','D'].includes(ev.key))face(!target)
 },true)
 function locate(ev){
  const rect=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(ev.clientX-rect.left)/rect.width-1,y:1-2*(ev.clientY-rect.top)/rect.height},camera)
 }
 const ticket=orderSlip(entries,canvas.parentElement)
 const hand=hands({ticket,room,canvas,camera,entries,bench,choose,current,ready,hint,back:()=>target===1,turning:()=>turn>0&&turn<1})
 const unit=cellar({camera,canvas,scene,box,label,wood,dark,gold,entries,hint,ray,chooseWare,ticket})
 const taken=e=>e.where!=='rack'
 const isOpen=e=>!e.gate||e.gate.u>.66
 function pick(){
  const hits=ray.intersectObjects([...unit.picks(),...handles,...entries.filter(e=>isOpen(e)).map(e=>e.hit)],false)
  return hits[0]?.object.userData
 }
 function lift(e){
  hand.rack(e)
  if(e.slot===3&&e.where==='hand')hint('打开下层冰柜 · 点击桶架上方的冰铲')
 }
 canvas.addEventListener('pointerdown',ev=>{
  if(!target&&!turn)return
  ev.stopImmediatePropagation();ev.preventDefault()
  if(ev.button===2&&unit.scoop.active){unit.scoop.reset();grab=null;hint('冰铲已挂回');return}
  if(turn<.99||grab||ev.button!==0)return
  locate(ev);const obj=pick()
  canvas.setPointerCapture(ev.pointerId)
  grab={...obj,x:ev.clientX,y:ev.clientY,id:ev.pointerId,start:obj?.joint?.u,moved:false}
  if(obj?.action?.scoop||obj?.action?.kind!=null||unit.scoop.active&&!obj?.door){
   grab.usingScoop=true;unit.scoop.press(ev,obj?.action);return
  }
  if(grab.door){grab.start=grab.door.u;hint(grab.title)}

  if(grab.joint)hint(grab.joint.name+' · '+(grab.joint.kind==='slide'?'下拉打开，上推关闭':'左右拖动开合'))
 },true)
 canvas.addEventListener('pointermove',ev=>{
  if(!target&&!turn)return
  ev.stopImmediatePropagation()
  if(turn<.99)return
  locate(ev)
  if(grab?.usingScoop||!grab&&unit.scoop.active){unit.scoop.move(ev);canvas.style.cursor='grabbing';return}
  if(!grab){
   const h=pick();canvas.style.cursor=h?'grab':'move'
   if(h?.action?.kind!=null&&entries.find(e=>e.slot===3).where!=='hand')hint('先拿起冰桶，再从冰柜铲冰');else if(h?.title)hint(h.title);else if(h)hint(h.entry?h.entry.name+(taken(h.entry)?' · 点击空位归还':' · 拿到手中'):h.joint.name+' · 拖动或点击开合')
   return
  }
  const dx=ev.clientX-grab.x,dy=ev.clientY-grab.y
  if(Math.hypot(dx,dy)>5)grab.moved=true
  if(grab.door){grab.door.target=T.MathUtils.clamp(grab.start+dy/(ev.pointerType==="touch"?52:90),0,1);return}
  if(grab.action)return
  const j=grab.joint
  if(j){
   const travel=j.kind==='slide'?dy/(ev.pointerType==="touch"?48:75):-dx*j.sign/(ev.pointerType==="touch"?72:135)
   j.to=T.MathUtils.clamp(grab.start+travel,0,1)
  }else if(grab.entry&&dy>32){lift(grab.entry);grab=null}
  else if(!grab.entry&&Math.abs(dx)>85){close();grab=null}
 },true)
 canvas.addEventListener('pointerup',ev=>{
  if(!grab)return
  if(grab.usingScoop){unit.scoop.release();grab=null;return}
  if(grab.door){const d=grab.door;d.target=grab.moved?Number(d.target>.45):Number(d.target<.5);sound(5,.3);grab=null;return}
  if(grab.action){locate(ev);unit.finish(grab.action,true);grab=null;return}
  const {joint:j,entry:e,moved}=grab;grab=null
  if(j)j.to=moved?Number(j.to>.45):Number(j.to<.5)
  else if(e)lift(e)
 },true)
 const cancel=()=>{unit.cancel();if(grab?.joint)grab.joint.to=Number(grab.joint.u>.5);grab=null}
 canvas.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel)
 canvas.addEventListener('wheel',ev=>{if(turn||target){ev.stopImmediatePropagation();ev.preventDefault();unit.scoop.wheel(ev)}},{capture:true,passive:false})
 function tick(dt,active){
  if(!active){if(target){ticket.face(false);$('#belt').classList.remove('byCabinet')};cancel();turn=target=0;$('#shelf').textContent='转身 · 酒柜 ↷'}
  turn=T.MathUtils.clamp(turn+(target?1:-1)*dt*1.26,0,1)
  const u=turn*turn*(3-2*turn)
  camera.fov=T.MathUtils.lerp(17,43,u);camera.updateProjectionMatrix()
  if(u){
   if(target||turn===1)margin=ticket.space
   const space=margin
   const dist=Math.max(14.5,19.6/(camera.aspect*(1-space)))
   if(space){
    camera.projectionMatrix.elements[8]+=u*space
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   }
   const tilt=T.MathUtils.lerp(Math.asin(-camera.getWorldDirection(cursor).y),.247,u)
   camera.position.lerp(new T.Vector3(0,4.25+dist*Math.sin(.247),42-dist*Math.cos(.247)),u)
   const yaw=u*Math.PI
   camera.lookAt(camera.position.clone().add(new T.Vector3(Math.sin(yaw)*Math.cos(tilt),-Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt))))
  }
  scene.visible=turn>0
  if(turn){
   elapsed+=dt
   while(elapsed>=world.timestep){
    elapsed-=world.timestep
    for(const j of sections){
     const spring=j.kind==='slide'?130:83
     j.v+=world.timestep*(spring*(j.to-j.u)-13*j.v)
     j.u+=world.timestep*j.v
     if(j.u<0||j.u>1){
      if(Math.abs(j.v)>.46)sound(5,.17,j.node.position.x*.25)
      j.v*=-.13;j.u=T.MathUtils.clamp(j.u,0,1)
     }
     if(j.kind==='slide'){j.node.position.z=.94+1.62*j.u;for(const o of j.front){o.userData.base??=o.position.y;o.position.y=o.userData.base-.96*j.u}}
     else j.node.rotation.y=-j.sign*1.64*j.u
    }
    world.step()
   }
   for(const e of entries){
    const visible=!taken(e),z=e.gate?.kind==='slide'?e.gate.u*1.62:0
    e.group.visible=e.shadow.visible=visible;e.mark.visible=!visible||counts(e.slot)===e.name
    e.group.position.copy(e.bodyRack.translation());e.group.position.z+=z
    e.tag.visible=e.gate?.kind!=='slide'||e.gate.u>.66
    e.tag.material.opacity=visible?1:.69;e.shadow.position.z=.49+z
   }
  }
  hand.tick(dt,active)
  unit.tick(dt)
 }
 return {open,tick,close,order:ticket.order,prepare:hand.prepare,clear(only){if(!only)unit.reset();hand.clear(only)},get opened(){return !!(target||turn)}}
}

