import {glide} from './sound.js'
import * as T from 'three'

const items=new Map()
export let center=new T.Vector3()
export function registerDesk(root,rx,rz=rx,options={}){
 items.set(root,{root,rx,rz,...options})
}
function visible(obj){
 for(;obj;obj=obj.parent)if(!obj.visible)return false
 return true
}
function extent(item,axis){
 const r=axis==='x'?item.rx:item.rz
 return typeof r==='function'?r():r*item.root.scale[axis]
}
export function worktop(canvas,camera,glass,radius,ready){
 center=glass.position
 registerDesk(glass,radius,radius,{name:'glass'})
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0)),point=new T.Vector3()
 const active=i=>visible(i.root)&&(!i.active||i.active())
 let drag
 function aim(e){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
 }
 function down(e){
  if(drag||e.target!==canvas||!(e.button===2||e.button===0&&e.shiftKey)||!ready())return
  aim(e)
  const roots=[...items.values()].filter(active).map(i=>i.root)
  const hit=ray.intersectObjects(roots,true).find(h=>visible(h.object)&&h.object.material.visible!==false&&h.object.geometry.type!=='PlaneGeometry')
  if(!hit)return
  let root=hit.object
  while(root&&!items.has(root))root=root.parent
  if(!root)return
  // Move on the horizontal plane through the point actually grabbed.
  plane.constant=-hit.point.y
  drag={item:items.get(root),id:e.pointerId,x:e.clientX,y:e.clientY,offset:root.position.clone().sub(hit.point),tap:e.button===2}
  e.stopImmediatePropagation();e.preventDefault();canvas.setPointerCapture(e.pointerId)
 }
 function move(e){
  if(!drag||e.pointerId!==drag.id)return
  e.stopImmediatePropagation()
  if(!ready()||!active(drag.item)){end();return}
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return
  aim(e)
  if(!ray.ray.intersectPlane(plane,point))return
  point.add(drag.offset)
  const a=drag.item,p=a.root.position
  const oldX=p.x,oldZ=p.z
  const others=[...items.values()].filter(b=>b!==a&&active(b))
  const rear=a.rigid?-3.16+extent(a,'z'):-4.6
  const targetZ=T.MathUtils.clamp(point.z,rear,Math.min(2.6,3.16-extent(a,'z')))
  const depth=-new T.Vector3(0,-.073,Math.max(p.z,targetZ)+extent(a,'z')).applyMatrix4(camera.matrixWorldInverse).z
  const span=depth*camera.aspect*Math.tan(camera.fov*Math.PI/360)
  const edge=Math.max(.2,Math.min(5.28,span*.965)-extent(a,'x'))
  const dx=T.MathUtils.clamp(point.x,-edge,edge)-p.x,dz=targetZ-p.z
  const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.075)
  function slide(axis,d){
   const other=axis==='x'?'z':'x'
   for(const b of others){
    const q=b.root.position
    if(Math.abs(p[other]-q[other])>=extent(a,other)+extent(b,other))continue
    const gap=p[axis]-q[axis]
    if(Math.abs(gap+d)<extent(a,axis)+extent(b,axis)&&Math.abs(gap+d)<Math.abs(gap))return
   }
   p[axis]+=d
  }
  for(let i=0;i<steps;i++){slide('x',dx/steps);slide('z',dz/steps)}
  const dist=Math.hypot(p.x-oldX,p.z-oldZ)
  if(dist<.00001)return
  const seconds=Math.max(.008,(e.timeStamp-(drag.time??e.timeStamp-16))*.001)
  drag.time=e.timeStamp;drag.speed=.65*(drag.speed||0)+.35*dist/seconds
  glide(a.name,p.x,drag.speed)
  canvas.dataset.sliding=''
  a.move?.(p.x,p.z)
  a.root.userData.placed=drag.moved=true
  canvas.dataset.lastMove=[a.name,p.x.toFixed(2),p.z.toFixed(2)].join(':')
 }
 function end(e){
  if(!drag||e&&e.pointerId!==drag.id)return
  const d=drag;drag=null
  delete canvas.dataset.sliding
  if(d.moved)glide(d.item.name,d.item.root.position.x,d.speed,true)
  e?.stopImmediatePropagation()
  if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id)
  if(e?.type==='pointerup'&&!d.moved&&d.tap&&ready())d.item.tap?.()
 }
 window.addEventListener('pointerdown',down,true)
 window.addEventListener('pointermove',move,true)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,end,true)
 window.addEventListener('blur',()=>end())
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
}
