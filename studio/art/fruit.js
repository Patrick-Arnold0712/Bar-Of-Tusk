import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
const group=new T.Group()
function mesh(geo,mat,parent){
 const m=new T.Mesh(geo,mat);parent.add(m);return m
}
let seed=938
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function paint(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size
 const g=c.getContext('2d');g.scale(size/1024,size/1024);draw(g)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const lime=new T.Group();lime.name='Lime';group.add(lime)
const face=paint(2048,g=>{
 g.translate(512,512)
 const ring=(r,color)=>{g.fillStyle=color;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill()}
 ring(730,'#407209');ring(497,'#759500');ring(488,'#b1bb28')
 ring(480,'#e9e794');ring(468,'#f3eda6')
 for(let i=0;i<10;i++){
  g.rotate(Math.PI/5)
  g.save()
  const edge=441+rand()*6
  g.beginPath();g.moveTo(43,6);g.lineTo(edge-36,6)
  g.quadraticCurveTo(edge,3,edge,46)
  g.arc(0,0,edge,.104,.532)
  g.quadraticCurveTo(367,261,330,232)
  g.lineTo(36,20);g.quadraticCurveTo(15,7,43,6)
  g.closePath()
  const color=g.createRadialGradient(0,0,10,0,0,460)
  color.addColorStop(0,'#eeea80');color.addColorStop(.35,'#c8c929')
  color.addColorStop(1,i%2?'#a3af07':'#adb718')
  g.fillStyle=color;g.fill();g.clip()
  for(let j=0;j<250;j++){
   g.save();g.rotate(rand()*.628)
   let r=52+rand()*387
   g.translate(r,0);g.rotate((rand()-.5)*.28)
   const w=2+rand()*7,l=13+rand()*86
   g.beginPath();g.moveTo(-l,0)
   g.bezierCurveTo(.98*l,-w*2,1.15*l,1.4*w,-l,0)
   g.fillStyle=['#faf48725','#7484071a','#f8ffdc18'][j%3];g.fill()
   g.strokeStyle='#f9ffa430';g.lineWidth=1.1;g.stroke()
   if(j%6===1){g.beginPath();g.ellipse(l*.55,-w*.33,l*.19,1.36,0,0,7);g.fillStyle='#ffffeba0';g.fill()}
   g.restore()
  }
  g.restore()
 }
 for(let j=0;j<5700;j++){
  g.rotate(2.37);g.fillStyle=j%2?'#f3ff9166':'#38500044';g.fillRect(477+rand()*37,0,3,3)
 }
})
const rind=paint(1024,g=>{
 g.fillStyle='#477408';g.fillRect(0,0,1024,1024)
 for(let j=0;j<46000;j++){g.fillStyle=j%2?'#cfff4c68':'#173d2077';g.fillRect(rand()*1024,rand()*1024,2,11)}
})
rind.wrapS=rind.wrapT=T.RepeatWrapping
const radius=.469,halfSlot=.023,halfDepth=.055,gap=Math.asin(halfSlot/radius)
const outline=new T.Shape()
outline.absarc(0,0,radius,-Math.PI/2+gap,1.5*Math.PI-gap,false)
outline.lineTo(-halfSlot,-.076);outline.lineTo(halfSlot,-.076);outline.closePath()
const wheel=new T.ExtrudeGeometry(outline,{depth:2*halfDepth,bevelEnabled:false,curveSegments:128})
wheel.translate(0,0,-halfDepth)
const uv=wheel.attributes.uv,p=wheel.attributes.position
for(let i=0;i<p.count;i++){
 if(i<wheel.groups[0].count)uv.setXY(i,.5+p.getX(i)/(2*radius),.5+p.getY(i)/(2*radius))
 else uv.setXY(i,Math.atan2(p.getY(i),p.getX(i))/Math.PI,p.getZ(i))
}
mesh(wheel,[new T.MeshStandardMaterial({map:face,roughness:.32}),new T.MeshStandardMaterial({map:rind,roughness:.38})],lime)
const mint=new T.Group();mint.name='Mint';group.add(mint)
const stalk=new T.CatmullRomCurve3([[-.071,-.55,0],[-.034,-.21,.023],[0,0,0],[.044,.074,0]].map(a=>new T.Vector3(...a)))
mesh(new T.TubeGeometry(stalk,24,.017,12,false),new T.MeshStandardMaterial({color:0x719c0a}),mint)
const leafMap=paint(1024,g=>{
 let bg=g.createLinearGradient(0,0,1024,0)
 ;['#9abe12','#4e8e01','#275c02','#447700','#7eab04'].forEach((c,i)=>bg.addColorStop(i/4,c))
 g.fillStyle=bg;g.fillRect(0,0,1024,1024)
 for(let j=0;j<50000;j++){g.fillStyle=j%2?'#d7eb5a25':'#14360033';g.fillRect(rand()*1024,rand()*1024,5,4)}
 function vein(x,y,cx,cy,X,Y,w){
  for(let i=1;i>=0;i--){g.strokeStyle=i?'#152a004d':'#d8ee5eb0';g.beginPath();g.moveTo(x,y+i*6);g.quadraticCurveTo(cx,cy+i*5,X,Y);g.lineWidth=i?w*2:w;g.stroke()}
 }
 for(let s of [-1,1])for(let j=0;j<9;j++){
  const y=128+j*104+s*14
  vein(512,y,512+386*s,y-52,512+526*s,y-233,5)
  for(let k=0;k<7;k++){
   let x=512+s*(70+k*58),v=y-12-k*17
   vein(x,v,x+6*s,v-30,x+61*s,v-94,1.7)
  }
 }
 vein(512,1024,510,560,512,0,11)
})
for(let i=0;i<4;i++){
 const geo=new T.PlaneGeometry(1,1,42,94),p=geo.attributes.position
 for(let j=0;j<p.count;j++){
  let u=p.getX(j),v=p.getY(j)+.5,w=Math.sin(v*Math.PI),b=Math.abs(u)
  const groove=Math.sin(61*v-8*b)
  p.setXYZ(j,u*.29*Math.pow(w,.76)*(1+.054*Math.sin(v*97)),v*[.526,.46,.59,.49][i],
    w*(.16*b+.009*groove+.003*Math.sin(u*51+groove))-.13*v*v)
 }
 geo.computeVertexNormals()
 const leaf=mesh(geo,new T.MeshStandardMaterial({map:leafMap,roughness:.44,side:T.DoubleSide}),mint)
 leaf.rotation.order='ZXY';leaf.rotation.z=[.84,.31,-.67,-1.31][i];leaf.rotation.x=[.32,-.84,.11,.35][i];leaf.rotation.y=[-.56,.31,-.08,.62][i]
}
window.bake=async()=>{
 const buffer=await new GLTFExporter().parseAsync(group,{binary:true})
 const a=new Uint8Array(buffer),out=[]
 for(let i=0;i<a.length;i+=24576)out.push(btoa(String.fromCharCode(...a.subarray(i,i+24576))))
 return out.join('')
}
