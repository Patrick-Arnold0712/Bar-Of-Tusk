import {iceHand} from './scoop.js'
import {forms,bowl,stem} from './vessels.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {sound} from './sound.js'
export const prep={cup:-1,kind:0,stock:0,reset(){this.cup=-1;this.stock=0;this.kind=0}}
const cups=['高球杯','水晶古典杯','马天尼杯'],ice=['方冰','球冰','钻石冰']
const $=s=>document.querySelector(s)
const iceGeo=[new RoundedBoxGeometry(.34,.34,.34,3,.045),new T.SphereGeometry(.21,22,16),new T.DodecahedronGeometry(.225)]
export function bucketView(obj){
 obj.traverse(m=>{
  if(m.userData.cold==null)return
  m.visible=m.userData.cold<prep.stock
  m.geometry=iceGeo[prep.kind]
  m.scale.setScalar(.8)
  m.position.y=.57+m.userData.cold*.083
 })
}
export function cellar({camera,canvas,scene,box,label,wood,dark,gold,entries,hint,ray,chooseWare,ticket}){
 const bucket=entries.find(e=>e.slot===3)
 const steel=new T.MeshStandardMaterial({color:0xb7c8c9,metalness:.85,roughness:.21})
 const frost=new T.MeshPhysicalMaterial({color:0xc9edff,transparent:true,opacity:.8,roughness:.17,clearcoat:1})
 const crystal=new T.MeshPhysicalMaterial({color:0xc1eeff,transparent:true,opacity:.31,roughness:.13,clearcoat:1,depthWrite:false})
 const lamp=new T.PointLight(0x96ddff,0,5);lamp.position.set(2.8,-2.68,.28);scene.add(lamp)
 const part=(root,g,m,x,y,z)=>{const o=new T.Mesh(g,m);root.add(o);o.position.set(x,y,z);return o}
 const zones=[],doors=[],samples=[],piles=[[],[],[]]
 function hit(x,w,action,title,gate){
  const o=part(scene,new T.BoxGeometry(w,1.76,.13),new T.MeshBasicMaterial({visible:false}),x,-3.51,.99)
  o.userData={action,title,gate};zones.push(o)
 }
 box(0,-3.54,-.88,14,2.15,.2,wood)
 box(0,-4.49,0,14,.18,1.8,wood)
 for(const x of [-6.9,-.96,6.9])box(x,-3.47,0,.14,2,1.66,wood)
 for(const [x,w,title] of [[-3.93,5.86,'杯柜'],[2.97,7.78,'冰柜']]){
  const gate={u:0,v:0,target:0,node:new T.Group()}
  scene.add(gate.node);doors.push(gate)
  gate.node.add(box(x,-3.42,.9,w,2.06,.13,wood),box(x,-3.43,.98,w-.2,1.8,.06,dark),
   label(x,-3.18,1.022,2.4,.294,title),label(x,-3.49,1.022,2.65,.161,x<0?'G L A S S W A R E':'I C E   H O U S E','#d7b077'),
   box(x,-3.88,1.145,1.35,.084,.115,gold))
  for(const sign of [-1,1])gate.node.add(box(x+sign*.57,-3.88,1.072,.073,.115,.18,gold),
   box(x+sign*(w/2-.18),-3.46,1.022,.014,1.61,.015,gold),
   box(x+sign*1.18,-3.18,1.022,1.03,.011,.015,gold))
  for(const y of [-2.66,-4.27])gate.node.add(box(x,y,1.024,w-.36,.025,.024,gold))
  const mesh=gate.node.children[0]
  mesh.userData={door:gate,title:title+' · 下拉打开，向上推回'}
  zones.push(mesh)
  box(x,-2.55,.44,w-.2,.028,.14,new T.MeshBasicMaterial({color:x<0?0xffde98:0xb8f2ff}))
 }
 const closeLip=(x,w,name,gate)=>{
  const tab=box(x,-4.36,.89,w,.13,.13,gold)
  tab.userData={door:gate,title:'合上'+name}
  zones.push(tab)
 }
 for(let i=0;i<3;i++){
  const x=-5.88+i*1.92
  const cup=new T.Group();cup.position.set(x,-4.04,.04);scene.add(cup);samples.push(cup)
  const c=forms[i],scale=[.36,.43,.335][i]
  cup.scale.setScalar(scale)
  part(cup,bowl(c),crystal,0,0,0)
  if(i===2)part(cup,stem(),crystal,0,0,0)
  else part(cup,new T.CylinderGeometry(c.r0,c.r0,c.base,64),crystal,0,c.base/2,0)
  part(cup,new T.TorusGeometry(c.r1+c.wall/2,.029,8,96),steel,0,c.lip,0).rotation.x=Math.PI/2
  label(x,-4.15,.81,1.64,.26,cups[i])
  hit(x,1.8,{cup:i},cups[i]+' · 点取或向上提起',doors[0])
  const a=.35+i*2.59
  box(a,-3.94,.1,2.38,.35,1.25,steel)
  box(a,-3.74,.1,2.26,.06,1.13,dark)
  for(let j=0;j<12;j++){
   const m=part(scene,iceGeo[i],frost,a+(j%4-1.5)*.47,-3.56+.24*Math.floor(j/4),.43-.32*Math.floor(j/4))
   piles[i].push(m);m.rotation.set(.3*j,.55*j,.2*j)
  }
  label(a,-4.15,.81,1.55,.26,ice[i],'#c5f3ff')
  hit(a,2.4,{kind:i},ice[i]+' · 拿冰铲划过冰堆',doors[1])
 }
 closeLip(-3.95,1.6,'杯柜',doors[0]);closeLip(2.96,1.6,'冰柜',doors[1])
 const scoop=iceHand({camera,canvas,scene,part,steel,gold,frost,geo:iceGeo,bucket,prep,piles,doors,hint,chooseWare,label})
 zones.push(scoop.pick)
 function finish(a,ok){
  if(a.cup!=null){
   if(!ok)return
   if(parseFloat($('#amount').textContent)>0||+$('#extras input').value){hint('杯内已有材料，不能换杯');return}
   prep.cup=a.cup;chooseWare(prep.cup,prep.kind);ticket.update()
   sound(1,.31,-1.2,forms[prep.cup].pitch);hint('已取 '+cups[prep.cup]+' · 转回吧台即可使用');return
  }
 }
 let last=''
 function tick(dt){
  for(const d of doors){
   const n=Math.ceil(dt/.012)
   for(let j=0;j<n;j++){
    d.v+=((d.target-d.u)*130-18*d.v)*dt/n
    d.u=T.MathUtils.clamp(d.u+d.v*dt/n,0,1)
   }
   d.node.position.y=-2.07*d.u
  }
  lamp.intensity=1.6*doors[1].u
  samples.forEach((m,i)=>{m.visible=prep.cup!==i})
  bucketView(bucket.group)
  scoop.tick(dt)
  if(bucket.obj)bucketView(bucket.obj)
  const state=[prep.cup,prep.kind,prep.stock].join(':')
  if(last!==state){
   last=state;ticket.update()
   $('section').dataset.prep=state
   $('#wares').title='取杯与装冰请到酒柜下层'
  }
 }
 return {scoop,finish,tick,cancel(){scoop.release()},reset(){scoop.reset(true);prep.reset();for(const d of doors)d.target=d.u=d.v=0},
 picks:()=>zones.filter(o=>!o.userData.gate||o.userData.gate.u>.76)}
}

