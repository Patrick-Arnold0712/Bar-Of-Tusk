import {finish,turned,detail,bead} from './detailing.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export function fixtures(set,ice,spoon){
 const metal=new T.MeshStandardMaterial({color:0xc69a61,metalness:.84,roughness:.28})
 const slate=new T.MeshStandardMaterial({color:0x243539,roughness:.43,metalness:.36})
 const brass=new T.MeshStandardMaterial({color:0xffd28a,metalness:.73,roughness:.21})
 finish(metal,'turned',.0014);finish(brass,'turned',.00055)
 function group(x,y,z){const o=new T.Group;set.add(o);o.position.set(x,y,z);return o}
 function add(parent,geo,mat,y){
  const mesh=new T.Mesh(geo,mat);mesh.position.y=y;mesh.castShadow=true;parent.add(mesh);return mesh
 }
 function lip(parent,r,y,t=.017){
  add(parent,new T.TorusGeometry(r,t,10,64),brass,y).rotation.x=Math.PI/2
 }
 function vessel(x,z,r,h){
  const o=group(x,-.074,z)
  const shape=[[0,0],[r*.75,0],[r*.806,.009],[r*.824,.028],[r*.83,.052],[r*.827,.074],[r*.84,.095],[r*.978,h-.098],[r*.984,h-.052],[r,h-.028],[r,h],[r-.015,h+.006],[r-.029,h],[r-.034,h-.046],[r*.77,.099],[r*.72,.062],[0,.062]]
  add(o,new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),72),metal,0)
  lip(o,r,h);lip(o,r*.83,.064)
  return o
 }
 const bucket=vessel(2.49,.42,.53,.86)
 detail(bucket,brass,[bead(.454,.154,.006),bead(.457,.178,.004),bead(.517,.735,.005),bead(.52,.754,.009)])
 detail(bucket,slate,[bead(.451,.134,.01),bead(.516,.72,.007)])
 const rivets=[]
 for(const sign of [-1,1]){
  rivets.push(new T.CylinderGeometry(.068,.078,.052,32).rotateZ(-sign*Math.PI/2).translate(sign*.512,.652,0))
  rivets.push(new T.SphereGeometry(.036,16,10).translate(sign*.546,.652,0))
 }
 detail(bucket,brass,rivets)
 for(let k=0;k<8;k++){
  const cube=ice.clone();cube.userData.cold=k;cube.material=ice.material.clone();cube.material.opacity=.86
  cube.scale.setScalar(.59);cube.rotation.set(k*.39,k*1.8,.4)
  cube.position.set(.205*Math.cos(k*2.4),.66+k*.049,.209*Math.sin(k*2.4))
  bucket.add(cube)
 }
 for(let i=0;i<2;i++){
  const hoop=add(bucket,new T.TorusGeometry(.109,.018,12,36),brass,.552)
  hoop.position.x=i?.549:-.549;hoop.rotation.y=Math.PI*.5
 }
 const barspoon=vessel(1.12,1.14,.165,.49)
 const utensil=spoon.clone()
 utensil.scale.setScalar(.59);utensil.rotation.z=.054;utensil.rotation.x=Math.PI;utensil.position.y=2.43
 barspoon.add(utensil)
 const tray=group(-1.93,.013,1.39)
 add(tray,new RoundedBoxGeometry(1.96,.165,1.04,4,.08),slate,0)
 add(tray,new RoundedBoxGeometry(1.93,.026,1.01,4,.012),brass,.065)
 add(tray,new RoundedBoxGeometry(1.91,.03,.99,4,.014),slate,.087)
 const fruit=group(-2.34,.169,1.52),herbs=group(-1.46,.153,1.37)
 function bind(lime,mint){
  fruit.clear();herbs.clear()
  for(let j=0;j<3;j++){
   const slice=lime.clone();slice.visible=true;slice.scale.setScalar(.8)
   slice.position.set(.076*j,.085*j,-.094*j);slice.rotation.set(-1.30,0,j*.37);fruit.add(slice)
   const sprig=mint.clone();sprig.visible=true;sprig.position.set(.105*(j-1),.116,.01*j)
   sprig.rotation.set(-.67,j*1.44,j*.62-.61);sprig.scale.setScalar(.84);herbs.add(sprig)
  }
 }
 return {items:[bucket,barspoon,fruit,herbs],bind,utensil}
}

// Defocused practical lights and shelves, drawn once for the workbench.
export function backbar(){
 const c=document.createElement('canvas');c.width=1600;c.height=950
 const g=c.getContext('2d')
 let seed=78
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle='#0c1519';g.fillRect(0,0,1600,950)
 for(let row=0;row<3;row++){
  const y=92+row*257
  g.fillStyle='#382520';g.fillRect(0,y,1600,35)
  for(let k=0;k<16;k++){
   const x=k*102,h=80+random()*87
   const glow=g.createRadialGradient(x,y,1,x,y,178)
   glow.addColorStop(0,k<9?'#ff9f3eab':'#48acc383');glow.addColorStop(1,'#0000')
   g.fillStyle=glow;g.fillRect(x-178,y-178,356,356)
   g.fillStyle=['#40251c','#231717','#0f2627','#302115'][k%4]
   g.beginPath();g.roundRect(x-32,y-h,65,h,16);g.fill()
   g.fillRect(x-11,y-h-52,22,60);g.fillStyle='#ffe5ae48';g.fillRect(x-24,y-h+20,7,h*.63)
   g.fillStyle='#f1b95b40';g.fillRect(x-24,y-h*.56,51,48)
  }
 }
 for(let j=0;j<65;j++){
  g.fillStyle=j%3?'#ffb557a4':'#fff1ae94';g.beginPath()
  g.arc(random()*1600,random()*585,5+random()*19,0,7);g.fill()
 }
 const out=document.createElement('canvas');out.width=c.width;out.height=c.height
 const ctx=out.getContext('2d');ctx.filter='blur(15px)';ctx.drawImage(c,-22,-22,1644,994)
 return new T.CanvasTexture(out)
}
