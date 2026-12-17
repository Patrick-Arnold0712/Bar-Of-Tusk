import {finish,turned,detail,bead} from '../detailing.js'
import {cup} from '../vessels.js'
import {prep} from '../cellar.js'
import {evaluate} from '../tasting.js'
import {typeface} from '../typeface.js'
import {shelf,trims} from '../menu.js'
import {counter,towel} from '../counter.js'
import {reservoir} from '../reservoir.js'
import {jets,discharge} from '../jet.js'
import {fixtures} from '../props.js'
import {sound,movement,scrape} from '../sound.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const $=s=>document.querySelector(s)
const specs=[
 ['龙舌兰酒','TEQUILA',45,0x86b5bc,32],['橙汁','ORANGE',120,0xff9406,58],['石榴糖浆','GRENADINE',15,0x9b1230,11],
 ['冰块','ICE',4],['吧勺','STIR'],['青柠片','LIME'],['薄荷','MINT'],['抹布','CLOTH']
]
const clamp=T.MathUtils.clamp
function part(parent,g,m,y=0){
 const obj=new T.Mesh(g,m);obj.position.y=y;obj.castShadow=true;parent.add(obj);return obj
}
function bottle(id){
 const [,name,,color]=specs[id],root=new T.Group()
 const metal=new T.MeshStandardMaterial({color:0xe6b86c,metalness:.78,roughness:.24})
 finish(metal,'turned',.001)
 const body=new T.MeshPhysicalMaterial({color:0xc5e0df,transparent:true,opacity:.18,depthWrite:false,roughness:.11,clearcoat:1,clearcoatRoughness:.065,specularIntensity:1.8})
 // Reflect the narrow studio softboxes, keeping the center optically clear.
 body.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 V=normalize(vViewPosition);
   float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.);
   vec3 ray=reflect(-V,normal);
   float key=exp(-pow(abs((ray.x+.83)*18.),2.))*smoothstep(-.1,.35,ray.z);
   float edge=exp(-pow(abs((ray.x-.93)*28.),2.))*smoothstep(-.25,.25,ray.z);
   vec3 reflection=vec3(1.2,.88,.58)*key+vec3(.71,1.,1.2)*edge;
   outgoingLight=outgoingLight*.51+reflection+rim*vec3(.66,.81,.86);
   diffuseColor.a=clamp(.075+.7*rim+.49*key+.4*edge,.07,.9);
   #include <opaque_fragment>
  `)
 }
 const profile=[[0,-2.235],[.15,-2.24],[.23,-2.275],[.258,-2.29],[.29,-2.29],[.313,-2.28],[.329,-2.257],[.337,-2.23],[.34,-2.19],[.34,-.92],[.336,-.864],[.325,-.816],[.296,-.764],[.246,-.712],[.185,-.659],[.144,-.606],[.127,-.56],[.117,-.482],[.113,-.399],[.124,-.379],[.124,-.305],[.095,-.3],[.089,-.45]]
 part(root,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),72),body).renderOrder=5
 const tube=(r1,r2,length,y,m)=>part(root,new T.CylinderGeometry(r1,r2,length,48),m,y)
 const seal=new T.MeshStandardMaterial({color:0x171c1e,roughness:.52})
 detail(root,metal,[
  turned([[.118,-.39],[.133,-.383],[.138,-.37],[.138,-.342],[.131,-.334],[.131,-.228],[.137,-.222],[.137,-.206],[.125,-.19],[.083,-.185],[.064,-.16],[.046,-.089],[.04,-.024],[.047,-.017],[.047,-.006],[.042,0],[.027,0],[.025,-.082]]),
  bead(.339,-2.18,.008),bead(.339,-2.155,.004),bead(.128,-.401,.006),
  bead(.344,-1.244,.005),bead(.344,-1.855,.005)])
 detail(root,seal,[bead(.13,-.329,.006),bead(.13,-.23,.005),new T.CylinderGeometry(.027,.027,.012,24).translate(0,-.054,0)])
 const c=document.createElement('canvas');c.width=1024;c.height=480
 const ctx=c.getContext('2d');ctx.fillStyle='#16232a';ctx.fillRect(0,0,1024,480)
 ctx.strokeStyle='#dcad74';ctx.lineWidth=5;ctx.strokeRect(6,12,1012,456)
 ctx.lineWidth=2;ctx.strokeRect(12,25,1000,430)
 ctx.strokeStyle='#a37a49'
 for(const y of [151,313]){
  ctx.beginPath();ctx.moveTo(365,y);ctx.lineTo(495,y);ctx.moveTo(529,y);ctx.lineTo(659,y);ctx.stroke()
  ctx.save();ctx.translate(512,y);ctx.rotate(Math.PI/4);ctx.strokeRect(-6,-6,12,12);ctx.restore()
 }
 for(const side of [1,-1])for(let i=0;i<8;i++){
  const x=512+side*(306+i*13)
  ctx.beginPath();ctx.moveTo(x,63+i*9);ctx.lineTo(x,417-i*9);ctx.stroke()
 }
 ctx.textAlign='center';ctx.fillStyle='#ecc185';ctx.font='36px '+typeface;ctx.fillText('V E S P E R',512,117)
 ctx.fillStyle='#fff2cb';ctx.font='bold 58px '+typeface;ctx.fillText(name,512,260,434)
 ctx.fillStyle='#ecc185';ctx.font='34px '+typeface;ctx.fillText('N° 0'+(id+1),512,376)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 root.userData.label=text=>{
  ctx.fillStyle='#16232a';ctx.fillRect(216,166,592,125)
  ctx.fillStyle='#fff2cb';ctx.font='bold 58px '+typeface;ctx.fillText(text,512,260,452);tex.needsUpdate=true
 }
 const wrap=tube(.343,.343,.605,-1.55,new T.MeshStandardMaterial({map:tex,roughness:.54,metalness:.18,bumpMap:tex,bumpScale:.001,emissiveMap:tex,emissive:0x766747}));wrap.rotation.y=Math.PI
 root.scale.setScalar([1.04,.93,.85][id]);return root
}

export function bar({mixing,resetDew,cubes,plume,scene,canvas,camera,stage,inputs,glass,sim,waves,update,present,displayMode,ready,stop,h,view}){
 const set=new T.Group;scene.add(set)
 const bottles=[0,1,2].map(bottle)
 const homes=bottles.map((o,i)=>new T.Vector3([-2.57,-1.61,1.61][i],2.29*o.scale.x-.07,[0,.19,-.12][i]))
 bottles.forEach((o,i)=>{o.position.copy(homes[i]);set.add(o)})
 const stocks=bottles.map((b,i)=>reservoir(b,i,specs[i][3]))
 const held=new T.Group;set.add(held)
 const ice=part(held,new RoundedBoxGeometry(.51,.51,.51,6,.07),new T.MeshPhysicalMaterial({color:0xc2edff,roughness:.09,transparent:true,opacity:.69,clearcoat:1}))
 ice.rotation.set(.3,.45,-.28);ice.scale.setScalar(.877)
 const spoon=new T.Group;held.add(spoon)
 const steel=new T.MeshStandardMaterial({color:0xffdfb0,metalness:.86,roughness:.16})
 // Two helical rails around a solid stem, with a pressed concave bowl.
 const rails=[new T.CylinderGeometry(.017,.017,3.87,12).translate(0,2.01,0)]
 for(const sign of [-1,1]){
  const path=Array.from({length:193},(_,i)=>{
   const a=i*Math.PI/8
   return new T.Vector3(sign*.016*Math.cos(a),.24+3.36*i/192,sign*.016*Math.sin(a))
  })
  rails.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),192,.009,6,false))
 }
 rails.push(turned([[.016,3.67],[.036,3.72],[.028,3.8],[.065,3.91],[.06,3.955],[.038,3.993],[0,4.01]],24))
 const bowl=turned([[0,-.052],[.04,-.049],[.078,-.039],[.109,-.017],[.12,0],[.117,.006],[.112,.005],[.098,-.014],[.071,-.03],[.035,-.039],[0,-.041]],40)
 rails.push(bowl.rotateX(-Math.PI/2).scale(1,1.63,1))
 detail(spoon,steel,rails).castShadow=true
 const surface=counter(set),rag=towel(set,surface.field)
 const cleaning='按住抹布来回擦拭 · 松手放回'
 const props=fixtures(set,ice,spoon),targets=[...bottles,...props.items,rag.cloth]
 set.children.find(o=>o.position.x===-1.93)?.removeFromParent()
 const taken=Array(8).fill(-1),ids=Array(8).fill(0),inventory=new Map()
 let cabinet
 function choose(i,id,take,swap){
  if(take&&ids[i]!==id){
   if(i<3){returns.delete(i);bottles[i].rotation.z=0}
   if(i<3&&assist&&!plan?.parts.some(p=>p.i===i&&p.id===id))setMode(false)
   if(i<3)inventory.set(i+':'+ids[i],stocks[i].ml)
   swap(i,id)
   if(i<3)stocks[i].refill(inventory.get(i+':'+id))
   ids[i]=id
  }
  taken[i]=take?id:-1;selected=-1;refresh()
  return ''
 }
 const movable=set.children.filter(o=>o.isGroup&&o!==held&&o!==rag.cloth)
 const depth=movable.map(o=>o.position.z)
 let clearance=0
 const returns=new Map()
 const pointer=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),0),point=new T.Vector3()
 const ring=part(held,new T.TorusGeometry(.77,.016,10,90),new T.MeshBasicMaterial({color:0xffd787,depthTest:false}),3.48)
 ring.castShadow=false;ring.rotation.x=Math.PI/2;ring.renderOrder=12;ring.material.transparent=true
 const up=new T.Vector3(0,1,0),jet=jets(set,specs,surface.wet)
 let spilled=0
 const guide='提到杯沿高度 · 左右瞄准 · 下拉倾倒 / 上推收流 · 滚轮微调'
 const spillText=()=>spilled>0?' · 洒出 '+spilled.toFixed(1)+' ml':''
 const splashes=Array.from({length:52},()=>{
  const drop=part(held,new T.SphereGeometry(.013,10,8),new T.MeshPhysicalMaterial({color:0xffcf84,clearcoat:1,roughness:.08,transparent:true,opacity:.79}))
  drop.castShadow=false;drop.visible=false;drop.renderOrder=10
  return {drop,v:new T.Vector3(),ttl:0}
 })
 let sprayTime=0,iceSpray=-1,hits=0
 function spray(p,i,amount,hit=null,rate=0){
  for(let k=0;k<amount;k++){
   const entry=splashes.find(e=>e.ttl<=0)
   if(!entry)return
   const {drop,v}=entry,theta=Math.random()*6.28
   drop.material.color.setHex(specs[i][3]||0xaadeff).lerp(new T.Color(0xffffff),.26)
   drop.scale.setScalar(.48+Math.random()*.81)
   drop.position.copy(p).sub(glass.position);drop.visible=true
   v.set(.48*Math.cos(theta),.46+Math.random()*.83,.48*Math.sin(theta))
   entry.ice=!!hit
   if(hit){
    const gain=.7+Math.sqrt(rate)*.18
    v.multiplyScalar(gain).addScaledVector(hit.normal,.43*gain)
    v.y+=.22;drop.scale.y*=1.5
   }
   entry.floor=hit?.point?Math.max(cup.base+h(),p.y-.43):p.y;entry.ttl=hit?.point ? .52 : .31
  }
 }
 const previews=[]
 const values=()=>inputs.map(el=>+el.value)
 let lastFlow=0,settle=0,decor=[]
 let selected=-1,gesture=null,manual=0,finished=false,hands=true,assist=true,lastImpact=0
 const nameBox=$('#naming'),nameInput=$('#signature')
 let signature='',plan=null
 function portion(i,id=ids[i]){
  return plan?.parts.find(p=>p.i===i&&p.id===id)?.ml??0
 }
 function poured(i,id=ids[i]){
  return mixing.contents().find(([name])=>shelf[i][id][0]===name)?.[1]||0
 }
 function snapshot(){
  const parts=mixing.contents().map(([label,ml])=>{
   const i=shelf.findIndex(rows=>rows.some(a=>a[0]===label))
   return {i,id:shelf[i].findIndex(a=>a[0]===label),ml}
  })
  const trim=['#lime','#mint'].map((el,i)=>$(el).getAttribute('aria-pressed')==='true'?trims[i].findIndex(a=>a[0]===$(el).textContent):null)
  const v=values()
  const record={cup:+$('#cupForm').value,iceStyle:+$('#iceForm').value,title:nameInput.value.trim()||defaultName(),parts,trim,ice:v[3],blend:v[4],angle:v[5]}
  record.rating=evaluate(record);return record
 }
 function setMode(recipe){
  assist=recipe
  $('#assist').setAttribute('aria-pressed',String(assist))
  $('#assist').textContent=assist?'配方定量':'自由调配'
  $('#assist').title=assist?'切换自由调配':'切换配方定量'
  refresh()
 }
 // Preserve a finite glass, not a quota. Mixed overflow carries all components.
 function fitGlass(v){
  const total=v[0]+v[1]+v[2],cap=cup.capacity-17*v[3]
  if(total>cap){
   for(let i=0;i<3;i++){
    const out=v[i]*(total-cap)/total
    if(out){
     surface.field.add(glass.position.x+.46,glass.position.z+.78,i,out*.62)
     surface.field.add(glass.position.x-.68,glass.position.z+.55,i,out*.38)
     v[i]-=out;mixing.adjust(i,v[i])
    }
   }
   spilled+=total-cap
  }
  for(let i=0;i<3;i++)inputs[i].value=v[i]
 }
 const active=()=>hands&&!finished
 function hint(msg){$('#hint').textContent=navigator.maxTouchPoints?msg.replaceAll('右键','长按').replace(' · 滚轮微调',''):msg}
 function refresh(){
  const v=values(),total=v[0]+v[1]+v[2]
  $('#amount').textContent=+total.toFixed(1)+' ml'
  $('#progress').textContent=+total.toFixed(1)+' ml  ·  '+v[3]+' 块冰'+spillText()

  const garnished=['#lime','#mint'].map(id=>$(id).getAttribute('aria-pressed')==='true')
  if(!assist&&!finished){$('#guide').textContent='自由调配 · 不限用量，杯满会溢出 · 翻开左侧酒单命名';return}
  if(plan&&!finished){
   const steps=plan.parts.map(p=>[shelf[p.i][p.id][0],p.ml-poured(p.i,p.id)]).filter(([,v])=>v>1e-6).map(([n,v])=>n+' '+(+v.toFixed(1))+' ml')
   if(plan.ice>v[3])steps.unshift('冰块 '+(plan.ice-v[3])+' 块')
   plan.trim.forEach((id,i)=>{if(id!=null&&!garnished[i])steps.push(trims[i][id][0])})
   $('#guide').textContent=steps.length?'还需：'+steps.join(' · '):'已按收藏配方调好 · 按铃出杯'
   return
  }
  const next=specs.slice(0,3).findIndex((s,i)=>v[i]<s[2]-.0001)
  $('#guide').textContent=finished?'已出杯 · 可旋转欣赏、调整布光或保存成品图。':v[3]<4?'先放入 4 块冰，再倒入'+specs[0][0]+'。':next>=0?(next===2?'沿杯壁慢倒 ':'倒入 ')+specs[next][2]+' ml '+specs[next][0]+'。':!garnished.every(Boolean)?'放上'+specs[5][0]+'和'+specs[6][0]+'。':'轻按右侧黄铜铃出杯。'
 }
 function select(i){
  selected=i;refresh()
  hint(i===7?cleaning:i<3?guide:i===4?'在杯身按住画圈搅拌':i===3?'拖到杯口松开，或点杯口逐块加冰':'拖至杯沿松开，或点杯口放置')
 }
 function locate(e){
  const rect=canvas.getBoundingClientRect()
  pointer.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
  plane.constant=-glass.position.z;pointer.ray.intersectPlane(plane,point);point.sub(glass.position)
 }
 function begin(e,i){
  if(prep.cup<0&&i!==7){hint('先到酒柜下层取一只杯子');return}
  if(i===3&&!prep.stock){hint('冰桶已空 · 右键拿起冰桶，转身装冰');return}
  if(i===3){
   ice.userData.shapes??=[ice.geometry,new T.SphereGeometry(.304,32,20),new T.DodecahedronGeometry(.341)]
   ice.geometry=ice.userData.shapes[prep.kind]
  }
  if(i<3)bottles[i].visible=true
  if(i<3&&!stocks[i].ml)stocks[i].refill()
  returns.delete(i)
  sound(i<3?3:i===3?0:i===4?4:6,.18,i<3?homes[i].x:0)
  e.preventDefault();canvas.setPointerCapture(e.pointerId)
  gesture={id:e.pointerId,i,x:e.clientX,y:e.clientY,moved:false,inside:false,turn:null,flow:0}
  if(i===7)rag.pick()
  move(e)
 }
 function move(e){
  const g=gesture;if(!g||e.pointerId!==g.id)return
  locate(e)
  if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>6)g.moved=true

  const i=g.i
  if(i===7){
   if(!g.moved)return
   rag.drag(pointer.ray)
   const left=surface.field.total
   hint(left>.00001?'擦拭中 · 台面剩余 '+(left<.1?'< 0.1':left.toFixed(1))+' ml':'台面已擦净 · 松手放回抹布')
   return
  }
  g.inside=Math.abs(point.x)<cup.r1+.23&&point.y>.12&&point.y<4.28
  g.px=clamp(point.x,.1-cup.r1,cup.r1-.1)
  g.py=point.y
  g.flow=0
  if(i<3){
   const rect=canvas.getBoundingClientRect()
   const over=e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom
   g.aim=clamp(point.x,-3.2,3.2)
   if(over&&point.y>=cup.lip-.185)g.lifted=true
   g.over=over
   if(!g.lifted){hint(guide);return}
   g.target=over?clamp(89+(cup.lip-.085-point.y)*33+(g.trim||0),65,148):65
  }else if(i===4&&g.inside){
   const theta=Math.atan2(point.y-(cup.base+cup.depth*.5),point.x)
   if(g.turn!==null&&h()>.02){
    const step=Math.atan2(Math.sin(theta-g.turn),Math.cos(theta-g.turn))
    scrape(theta,step,h()/cup.depth)
    manual=clamp(manual+Math.abs(step)*.52,0,1)
    inputs[4].value=+inputs[4].value+Math.abs(step)*4.6
    update();refresh()
   }
   g.turn=theta;spoon.position.set(.36*Math.cos(theta),cup.base+(cup.id===2?.54:.24),.36*Math.sin(theta));spoon.rotation.z=-.07*Math.cos(theta)
  }else if(i===3)ice.position.set(g.inside?g.px*.46:point.x,g.inside?cup.lip+.52:point.y,0)
  else if(i>4&&previews[i])previews[i].position.set(point.x,point.y,.95)
  ring.material.color.set(g.inside?0x94f8b0:0xffcc77)
 }
 function end(e,cancel=false){
  const g=gesture;if(!g||e&&g.id!==e.pointerId)return
  const i=g.i
  if(i<3){lastFlow=0;hint(specs[i][0]+' · 已收瓶'+spillText())}
  if(i===7){
   rag.release();selected=-1
   hint(surface.field.total>.00001?'还有酒渍 · 拿起抹布继续擦拭':'台面已擦净')
  }
  if(!cancel&&g.inside){
   if(i===3){
    if(+inputs[3].value<(assist?specs[3][2]:6)&&(!assist||values().slice(0,3).reduce((a,b)=>a+b,0)+(+inputs[3].value+1)*17<=cup.capacity)){
     prep.stock--;sim().drop(clamp(g.px*.44,-cup.r1+.39,cup.r1-.39),glass.rotation.y);inputs[3].value=+inputs[3].value+1;fitGlass(values());update()
     hint('冰块已投入 · '+(prep.stock?'桶中余 '+prep.stock+' 块':'冰桶已空'))
    }else hint(assist&&+inputs[3].value>=specs[3][2]?'已达配方冰量':'空间不足，无法再加冰')
   }else if(i>4){
    const obj=i===5?'#lime':'#mint'
    if($(obj).getAttribute('aria-pressed')==='false')$(obj).click()
    inputs[5].value=Math.abs(g.px)<.14?0:clamp((g.px-(i===5?-.5:.5))*78,-90,90)
    update();selected=-1;hint('已挂在杯口 · 拖动空白处旋转观察')
   }
  }
  if(i<3){
   const b=bottles[i]
   returns.set(i,{p:b.position.clone(),r:b.rotation.z,t:0})
  }
  if(i===3&&g.inside)sound(2,.12)
  if(i>=5&&g.inside){sound(6,.36);settle=.38}
  movement(0,0,0,0)
  gesture=null;refresh()
 }
 canvas.addEventListener('pointerdown',e=>{
  if(cabinet?.opened||!active()||gesture||!ready()||e.button!==0)return
  locate(e)
  let hit=null
  while(hit&&hit.parent!==set)hit=hit.parent
  let i=hit?targets.indexOf(hit):selected
  if(i<0||taken[i]<0||!hit&&(Math.abs(point.x)>cup.r1+.31||point.y>4.3||point.y<0))return
  e.stopImmediatePropagation();select(i);begin(e,i)
 },true)
 window.addEventListener('wheel',e=>{
  const g=gesture
  if(!g||g.i>=3||g.py===undefined||!g.over)return
  e.preventDefault();e.stopImmediatePropagation()
  g.lifted=true
  g.target=clamp((g.target??88)+Math.sign(e.deltaY)*4,65,148)
  g.trim=g.target-89-(cup.lip-.085-g.py)*33
 },{capture:true,passive:false})
 window.addEventListener('pointermove',move)
 window.addEventListener('pointerup',e=>end(e))
 window.addEventListener('pointercancel',e=>end(e,true))
 window.addEventListener('blur',()=>end(null,true))
 window.addEventListener('keydown',e=>{if(e.key==='Escape'){end(null,true);selected=-1;refresh();hint('拖动酒瓶到杯口 · 松手停倒')}})
 function tick(dt,t){
  held.position.copy(glass.position)
  targets.forEach((o,i)=>o.visible=(i<3&&(gesture?.i===i||returns.has(i)))||(i===7&&gesture?.i===7))
  animateBar(dt,t)
  for(const stock of stocks)stock.step(dt)
 }
 function animateBar(dt,t){
  const g=gesture
  for(const e of splashes){
   if(e.ttl<=0)continue
   e.ttl-=dt;e.v.y-=dt*9.81;e.drop.position.addScaledVector(e.v,dt)
   const p=e.drop.position
   if(e.ice){
    const r=Math.hypot(p.x,p.z)
    const limit=cup.radius(p.y)-.02;if(r>limit){
     const nx=p.x/r,nz=p.z/r,vr=e.v.x*nx+e.v.z*nz
     p.x=limit*nx;p.z=limit*nz
     if(vr>0){e.v.x-=1.48*vr*nx;e.v.z-=1.48*vr*nz}
    }
   }
   if(e.ttl<=0||p.y<e.floor){e.drop.visible=false;e.ttl=0}
  }
  set.visible=active()
  surface.advance(dt)
  const wiping=g?.i===7&&g.moved
  clearance=T.MathUtils.damp(clearance,wiping?1:0,12,dt)
  if(clearance<.0005)clearance=0
  const left=surface.field.total.toFixed(4)
  if(stage.dataset.wet!==left){
   stage.dataset.wet=left
  }
  movement(active()?(lastFlow||0):0,g?.i||0,h(),active()&&h()&&g?.i===4?manual:0,g?.i===4?Math.cos(g.turn||0):g?.aim||0,glass.position.x);lastFlow=0
  props.utensil.visible=g?.i!==4
  for(const [i,a] of returns){
   a.t+=dt
   const u=Math.min(1,a.t/.36),k=u*u*(3-2*u),b=bottles[i]
   b.position.lerpVectors(a.p,homes[i],k);b.position.y+=.25*Math.sin(Math.PI*u)
   b.rotation.z=a.r*(1-k)
   if(u>=1){returns.delete(i);sound(5,.26,b.position.x,.93)}
  }
  movable.forEach((obj,i)=>{
   if(i<3&&(returns.has(i)||g?.i===i))return
   obj.position.z=depth[i]-(3.35+depth[i]*.45)*clearance
  })
  if(settle>0){settle=Math.max(0,settle-dt);for(const item of decor)item.position.y=item.userData.mount+.21*(settle/.38)**2}
  ice.geometry=cubes[0].geometry
  ice.visible=g?.i===3&&g.px!==undefined
  ring.position.y=cup.lip+.015;ring.scale.setScalar(cup.r1/.686)
  ring.visible=!!g&&g.i!==4&&g.i!==7
  spoon.visible=g?.i===4&&g.inside

  previews.forEach((o,i)=>o.visible=g?.i===i&&g.px!==undefined)
  manual*=Math.exp(-dt*2.35)
  let changed=false
  const visible=cubes.filter(c=>c.visible)
  if(jet.pending.length)glass.updateWorldMatrix(true,true)
  jet.advance(dt,cup.base+h(),(q,land)=>{
   const {i,amount:add,rate}=q
   changed=true
   if(!q.inside)spilled+=add
   else{
    const v=values()
    const local=glass.worldToLocal(land.clone())
    plume.inject(local,i,add)
    mixing.pour(i,ids[i],add,rate)
    const next=v[i]+add
    const filled=v.slice();filled[i]=next;fitGlass(filled)
    if(i===2){
     const layered=/糖浆/.test(specs[2][0])
     const impact=clamp((layered?1:32)+rate*(layered?1.25:2.1)+manual*50+(q.hit?12:0),0,95)
     inputs[4].value=(v[4]*v[2]+add*impact)/(v[2]+add)
    }
    if(i<2&&v[2]>0)inputs[4].value=100-(100-v[4])*Math.exp(-add*(.005+.00017*rate))
    if(q.hit||t-lastImpact>.06){
     waves.impulse(local.x,local.z,-Math.min(.016,(.002+.00018*rate)*Math.min(1,add*4)));lastImpact=t
    }
   }
   if(t-sprayTime>.05){spray(land,i,rate>20?4:2);sprayTime=t}
  },visible,(q,hit)=>{
   const force=new T.Vector3(q.vx*.035,-1,0).addScaledVector(hit.normal,-.36)
   force.applyAxisAngle(up,-glass.rotation.y).multiplyScalar(.00155*q.amount)
   sim().push(cubes.indexOf(hit.object),glass.worldToLocal(hit.point.clone()),force)
   if(t-iceSpray>.044){
    spray(hit.point,q.i,Math.min(12,4+Math.floor(q.rate*.17)),hit,q.rate)
    iceSpray=t
   }
   stage.dataset.iceHits=String(++hits)
  })
  if(changed){update();refresh();if(!g)hint('杯中 '+$('#amount').textContent+spillText()+(surface.field.total>0?' · 拖动冰桶前的抹布擦拭':''))}
  if(g?.i<3&&g.aim!==undefined){
   const i=g.i,b=bottles[i],sign=i===2?1:-1
   const angle=g.target??0
   b.rotation.z=T.MathUtils.damp(b.rotation.z,sign*angle*Math.PI/180,17,dt)
   const lifted=g.lifted?cup.lip+.395:Math.max(2.39,g.py+1)
   b.position.lerp(new T.Vector3(g.aim,lifted,.045).add(glass.position),1-Math.exp(-24*dt))
   if(!g.lifted||b.position.y<cup.lip+.255)return
   const stock=stocks[i]
   if(!assist&&!stock.ml)stock.refill()
   const feed=stock.supply()
   const q=discharge(b,i,specs[i][4]*feed,glass.position)
   ring.material.color.set(q.caught===1?0x94f8b0:q.caught?0xffcc77:0xff6950)
   const v=values(),max=plan?portion(i):specs[i][2]
   let room=cup.capacity-v[3]*17-v[0]-v[1]-v[2],left=max-(plan?poured(i):v[i])
   for(const p of jet.pending)if(p.inside){const rest=p.remaining??p.amount;room-=rest;if(p.i===i)left-=rest}
   const limit=assist?Math.min(room,left):Infinity
   const ml=limit<1e-8||!g.over?0:stock.draw(Math.min(q.rate*dt,limit/(q.caught||1)))
   if(ml>0){jet.emit(q,ml,dt);lastFlow=ml/dt}
   const label=!stock.ml?"空瓶 · 松手后再拿换新瓶":!feed&&Math.abs(b.rotation.z)>1.58?"继续下拉增加倾角":limit<1e-8?(room<=left?'杯已满':'已达目标'):!assist&&room<=0&&q.caught&&ml?'杯满 · 溢出':ml===0?'下拉倾倒 · 滚轮微调':q.caught===1?'入杯':q.caught?'擦边':'洒向吧台'
   hint(specs[i][0]+' · '+Math.round(Math.abs(b.rotation.z)*180/Math.PI)+'° · '+lastFlow.toFixed(1)+' ml/s · '+label+' · 余 '+stock.ml.toFixed(1)+' ml'+spillText())
  }
 }
 function mode(){
  document.body.classList.toggle('working',active())

  set.visible=active()
  $('#mode').hidden=hands;$('#photo').hidden=active()
  $('#assist').hidden=finished
  $('#hint').hidden=!active()
  if(active()){stop();displayMode(false);view()}
  refresh()
 }
 function reset(){
  returns.clear();bottles.forEach(b=>b.rotation.z=0)
  document.body.classList.remove('served');signature=plan?.title||'';nameInput.value='';inventory.clear();mixing.clear();resetDew();hits=0;stage.dataset.iceHits='0';plume.clear();jet.clear();surface.field.clear();rag.clear();spilled=0;end(null,true);stocks.forEach(s=>s.refill());stop();manual=0;selected=-1;finished=false;sim()?.clear();for(const e of splashes){e.drop.visible=false;e.ttl=0}
  inputs.forEach(el=>el.value=0)
  for(const id of ['#lime','#mint'])if($(id).getAttribute('aria-pressed')==='true')$(id).click()
  update();mode();hint('转身 · 下层杯柜取杯，拿冰桶和冰铲装冰')
 }
 $('#fold').onclick=()=>{
  sound(5,.22,1.6,.87)
  const on=document.body.classList.toggle('fold')
  $('#fold').title=on?'拉开控制抽屉':'合上控制抽屉'
  $('#fold').setAttribute('aria-expanded',!on)
  window.scrollTo(0,0)
  if(on)hint(taken.every(v=>v<0)?'左侧翻酒单 · 转身取物 · 右侧按铃出杯':'酒瓶提至杯沿再下拉 · 冰块和配饰拖到杯口松开')
 }
 const grip=$('#fold')
 let startX=null,suppress=false
 grip.onpointerdown=e=>{startX=e.clientX;suppress=false;grip.setPointerCapture(e.pointerId)}
 grip.onpointerup=e=>{
  if(startX===null)return
  const dx=e.clientX-startX;startX=null
  if(Math.abs(dx)>18){suppress=true;if((dx<0)===document.body.classList.contains('fold'))grip.onclick()}
 }
 grip.addEventListener('click',e=>{if(suppress&&e.detail){e.stopImmediatePropagation();suppress=false}},true)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.body.classList.contains('fold')&&!document.querySelector('dialog[open]'))grip.click()
 })
 $('#resume').hidden=true
 $('#clear').onclick=reset
 $('#assist').onclick=()=>setMode(!assist)
 function serve(){
  if(finished||prep.cup<0)return
  end(null,true);finished=true
  document.body.classList.toggle('served',finished)
  selected=-1;manual=0;view()
  if(finished)displayMode(true)
  mode()
  if(finished)present(signature||defaultName(),!assist||!!signature,recipe())
 }
 const canServe=()=>active()&&prep.cup>=0&&!jet.pending.length&&values().slice(0,3).some(Boolean)
 const defaultName=()=>assist?$('h1').textContent:'自由调配'
 function recipe(){
  const ingredients=mixing.contents()
  const total=ingredients.reduce((a,[,ml])=>a+ml,0)
  const rows=ingredients.map(([label,ml])=>[label,ml<.05?'<0.1 ml':+ml.toFixed(1)+' ml'])
  const ice=+inputs[3].value
  if(ice)rows.push([$('#iceForm').selectedOptions[0].text,ice+' 块'])
  for(const id of ['#lime','#mint'])if($(id).getAttribute('aria-pressed')==='true')rows.push([$(id).textContent,'装饰'])
  return {rows,total:+total.toFixed(1)+' ml'}
 }
 function openBook(){
  const {rows,total}=recipe()
  $('#bookTotal').textContent=total
  $('#bookRows').replaceChildren(...rows.map(([label,amount])=>{
   const row=document.createElement('li'),qty=document.createElement('span')
   qty.textContent=amount;row.append(label,qty);return row
  }))
  $('#bookRows').scrollTop=0
  nameInput.value=signature;nameInput.placeholder=defaultName()
  $('#saveNote').textContent='';$('#saveRecipe').disabled=!mixing.contents().length
  nameBox.showModal()
 }
 function closeBook(){
  signature=nameInput.value.trim()
  nameBox.close();sound(6,.38,-1,.93)
  hint((signature?'「'+signature+'」 · ':'')+'按右侧黄铜铃出杯')
 }
 $('#nameForm').onsubmit=e=>{e.preventDefault();closeBook()}
 $('#browse').onclick=()=>{closeBook();$('#openMenu').click()}
 nameBox.oncancel=e=>{e.preventDefault();closeBook()}
 nameBox.onclick=e=>{if(e.target===nameBox)closeBook()}
 setMode(true)
 for(const id of ['bar','drink'])$('#'+id+'Tab').addEventListener('click',()=>{
  if(id==='bar'&&hands)return
  cabinet?.close();end(null,true)
  const emptyPreview=!hands&&prep.cup<0
  hands=id==='bar'
  if(hands&&emptyPreview)reset()
  else mode()
 })
 reset()
 function stock(rows,ml,trim){
  rows.forEach(([name,en,color,flow],i)=>{
   specs[i]=[name,en,ml[i],color,flow]
   bottles[i].userData.label(en);stocks[i].tint(color)
  })
  trim.forEach((row,i)=>specs[5+i]=row)
  jet.recolor();surface.recolor(specs);refresh()
 }
 return {tick,active,reset,stock,targets,canServe,serve,nextRound(){hands=true;plan=null;specs[3][2]=4;reset();setMode(false);},setMode,openBook,closeBook,snapshot,loadPlan(r){
  plan=r;signature=r?.title||'';specs[3][2]=r?.ice??4
 },adjust(i){
  const v=values()
  if(assist){
   const other=v[0]+v[1]+v[2]-(i<3?v[i]:0)
   v[i]=i===3?Math.max(0,Math.min(v[i],specs[3][2],Math.floor((cup.capacity-other)/17))):Math.max(0,Math.min(v[i],specs[i][2],cup.capacity-17*v[3]-other))
   inputs[i].value=v[i]
  }
  if(i<3)mixing.adjust(i,v[i])
  fitGlass(v);refresh()
 },get signature(){return signature},
 attachProp(obj){set.add(obj)},
 replica(i,id){
  const row=shelf[i][id],mesh=bottle(i)
  mesh.userData.label(row[1])
  return {mesh,stock:reservoir(mesh,i,row[2])}
 },
 remaining(i,id){return ids[i]===id?stocks[i].ml:inventory.get(i+':'+id)??[420,320,230][i]},
 anchor(i,p){
  if(i<3){
   homes[i].x=p.x;homes[i].z=p.z
   if(!returns.has(i)&&gesture?.i!==i)bottles[i].position.copy(homes[i])
  }else if(i===7&&gesture?.i!==7)rag.cloth.position.set(p.x,-.069,p.z)
 },
 inUse(i,id){return ids[i]===id&&((i<3&&(returns.has(i)||gesture?.i===i))||(i===7&&gesture?.i===7))},
 use(e,i){select(i);begin(e,i)},
 configure(keys,only){
  for(let i=0;i<8;i++)if(!only||i===5||i===6){
   ids[i]=keys[i];taken[i]=-1
  }
  refresh()
 },connect(c){cabinet=c},current:i=>taken[i],counts:i=>specs[i][0],choose,
 canOpen:()=>active()&&!gesture&&!jet.pending.length,drip(angle,ml){
  surface.field.add(glass.position.x+.79*Math.cos(angle),glass.position.z+.79*Math.sin(angle),0,ml)
 },get speed(){return manual},bind(objects){settle=0;previews.forEach(p=>p.removeFromParent());props.bind(...objects);decor=objects;objects.forEach((o,k)=>{o.userData.mount??=o.position.y;o.position.y=o.userData.mount;const p=o.clone();p.rotation.set(0,0,0);p.visible=false;held.add(p);previews[5+k]=p})}}
}

