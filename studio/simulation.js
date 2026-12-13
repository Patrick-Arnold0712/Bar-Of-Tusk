import {cup} from './vessels.js'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'

// Circular 2D damped wave equation. Reflecting boundary, CFL = 0.43.
export function water(){
 const n=49,mid=24,len=n*n,level=new Float32Array(len),velocity=new Float32Array(len)
 const cells=[]
 for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
  const inside=(x,z)=>Math.hypot(x-mid,z-mid)<=23
  if(!inside(i,j))continue
  const k=j*n+i
  cells.push([k,...[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>inside(i+x,j+z)?k+x+z*n:k)])
 }
 function impulse(x,z,v){
  const a=mid+x*22/cup.r1,b=mid+z*22/cup.r1
  for(const [k] of cells){
   const d=((k%n-a)**2+(Math.floor(k/n)-b)**2)/21
   if(d<8)velocity[k]+=v*(1-d)*Math.exp(-d)
  }
 }
 function height(x,z){
  const k0=22/Math.max(cup.r1,Math.hypot(x,z)),a=mid+x*k0,b=mid+z*k0,i=Math.floor(a),j=Math.floor(b),k=i+j*n
  return T.MathUtils.lerp(T.MathUtils.lerp(level[k],level[k+1],a-i),T.MathUtils.lerp(level[k+n],level[k+n+1],a-i),b-j)
 }
 function step(speed,t){
  if(speed>.002)impulse(.41*Math.cos(t),.41*Math.sin(t),speed*.0019)
  let mean=0
  for(const [k,a,b,c,d] of cells){
   velocity[k]=.968*(velocity[k]+.185*(level[a]+level[b]+level[c]+level[d]-4*level[k]))
   mean+=level[k]+velocity[k]
  }
  mean/=cells.length
  for(const [k] of cells)level[k]=T.MathUtils.clamp(level[k]+velocity[k]-mean,-.072,.072)
 }
 return {step,impulse,height,reset(){level.fill(0);velocity.fill(0)}}
}

export async function physics(cubes,wave,contact=()=>{}){
 await R.init()
 const world=new R.World({x:0,y:-9.81,z:0})
 world.timestep=1/90;world.numSolverIterations=10;world.maxCcdSubsteps=4
 let fixed
 function vessel(){
  if(fixed)world.removeRigidBody(fixed)
  fixed=world.createRigidBody(R.RigidBodyDesc.fixed())
  world.createCollider(R.ColliderDesc.cylinder(.05,cup.r0+.045).setTranslation(0,cup.base-.05,0),fixed)
  const tilt=Math.atan(cup.slope),half=Math.hypot(cup.depth,cup.r1-cup.r0)/2
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32,r=(cup.r1+cup.r0)/2+.032*Math.cos(tilt)
   const rot=new T.Quaternion().setFromEuler(new T.Euler(tilt,a,0,'YXZ'))
   world.createCollider(R.ColliderDesc.cuboid(cup.r1*.051,half+.006,.032)
    .setRotation(rot).setTranslation(r*Math.sin(a),cup.base+cup.depth/2-.032*Math.sin(tilt),r*Math.cos(a)),fixed)
  }
 }
 vessel()
 const bodies=[],wet=[];let kind=0,hull,radius=.254
 let dropPoint=null;let lag=0,clock=0,phase=0,prev=0
 function clear(){
  while(bodies.length)world.removeRigidBody(bodies.pop())
  dropPoint=null;wet.length=0;wave.reset();lag=clock=phase=prev=0
 }
 function advance(dt,count,h,speed){
  if(Math.abs(h-prev)>.005)wave.impulse(-.22,.2,T.MathUtils.clamp((h-prev)*.08,-.016,.016))
  prev=h
  while(bodies.length>count){world.removeRigidBody(bodies.pop());wet.pop()}
  while(bodies.length<count){
   const i=bodies.length,a=[2.49,.18,3.17,.05,2.8,-.34][i]
   let y=count===4&&h>2.6?[.994,1.66,2.31,3.046][i]:.68+i*.537
   if(cup.id!==0)y=cup.base+(cup.id===2?.61:.39)+Math.floor(i/3)*.61
   if(clock>0)y=Math.max(cup.base+h+.38,...bodies.map(b=>b.translation().y+.58),.88)
   const spawn=dropPoint
   if(spawn)y=Math.max(cup.lip+.515,y)
   dropPoint=null
   const q=new T.Quaternion().setFromEuler(new T.Euler([.19,-.22,.23,.35,.18,-.2][i],[.15,-.19,.12,-.08,.1,.1][i],[.32,-.4,.44,-.32,.37,-.22][i]))
   const b=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(spawn?.x??.259*Math.cos(a),y,spawn?.z??.259*Math.sin(a))
    .setRotation(q).setAngularDamping(2).setCcdEnabled(true))
   const collider=kind===1?R.ColliderDesc.ball(.304):kind===2?R.ColliderDesc.convexHull(hull):R.ColliderDesc.roundCuboid(.19,.19,.19,.064)
   world.createCollider(collider.setFriction(kind===1?.08:.13).setRestitution(kind===2?.19:.12),b)
   bodies.push(b);wet.push(0)
  }
  lag+=dt
  while(lag>=world.timestep){
   lag-=world.timestep;clock+=world.timestep;phase+=speed*.07
   wave.step(speed,phase)
   bodies.forEach((b,i)=>{
    const {x,y,z}=b.translation(),v=b.linvel(),m=b.mass()
    const s=h>0?T.MathUtils.clamp((cup.base+h+wave.height(x,z)-y+radius)/(2*radius),0,1):0
    if(s>0 && !wet[i] && v.y<-.3)wave.impulse(x,z,Math.max(-.024,v.y*.007))
    wet[i]=s
    b.resetForces(true);b.resetTorques(true)
    b.setLinearDamping(.28+s*1.55)
    b.addForce({x:-m*z*speed*s*12,y:m*s*(10.7-.85*v.y),z:m*x*speed*s*12},true)
    b.addTorque({x:.011*m*s*speed,y:-.68*m*speed*s,z:.06*m*s*speed},true)
   })
   const before=bodies.map(b=>b.linvel())
   world.step()
   bodies.forEach((b,i)=>{
    const a=before[i],v=b.linvel()
    const p=b.translation()
    if(p.y<cup.base-.7||Math.hypot(p.x,p.z)>cup.r1+.6){
     b.setTranslation({x:0,y:cup.lip+.33,z:0},true);b.setLinvel({x:0,y:0,z:0},true)
    }
    const impulse=Math.hypot(v.x-a.x,v.y-a.y,v.z-a.z)
    if(dt>0&&impulse>.5)contact(impulse,b.translation().x,wet[i]>.2,h/cup.depth,kind)
   })
  }
  cubes.forEach((c,i)=>{
   c.visible=i<count
   if(c.visible){c.position.copy(bodies[i].translation());c.quaternion.copy(bodies[i].rotation())}
  })
 }
 function push(index,point,impulse){
  bodies[index]?.applyImpulseAtPoint(impulse,point,true)
 }
 return {advance,clear,push,shape(k,points){vessel();kind=k;hull=points;radius=[.254,.304,.309][k];clear()},drop(x,a){dropPoint={x:x*Math.cos(a),z:x*Math.sin(a)}}}
}


// Cylindrical dye field: periodic in azimuth, closed at top and bottom.
// Semi-Lagrangian backtrace and explicit diffusion in a prescribed stirring flow.
export function dyeField(){
 const W=128,H=80,N=W*H
 let dye=new Float32Array(N),next=new Float32Array(N),phase=0,old=-1,mix=-1
 const bytes=new Uint8Array(N),tex=new T.DataTexture(bytes,W,H,T.RedFormat)
 tex.wrapS=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter
 const at=(x,y)=>dye[(x+W)%W+W*Math.max(0,Math.min(H-1,y))]
 function advance(dt,red,blend,speed){
  if(red===old && mix===blend && speed<.003)return
  const d=Math.min(1,red*2.9),init=red!==old || blend<mix || (speed<.003&&blend!==mix)
  if(init){
   phase=0
   for(let y=0;y<H;y++){
    const r=(1-T.MathUtils.smoothstep(y/(H-1),.015+d*.6,.56+d))*T.MathUtils.smoothstep(red,0,.082)
    dye.fill(r,y*W,(y+1)*W)
   }
  }else{
   const t=dt*speed
   phase+=t*3
   for(let y=0;y<H;y++){
    const z=y/(H-1),s=Math.sin(Math.PI*z)
    for(let x=0;x<W;x++){
     const a=x*2*Math.PI/W-phase
     const u=x-t*(39+24*s+10*Math.sin(a*2)*Math.cos(z*Math.PI))
     const v=y+t*s*(12*Math.cos(2*a)+6*Math.sin(3*a+z*5))
     const i=Math.floor(u),j=Math.floor(v),k=x+y*W
     const sample=T.MathUtils.lerp(T.MathUtils.lerp(at(i,j),at(i+1,j),u-i),T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),u-i),v-j)
     next[k]=T.MathUtils.lerp(sample,(at(x-1,y)+at(x+1,y)+at(x,y-1)+at(x,y+1))*.25,Math.min(.6,t*6))
    }
   }
   ;[next,dye]=[dye,next]
  }
  for(let i=0;i<N;i++)bytes[i]=Math.round(255*dye[i])
  tex.needsUpdate=true;old=red;mix=blend
 }
 return {tex,advance}
}


