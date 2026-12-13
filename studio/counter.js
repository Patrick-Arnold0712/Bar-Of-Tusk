import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const W=336,H=120,S=30,N=W*H
const {clamp}=T.MathUtils
const worldX=x=>(x+.5-W/2)/S, worldZ=y=>(y+.5-H/2)/S
// Three conserved amounts per cell. Neighbour flux carries the source mixture;
// contact-line pinning leaves disconnected beads instead of an infinite halo.
export function film(){
 const v=new Float32Array(N*3),pin=new Float32Array(N),blocked=new Uint8Array(N)
 const bytes=new Uint8Array(N*4)
 let lag=0,life=0,dirty=false,total=0,cells=0
 for(let k=0;k<N;k++){
  const x=worldX(k%W),z=worldZ(Math.floor(k/W))
  blocked[k]=Math.hypot(x,z)<.722
  pin[k]=.007+.003*Math.sin(x*12+z*8)+.002*Math.cos(z*23-x*6)
 }
 function add(x,z,i,ml){
  const k=clamp(Math.floor(x*S+W/2),0,W-1)+W*clamp(Math.floor(z*S+H/2),0,H-1)
  if(blocked[k])return false
  v[3*k+i]+=ml;life=4;dirty=true;total+=ml
  return true
 }
 function exchange(a,b){
  if(blocked[a]||blocked[b])return
  let j=a*3,k=b*3
  const va=v[j]+v[j+1]+v[j+2],vb=v[k]+v[k+1]+v[k+2]
  if(va+vb===0)return
  if(vb>va){const tmp=j;j=k;k=tmp}
  const hi=Math.max(va,vb),head=Math.abs(va-vb)-pin[vb>va?b:a]*.22
  if(head<=0||hi<pin[vb>va?a:b])return
  const f=head/hi*(.192-.115*v[j+2]/hi-.03*v[j+1]/hi)
  for(let i=0;i<3;i++){
   const delta=f*v[j+i];v[j+i]-=delta;v[k+i]+=delta
  }
 }
 function advance(dt){
  if(life>0){
   life-=dt;lag+=dt;dirty=true
   while(lag>=1/90){
    lag-=1/90
    for(let k=0;k<N;k++){
     if(k%W!==W-1)exchange(k,k+1)
     if(k<N-W)exchange(k,k+W)
    }
   }
  }
  if(!dirty)return false
  dirty=false;cells=0;total=0
  for(let k=0;k<N;k++){
   const j=3*k,d=v[j]+v[j+1]+v[j+2]
   total+=d
   if(d>0)cells++
   for(let i=0;i<3;i++)bytes[k*4+i]=d?Math.round(255*v[j+i]/d):0
   bytes[k*4+3]=Math.round(255*d/(d+.012))
  }
  return true
 }
 function wipe(a,b){
  // Swept elliptical footprint; a fast pointer move cannot skip a strip.
  const dx=(b.x-a.x)/.52,dz=(b.z-a.z)/.37,den=dx*dx+dz*dz
  let removed=0
  for(let k=0;k<N;k++){
   const j=3*k,d=v[j]+v[j+1]+v[j+2]
   if(!d)continue
   const x=(worldX(k%W)-a.x)/.52,z=(worldZ(Math.floor(k/W))-a.z)/.37
   const t=den?clamp((x*dx+z*dz)/den,0,1):0
   if((x-t*dx)**2+(z-t*dz)**2>1)continue
   v[j]=v[j+1]=v[j+2]=0;removed+=d
  }
  if(removed){total=Math.max(0,total-removed);dirty=true}
  return removed
 }
 function clear(){v.fill(0);bytes.fill(0);lag=life=total=cells=0;dirty=true}
 return {add,wipe,advance,clear,bytes,get total(){return total},get cells(){return cells}}
}

export function counter(parent){
 const field=film(),tex=new T.DataTexture(field.bytes,W,H)
 tex.minFilter=tex.magFilter=T.LinearFilter
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{palette:{value:[0x385055,0xff8309,0x990f30].map(c=>new T.Color(c))},wet:{value:tex},pixel:{value:new T.Vector2(1/W,1/H)}},
  vertexShader:`varying vec2 st;
  void main(){st=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 palette[3];uniform sampler2D wet;uniform vec2 pixel;varying vec2 st;
  void main(){
   vec4 a=texture2D(wet,st);
   if(a.a<.021)discard;
   vec3 ratio=a.rgb/max(.001,dot(a.rgb,vec3(1.)));
   vec3 base=mat3(palette[0],palette[1],palette[2])*ratio;
   vec2 g=vec2(texture2D(wet,st+vec2(pixel.x,0.)).a-texture2D(wet,st-vec2(pixel.x,0.)).a,
    texture2D(wet,st+vec2(0.,pixel.y)).a-texture2D(wet,st-vec2(0.,pixel.y)).a);
   float rim=length(g);
   float glint=pow(max(0.,dot(normalize(vec3(g*4.,.39)),normalize(vec3(.42,-.86,.35)))),12.);
   vec3 c=base*(.54+.54*a.a)+vec3(.027,.054,.06)+vec3(1.,.84,.57)*(glint*.86+rim*.22);
   gl_FragColor=vec4(c,smoothstep(.02,.19,a.a)*(.47+.35*a.a+.14*rim));
   #include <colorspace_fragment>
  }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(W/S,H/S),mat)
 mesh.rotation.x=-Math.PI/2;mesh.position.y=-.069;mesh.renderOrder=.12;mesh.visible=false;parent.add(mesh)
 function wet(x,z,i,ml){
  let main=ml
  // Separate small satellite drops, debited from the same impact volume.
  for(let j=0;j<Math.min(6,Math.ceil(ml*1.3));j++){
   const a=Math.random()*Math.PI*2,d=.36+Math.random()*.91
   const xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d
   const drop=Math.min(.004+Math.random()*.003,main*.04)
   if(Math.abs(xx)<5.45&&field.add(xx,zz,i,drop))main-=drop
  }
  field.add(x,z,i,main)
 }
 function advance(dt){
  if(field.advance(dt)){tex.needsUpdate=true;mesh.visible=field.cells>0}
 }
 return {wet,advance,field,recolor(specs){mat.uniforms.palette.value.forEach((c,i)=>c.setHex(specs[i][3]).multiplyScalar(i===0?.21:.76))}}
}

export function towel(set,field){
 const cloth=new T.Group(),home=new T.Vector3(2.35,-.069,1.75)
 set.add(cloth);cloth.position.copy(home);cloth.rotation.y=-.13
 const fabric=document.createElement('canvas');fabric.width=512;fabric.height=320
 const ctx=fabric.getContext('2d')
 ctx.fillStyle='#c2dcd4';ctx.fillRect(0,0,512,320)
 for(const x of [36,48,68,440,452,472]){
  ctx.fillStyle='#205458';ctx.fillRect(x,0,x===48||x===452?14:4,320)
 }
 for(let i=0;i<512;i+=3){ctx.fillStyle='#153e3736';ctx.fillRect(i,0,1,320)}
 for(let i=0;i<320;i+=3){ctx.fillStyle='#ffffff65';ctx.fillRect(0,i,512,1)}
 ctx.setLineDash([6,3]);ctx.lineWidth=1.7
 for(const y of [9,14,306,311]){
  ctx.strokeStyle=y%2?'#739892':'#f3ece0'
  ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke()
 }
 ctx.fillStyle='#285354';ctx.font='bold 16px Georgia';ctx.fillText('V E S P E R',318,284)
 const map=new T.CanvasTexture(fabric);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshStandardMaterial({map,roughness:.94,bumpMap:map,bumpScale:.0025})
 for(let i=0;i<3;i++){
  const geo=new RoundedBoxGeometry(1.09-.025*i,.048,.76,10,.023)
  const p=geo.attributes.position
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getZ(j)
   p.setY(j,p.getY(j)+.009*Math.sin(17*x+z*3)+.007*Math.sin(28*z+x*5)+.009*Math.cos(11*x-6*z))
  }
  geo.computeVertexNormals()
  const fold=new T.Mesh(geo,mat)
  fold.castShadow=true;fold.position.set(i*.018,.032+.047*i,.012*i);fold.rotation.y=.025*i;cloth.add(fold)
 }
 const plane=new T.Plane(new T.Vector3(0,1,0),.069),point=new T.Vector3()
 let last=null,absorbed=0
 function drag(ray){
  if(!ray.intersectPlane(plane,point))return
  point.x=clamp(point.x,-5.55,5.55);point.z=clamp(point.z,-2,2.3)
  if(last){
   absorbed+=field.wipe(last,point)
   cloth.rotation.y=clamp((point.x-last.x)*.4,-.2,.2)
  }
  cloth.position.copy(point);cloth.scale.y=.64
  mat.color.setScalar(1-.48*(1-Math.exp(-absorbed/14)))
  last=point.clone()
 }
 function release(){
  last=null;cloth.position.copy(home);cloth.scale.y=1;cloth.rotation.y=-.13
 }
 function clear(){release();absorbed=0;mat.color.setScalar(1)}
 return {cloth,drag,release,clear,pick(){last=home.clone()}}
}
