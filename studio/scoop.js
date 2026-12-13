import * as T from 'three'
import {sound} from './sound.js'

// The two hands share a camera-facing workspace. Heights, speed and gravity are
// expressed in 800 units per view height, independently of pixel density/FOV.
export function iceHand({camera,canvas,scene,part,steel,gold,frost,geo,bucket,prep,piles,doors,hint,chooseWare,label}){
 const rack=new T.Group(),hand=new T.Group(),tool=new T.Group()
 scene.add(rack,hand);hand.add(tool)
 hand.matrixAutoUpdate=false
 const scoop=new T.Group()
 const inox=steel.clone();inox.side=T.DoubleSide;inox.roughness=.27
 const grip=new T.MeshStandardMaterial({color:0x351910,roughness:.37})
 const tube=(x,y,r,l,m)=>{
  const o=part(scoop,new T.CylinderGeometry(r,r,l,28),m,x,y,0)
  o.rotation.z=Math.PI/2;return o
 }
 // U-section, open at the leading edge. The handle is on the right.
 const pan=part(scoop,new T.CylinderGeometry(26,30,130,42,1,true,Math.PI,Math.PI),inox,65,0,0)
 pan.rotation.z=Math.PI/2
 part(scoop,new T.CircleGeometry(26,42,Math.PI,Math.PI),inox,130,0,0).rotation.y=-Math.PI/2
 for(const s of [-1,1])tube(65,0,1.6,130,steel).position.z=s*28
 tube(144,-8,7,40,steel);tube(196,-8,10,81,grip)
 for(const x of [155,163,231])tube(x,-8,11,4,gold)
 part(scoop,new T.TorusGeometry(9,2,8,28),gold,243,-8,0)
 scoop.rotation.x=.55
 tool.add(scoop)
 const resting=scoop.clone()
 resting.scale.setScalar(.0076);resting.position.set(4.73,3.32,.56);rack.add(resting)
 label(5.68,3.015,.63,1.65,.192,'冰铲')
 const pick=part(scene,new T.BoxGeometry(2.13,.59,.63),new T.MeshBasicMaterial({visible:false}),5.67,3.23,.53)
 pick.userData={action:{scoop:true},title:'冰铲 · 点击拿起'}
 const V=T.Vector3,spot=new V(),previous=new V(),rim=new V(),cursor=new V()
 const load=[],loose=[]
 const pieceMat=frost.clone();pieceMat.opacity=.93
 const clamp=T.MathUtils.clamp
 let equipped=false,mode='',kind=0,tilt=0,goal=0,start=0,travel=0,miss=0,opening=0,old=''
 const status=()=>{
  const s=[equipped?1:0,load.length,Math.round(tilt*180/Math.PI),miss].join(':')
  if(s!==old){canvas.dataset.scoop=s;old=s}
 }
 function point(e){
  const b=canvas.getBoundingClientRect()
  return cursor.set((e.clientX-b.left-b.width/2)*800/b.height,(b.top+b.height/2-e.clientY)*800/b.height,0)
 }
 function projected(p){
  p.project(camera)
  return p.set(p.x*400*camera.aspect,p.y*400,0)
 }
 function reset(full=false){
  equipped=false;mode='';tilt=goal=0;hand.visible=false;rack.visible=true
  for(const b of [...load,...loose])b.obj.removeFromParent()
  load.length=loose.length=0
  piles.flat().forEach(m=>m.visible=true)
  if(full)miss=0
  status()
 }
 reset()
 function take(e){
  if(bucket.where!=='hand'){hint('先拿起冰桶，再取冰铲');return}
  if(equipped){reset();hint('冰铲已挂回');return}
  equipped=true;hand.visible=true;rack.visible=false
  spot.copy(point(e));tool.position.copy(spot)
  hint('按住划过冰堆 · 松开提铲 · 再向上拖动抬柄')
 }
 function press(e,action){
  const p=point(e)
  if(action?.scoop){take(e);return}
  if(!equipped){
   hint(bucket.where==='hand'?'先拿右上方的冰铲':'先拿冰桶，再取上方冰铲');return
  }
  if(action?.kind!=null){
   if(prep.stock>=6){hint('冰桶已满');return}
   if((load.length||loose.some(b=>b.air))&&kind!==action.kind||
      (prep.stock||+document.querySelector('#extras input').value)&&prep.kind!==action.kind){
    hint('先用完当前冰型');return
   }
   kind=action.kind;mode='dig';goal=tilt=0;travel=0
   spot.copy(p);previous.copy(p)
   hint('按住扫过冰块 · 松开提铲')
  }else{
   if(!load.length){hint('按住划过冰堆取冰 · 右键挂回');return}
   mode='tip';start=p.y;goal=0
   spot.copy(p)
   hint('向上抬柄倾倒 · 下压收铲')
  }
 }
 function dig(p){
  const dir=p.clone().sub(previous),len=dir.length()
  if(len<.01)return
  dir.divideScalar(len)
  // Swept contact along the mouth, rather than pointer event count.
  const contacts=[]
  for(const m of piles[kind]){
   if(!m.visible)continue
   const delta=projected(m.getWorldPosition(new V())).sub(previous)
   const along=clamp(delta.dot(dir),0,len)
   if(delta.addScaledVector(dir,-along).length()<clamp(17*camera.aspect,11,22))contacts.push({m,along})
  }
  const step=clamp(15*camera.aspect,10,21)
  for(const {m,along} of contacts.sort((a,b)=>a.along-b.along)){
   if(load.length>=4||travel+len<step*.48)break
   if(travel+along<0)continue
   m.visible=false
   const obj=part(tool,geo[kind],pieceMat,110-load.length*30,-4,0)
   obj.scale.setScalar(kind?65:75);obj.rotation.copy(m.rotation)
   load.push({obj,x:obj.position.x,v:0,source:m})

   travel-=step
   sound(10+load.length%3,.16,.65)
  }
  travel=Math.min(step,travel+len)
  previous.copy(p)
 }
 function move(e){
  if(!equipped)return
  const p=point(e)
  if(mode==='tip'){goal=clamp((p.y-start)*.014,0,1.48);return}
  if(mode==='dig')dig(p)
  spot.copy(p)
 }
 function release(){
  if(!equipped)return
  if(mode==='dig')hint(load.length?'已铲 '+load.length+' 块 · 移到桶口上方，再按住向上抬柄':'沿冰堆划动，铲口要扫过冰块')
  if(mode==='tip')hint(load.length?'抬高手柄或滚轮倾倒':'桶中 '+prep.stock+' 块 · 右键挂回')
  mode='';goal=0
 }
 function wheel(e){
  if(!equipped||!load.length||mode==='dig')return
  goal=clamp(goal-e.deltaY*.004,0,1.48);hint('铲口倾角 '+Math.round(goal*180/Math.PI)+'° · 向下滚动回正')
 }
 function drop(b){
  const c=Math.cos(tilt),s=Math.sin(tilt)
  hand.add(b.obj);b.obj.rotation.z+=tilt
  b.obj.position.set(spot.x+5*s,spot.y-5*c,0)
  b.vx=-c*b.v;b.vy=-s*b.v;b.air=true;b.life=0
  loose.push(b)
 }
 function step(dt){
  tilt=T.MathUtils.damp(tilt,goal,16,dt)
  tool.rotation.z=tilt
  // Gravity along the shovel, static friction and backing against the heel.
  for(let i=load.length-1;i>=0;i--){
   const b=load[i],mu=[.33,.14,.26][kind]
   b.v=Math.max(0,b.v+dt*1260*(Math.sin(tilt)-mu*Math.cos(tilt)))
   b.x-=b.v*dt
   if(i<load.length-1&&b.x<load[i+1].x+29){b.x=load[i+1].x+29;b.v=load[i+1].v}
   b.obj.position.x=b.x
   if(kind===1)b.obj.rotation.z+=b.v*dt/14
   if(b.x<=0){load.splice(i,1);drop(b)}
  }
  for(let i=loose.length-1;i>=0;i--){
   const b=loose[i],p=b.obj.position,was=p.y
   b.life+=dt;b.vy-=1390*dt;p.y+=b.vy*dt;p.x+=b.vx*dt
   b.obj.rotation.z+=b.vx*dt*.021
   if(b.air&&was<rim.y)b.air=false
   if(b.air&&was>=rim.y&&p.y<rim.y){
    const dx=p.x-rim.x
    if(Math.abs(dx)<opening-8&&prep.stock<6&&bucket.where==='hand'){
     if(!prep.stock){prep.kind=kind;chooseWare(Math.max(0,prep.cup),kind)}
     prep.stock++;b.obj.removeFromParent();loose.splice(i,1)
     sound(11,.44,-1.1);hint('桶中 '+prep.stock+' 块 · 右键挂回冰铲');continue
    }
    if(Math.abs(dx)<opening+11){
     b.vx=Math.sign(dx||1)*175;b.vy=Math.abs(b.vy)*.32;p.y=rim.y+1
     sound(1,.22,-1)
    }
    b.air=false
   }
   if(p.y< -354&&b.vy<0){
    p.y=-354
    if(!b.landed){miss++;b.landed=true;hint('冰块落在桶外 · 桶中 '+prep.stock+' 块')}
    if(b.vy< -95)sound(10,.21,clamp(p.x/330,-1,1))
    b.vy*=-.29;b.vx*=.58
   }
   if(b.life>2.4){b.obj.removeFromParent();loose.splice(i,1)}
  }
 }
 function tick(dt){
  if(!equipped)return
  if(bucket.where!=='hand'||doors[1].u<.2&&mode==='dig'){reset();return}
  camera.updateMatrixWorld();scene.updateWorldMatrix(true,false)
  const depth=5.12,scale=depth*Math.tan(camera.fov*Math.PI/360)/400
  hand.matrix.copy(scene.matrixWorld).invert().multiply(camera.matrixWorld)
   .multiply(new T.Matrix4().makeTranslation(camera.projectionMatrix.elements[8]*scale*400*camera.aspect,0,-depth))
   .scale(new V(scale,scale,scale))
  hand.matrixWorldNeedsUpdate=true;tool.position.copy(spot)
  if(bucket.obj){
   let vessel
   bucket.obj.traverse(m=>{if(m.userData.cold===0)vessel=m.parent})
   if(vessel){
    projected(rim.copy(vessel.localToWorld(new V(0,.86,0))))
    opening=Math.abs(projected(vessel.localToWorld(new V(.505,.86,0))).x-rim.x)
   }
  }
  const n=Math.ceil(dt*120)
  for(let i=0;i<n;i++)step(dt/n)
  if(!load.length&&!mode)goal=0
  if(!load.length&&!loose.some(b=>b.air)&&mode!=='dig'){
   for(const row of piles)for(const m of row)m.visible=true
  }
  status()
 }
 return {pick,press,move,release,wheel,reset,tick,get active(){return equipped}}
}
