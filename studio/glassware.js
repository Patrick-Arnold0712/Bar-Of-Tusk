import * as T from 'three'
import {forms,selectForm,bowl,stem} from './vessels.js'
export function glassware({glass,shell,wall,ring,cubes,sim,uniforms,lip,foot,puck,heel,lime,mint,changed}){
 const $=s=>document.querySelector(s)
 const bowls=forms.map(bowl)
 const stalk=new T.Mesh(stem(),wall);glass.add(stalk);stalk.renderOrder=6;stalk.onBeforeRender=shell.onBeforeRender
 const original=cubes.map(o=>o.geometry)
 const ball=new T.SphereGeometry(.347,48,32),gem=new T.DodecahedronGeometry(.389,0)
 const hull=Float32Array.from(gem.attributes.position.array,n=>n*.877)
 let last=-1,prev=-1
 function select(id,ice){
  id=forms[+id]?+id:0;ice=[0,1,2].includes(+ice)?+ice:0
  $('#cupForm').value=id;$('#iceForm').value=ice
  const c=forms[id]
  selectForm(id)
  uniforms.cut.value=id;uniforms.shape.value=ice
  uniforms.vessel.value.set(c.base,c.r0,c.slope,c.wall)
  uniforms.brim.value=c.lip
  shell.geometry=bowls[id];stalk.visible=id===2
  lip.scale.setScalar((c.r1+c.wall*.5)/.703);lip.scale.z=id===2?.56:1;lip.position.y=c.lip-.008
  foot.scale.setScalar(id===2?1.07:(c.r0+c.wall-.028)/.705)
  heel.visible=puck.visible=id!==2
  heel.position.y=c.base;heel.scale.setScalar(c.r0/.682)
  puck.position.y=(c.base-.052)/2;puck.scale.set((c.r0+.012)/.715,(c.base+.052)/.302,(c.r0+.012)/.715)
  mountGarnish(lime,mint,c)
  if(ice!==last||prev!==id){
   cubes.forEach((o,i)=>o.geometry=ice===1?ball:ice===2?gem:original[i])
   sim()?.shape(ice,hull)
   last=ice;prev=id;changed()
  }
 }
 $('#cupForm').onchange=$('#iceForm').onchange=()=>select($('#cupForm').value,$('#iceForm').value)
 select(0,0)
 return select
}

export function mountGarnish(lime,mint,c,id=mint.userData.trim??0){
 mint.userData.trim=id
 lime.position.set(-c.r1-c.wall*.5,c.lip+.062,0).applyAxisAngle(new T.Vector3(0,1,0),lime.rotation.y)
 const pick=id===1||id===3
 const tilt=Math.atan(c.slope+(pick?.62:.23))
 const radius=c.r1-(pick?.05:.024)
 mint.rotation.set(.12,0,(pick?.68:0)-tilt)
 mint.position.set(radius*Math.cos(.17),c.lip-(pick?.085:.045),radius*Math.sin(.17)-(pick?.06:0))
 lime.userData.mount=lime.position.y;mint.userData.mount=mint.position.y
}
