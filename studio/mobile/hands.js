import {registerDesk,center} from '../worktop.js'
import {cup} from '../vessels.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {sound} from '../sound.js'
const $=s=>document.querySelector(s)
const clamp=T.MathUtils.clamp
// The hand holds inventory, not one item per ingredient type. The counter
// uses separate upright rigid bodies, including a fixed collider for the glass.
export function hands({ticket,room,canvas,camera,entries,bench,choose,current,ready,hint,back,turning,turnBack}){
 const hand=[],rail=$('#palm'),belt=$('#belt'),mouse=new T.Vector2(),ray=new T.Raycaster()
 const world=new R.World({x:0,y:-13,z:0});world.timestep=1/90
 const fixed=world.createRigidBody(R.RigidBodyDesc.fixed())
 const wall=(x,y,z,w,h,d)=>world.createCollider(R.ColliderDesc.cuboid(w,h,d).setTranslation(x,y,z).setFriction(.79),fixed)
 wall(0,-.184,0,6,.11,4)
 for(const sign of [-1,1]){
  wall(5.37*sign,1,0,.05,3,4)
  wall(0,1,sign*3.25,.05+5.4,3,.05)
 }
 let blocker,previous
 function clearSpace(){
  if(previous===cup){
   const p=blocker.translation()
   if(p.x!==Math.fround(center.x)||p.z!==Math.fround(center.z))blocker.setTranslation({x:center.x,y:cup.lip/2,z:center.z})
   return
  }
  if(blocker)world.removeCollider(blocker,true)
  previous=cup
  blocker=world.createCollider(R.ColliderDesc.cylinder(cup.lip/2,(cup.r1+cup.wall)*1.068).setTranslation(center.x,cup.lip/2,center.z),fixed)
 }
 let selected,lag=0,active=true,visited=false
 for(const e of entries){
  e.where='rack'
  const s=e.slot
  e.radius=[.36,.326,.30,.55,.32,.53,.53,.54][s]
  e.height=[2.38,2.13,1.95,1.2,2.25,.55,.65,.36][s]
  e.key=s+'-'+e.id
 }
 const occupied=e=>e.where!=='rack'
 function ui(){
  ticket.update()
  belt.hidden=!hand.length||!active
  rail.replaceChildren()
  for(const e of hand){
   const b=document.createElement('button')
   b.textContent=e.name;b.dataset.key=e.key;b.setAttribute('aria-pressed',e===selected)
   b.onclick=()=>{selected=e;ui();prompt()}
   rail.append(b)
  }
  $('#heldCount').textContent='手中 '+hand.length
  canvas.dataset.placed=entries.filter(e=>e.where==='table').map(e=>e.key).join(',')
 }
 const prompt=()=>hint(back()?'继续取物 · 转回吧台自动排好':'按住使用 · 右键拿起后可带回酒柜')
 function aim(ev){
  const box=canvas.getBoundingClientRect()
  mouse.set((ev.clientX-box.left)*2/box.width-1,1-(ev.clientY-box.top)*2/box.height)
  ray.setFromCamera(mouse,camera)
 }
 function itemAt(){
  let o=ray.intersectObjects(entries.filter(e=>e.where==='table'&&e.obj.visible).map(e=>e.obj),true)[0]?.object
  while(o&&!o.userData.deskKey)o=o.parent
  return o&&entries.find(e=>e.key===o.userData.deskKey)
 }
 function model(e){
  if(e.obj)return
  const obj=new T.Group();bench.attachProp(obj)
  obj.userData.deskKey=e.key;e.obj=obj
  registerDesk(obj,e.radius,e.radius,{name:e.key,active:()=>e.where==='table',tap:()=>lift(e),rigid:true,
   move(x,z){
    e.body.setTranslation({x,y:e.body.translation().y,z},true)
    e.body.setLinvel({x:0,y:0,z:0},true)
   }})
  if(e.slot<3){
   const {mesh,stock}=bench.replica(e.slot,e.id)
   mesh.position.y=e.height/2;obj.add(mesh);e.stock=stock
  }else{
   const clone=e.group.children[0].clone()
   clone.visible=true
   const wrap=new T.Group();wrap.add(clone);obj.add(wrap)
   if(e.slot===7)clone.children[0].rotation.x=0
   if(e.slot===5)wrap.rotation.x=-1.24
   if(e.slot===6)wrap.rotation.x=-1.15
   const box=new T.Box3().setFromObject(wrap),size=box.getSize(new T.Vector3())
   const scale=Math.min(2*e.radius/size.x,2*e.radius/size.z,e.height/size.y)
   wrap.scale.setScalar(scale)
   wrap.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale)
   e.height=size.y*scale
   if(e.slot===4||e.slot===6){
    const hit=new T.Mesh(new T.BoxGeometry(e.slot===4?.32:.86,e.height,.42),new T.MeshBasicMaterial({visible:false}))
    obj.add(hit)
   }
  }
  obj.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=true})
 }
 function unplace(e){
  e.obj.userData.placed=false
  if(e.body){world.removeRigidBody(e.body);e.body=null}
  if(current(e.slot)===e.id)choose(e.slot,e.id,false)
 }
 function lift(e){
  if(!ready())return
  if(e.where==='hand'){
   if(!back())return
   hand.splice(hand.indexOf(e),1);selected=hand.at(-1)
   e.where='rack';e.obj.visible=false
   e.bodyRack.setEnabled(true);e.bodyRack.setTranslation({x:e.home.x,y:e.home.y+e.half+.105,z:0},true)
   e.bodyRack.setLinvel({x:0,y:0,z:0},true)
   sound(5,.2);ui();hint(e.name+' 已归位');return
  }
  if(e.where==='table')unplace(e)
  else e.bodyRack.setEnabled(false)
  model(e)
  if(e.where==='rack')e.obj.position.copy(e.group.getWorldPosition(new T.Vector3()))
  e.where='hand';hand.push(e);selected=e;e.fade=1
  sound(e.slot<3?3:6,.18);ui();prompt()
 }
 // Three staggered bottle rows behind two rows of tools and garnishes.
 // Repack on return only, never under a pointer during a pour.
 function arrange(){
  const all=entries.filter(e=>e.where!=='rack')
  const bottles=all.filter(e=>e.slot<3)
  const small=all.filter(e=>e.slot>=3).sort((a,b)=>b.height-a.height)
  const cols=camera.aspect<1.23?2:3
  // Keep the starboard foreground free for the record player.
  const gap=1.43+Math.max(0,cup.r1-.713)
  const slots=[]
  for(const z of [.82,2.02]){
   slots.push([-gap,z])
   if(gap<1.54&&camera.aspect>1.45)slots.push([gap,z])
   for(let j=1;j<cols;j++)slots.push([-gap-j*1.14,z])
  }
  // Reserve the remaining positions for large orders, inside the bar rails.
  for(let j=0;j<3;j++)slots.push([gap+j*1.14,-.15])
  for(const x of [-.62,.62])slots.push([x,2.56])
  for(const z of [.82,2.02])if(cols===2)slots.push([-gap-2.28,z])
  const rowCount=Math.ceil(bottles.length/(cols*2))
  bottles.forEach((e,i)=>{
   const n=rowCount>3?3:cols
   const row=Math.floor(i/(2*n)),side=i%2?1:-1,col=Math.floor(i/2)%n
   const step=n===3&&cols===2?.79:.91
   const x=side*(1.27+Math.max(0,cup.r1-.713)+col*step+(row%2?.18:0))
   place(e,new T.Vector3(x,e.height/2+.27,-.98-row*.86))
  })
  small.forEach((e,i)=>{
   const [x,z]=slots[i]
   place(e,new T.Vector3(x,e.height/2+.27,z))
  })
  selected=null;ui();prompt()
 }
 function place(e,p){
  if(e.where==='table'&&e.obj.userData.placed)return
  if(e.where==='table'){
   e.body.setTranslation({x:p.x,y:e.height/2-.072,z:p.z},true)
   e.body.setLinvel({x:0,y:0,z:0},true)
   return
  }
  e.body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).lockRotations().setCcdEnabled(true).setLinearDamping(1.2))
  const shape=e.slot===7?R.ColliderDesc.cuboid(.54,e.height/2,.38):R.ColliderDesc.cylinder(e.height/2,e.radius)
  world.createCollider(shape.setFriction(.69).setRestitution(e.slot<3?.14:.08).setDensity(e.slot<3?1:.53),e.body)
  e.obj.position.copy(p);e.obj.scale.setScalar(1);e.obj.quaternion.identity()
  e.where='table';hand.splice(hand.indexOf(e),1);selected=hand.at(-1);e.landing=true
  choose(e.slot,e.id,true);bench.anchor(e.slot,p)
 }
 function rack(e){
  if(e.where==='table'){hint(e.name+' 在吧台上，请先拿起');return}
  lift(e)
 }
 function down(ev){
  if(!active||back()||turning()||!ready())return
  aim(ev)
  const e=itemAt()
  if(!e)return
  ev.stopImmediatePropagation();ev.preventDefault()
  if(ev.button===2){lift(e);return}
  if(e&&ev.button===0){
   choose(e.slot,e.id,true);bench.anchor(e.slot,e.obj.position);bench.use(ev,e.slot)
  }
 }
 window.addEventListener('pointerdown',ev=>{if(ev.target===canvas)down(ev)},true)
 canvas.addEventListener('contextmenu',ev=>ev.preventDefault())
 canvas.addEventListener('pointermove',ev=>{
  if(ev.pointerType==='touch')return
  if(back()||turning()||!active)return
  aim(ev)
  if(!ready())return
  const e=itemAt()
  if(e)hint(e.name+(e.stock?' · '+bench.remaining(e.slot,e.id).toFixed(1)+' ml':'')+' · 左键使用 / 右键拿起或拖动')
 },true)
 function tick(dt,on){
  clearSpace()
  if(active!==on){active=on;ui()}
  if(!on)return
  if(back())visited=true
  if(visited&&!back()&&!turning()){
   visited=false
   if(hand.length)arrange()
  }
  lag+=dt
  while(lag>=world.timestep){lag-=world.timestep;world.step()}
  for(const e of entries){
   if(!e.obj)continue
   if(e.where==='table'){
    const p=e.body.translation()
    e.obj.visible=!bench.inUse(e.slot,e.id)
    e.obj.position.copy(p)
    const vel=e.body.linvel()
    e.obj.rotation.z=T.MathUtils.damp(e.obj.rotation.z,-clamp(vel.x*.018,-.07,.07),12,dt)
    e.obj.rotation.x=T.MathUtils.damp(e.obj.rotation.x,clamp(vel.z*.018,-.07,.07),12,dt)
    if(current(e.slot)===e.id)bench.anchor(e.slot,p)
    if(e.landing&&p.y<e.height/2-.047){
     sound(e.slot<3?5:6,.21,p.x*.45);e.landing=false
    }
   }else if(e.where==='hand'){
    const carrying=e.slot===3&&back()
    e.obj.visible=carrying||e===selected
    if(!e.obj.visible)continue
    const depth=5.7,h=depth*Math.tan(camera.fov*Math.PI/360)
    const withBucket=back()&&hand.some(item=>item.slot===3)
    const sx=carrying?-.78:withBucket?.79-2*ticket.space:ticket.space?.82-2*ticket.space:-.78
    const dest=new T.Vector3(h*camera.aspect*(camera.projectionMatrix.elements[8]+sx),-h*(carrying?.14:.49),-depth).applyQuaternion(camera.quaternion).add(camera.position)
    e.obj.position.lerp(dest,1-Math.exp(-dt*16))
    e.obj.quaternion.copy(camera.quaternion);if(carrying)e.obj.rotateX(.32);else e.obj.rotateZ(.09)
    e.obj.scale.setScalar((carrying?Math.min(.43,camera.aspect*.33):ticket.space?.39:.50)*h/Math.max(1,e.height))
   }
   if(e.stock&&e.obj.visible){
    const ml=bench.remaining(e.slot,e.id)
    if(e.stock.ml!==ml)e.stock.refill(ml)
    e.stock.step(dt)
   }
  }
 }
 function clear(only){
  if(!only)ticket.clear()
  for(const e of entries){
   if(only&&![5,6].includes(e.slot))continue
   if(e.where==='table')unplace(e)
   e.where='rack';e.bodyRack.setEnabled(true);if(e.obj)e.obj.visible=false
  }
  for(let i=hand.length-1;i>=0;i--)if(hand[i].where!=='hand')hand.splice(i,1)
  selected=hand.at(-1);visited=false;ui()
 }
 ui()
 function prepare(parts,ice,trim,stir){
  const keys=new Set(parts.map(p=>p.i+'-'+p.id))
  
  if(stir)keys.add('4-0')
  trim.forEach((id,i)=>{if(id!=null)keys.add((i+5)+'-'+id)})
  for(const e of entries)if(keys.has(e.key)&&e.where==='rack'){
   model(e);e.bodyRack.setEnabled(false);e.where='hand';hand.push(e)
  }
  arrange()
  hint('已按配方备料 · '+(ice?'先加入 '+ice+' 块冰':'将酒瓶提到杯沿，向下倾倒'))
 }
 return {tick,rack,clear,prepare}
}

