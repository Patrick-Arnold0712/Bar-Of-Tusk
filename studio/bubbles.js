import {cup} from './vessels.js'
import {Vector3,Quaternion,MathUtils} from 'three'

// Gas tracers in cup-local coordinates. Small bubbles rapidly reach a drag-limited
// rise speed; stirring adds tangential flow. Rounded boxes match Rapier ice.
const V=()=>new Vector3(),up=new Vector3(0,1,0)
export function carbonation(nodes,ice,waves){
 const pool=nodes.map(mesh=>({mesh,p:mesh.position,v:V(),r:0}))
 const solids=ice.map(body=>({body,inv:new Quaternion()}))
 const q=V(),normal=V(),near=V()
 let clock=0,seed=184,primed=false
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const stats={pops:0,contacts:0,releases:0}
 function reset(){primed=false;clock=0;seed=184;for(const b of pool){b.mesh.visible=false;b.r=0;b.delay=0}}
 function spawn(b,h,initial){
  const source=Math.floor(random()*7),a=source*2.4+.055*(random()-.5)
  b.r=.006+.018*random()**2.1
  b.phase=random()*6.28;b.age=0;b.delay=0
  b.stick=random()<.16?random()*1.1+.15:0
  const radius=b.stick?.68-b.r:.36+.212*Math.sin(source*1.84)+.035*random()
  const height=initial?random():(b.stick?random()*.69:.015)
  b.p.set(Math.sin(a)*radius,cup.base+b.r+(h-2*b.r)*height,Math.cos(a)*radius)
  b.v.set(0,0,0)
 }
 function collide(b,r,stir){
  const {p,v}=b
  for(const {body,inv} of solids){
   if(!body.visible||Math.abs(body.position.y-p.y)>.49)continue
   q.copy(p).sub(body.position).applyQuaternion(inv)
   near.copy(q).clampScalar(-.19,.19)
   normal.copy(q).sub(near)
   const d=normal.length()
   if(d>=.064+r)continue
   if(d<1e-6){
    const abc=['x','y','z'].sort((a,c)=>Math.abs(q[c])-Math.abs(q[a]))
    normal.set(0,0,0);normal[abc[0]]=Math.sign(q[abc[0]])||1;near[abc[0]]=.19*normal[abc[0]]
   }else normal.divideScalar(d)
   p.copy(near).addScaledVector(normal,.064+r).applyQuaternion(body.quaternion).add(body.position)
   normal.applyQuaternion(body.quaternion)
   v.addScaledVector(normal,-Math.min(0,v.dot(normal)))
   // Break symmetry under flat ice so bubbles can slip around an edge.
   if(normal.y<-.6){v.x+=.018*Math.cos(b.phase);v.z+=.018*Math.sin(b.phase)}
   b.stick=0;stats.contacts++
  }
  const length=Math.hypot(p.x,p.z),limit=cup.radius(p.y)-.008-r
  if(length>limit){
   normal.set(p.x/length,0,p.z/length)
   p.addScaledVector(normal,limit-length)
   v.addScaledVector(normal,-Math.max(0,v.dot(normal)))
  }
  p.y=Math.max(cup.base+r,p.y)
 }
 function advance(dt,h,stir){
  if(h<.09){if(primed)reset();return}
  for(const s of solids)if(s.body.visible)s.inv.copy(s.body.quaternion).invert()
  const steps=Math.max(1,Math.ceil(dt*90)),step=dt/steps
  for(let k=0;k<steps;k++){
   clock+=step
   for(let i=0;i<pool.length;i++){
    const b=pool[i],{mesh,p,v}=b
    if(i>=Math.min(pool.length,Math.round(h*(22+stir*9)))){mesh.visible=false;b.r=0;continue}
    if(!b.r){
     if((b.delay-=step)>0)continue
     spawn(b,h,!primed)
    }
    b.age+=step
    const r=b.r*(1+.14*(p.y-cup.base)/h)
    if(b.stick>0){
     b.stick-=step*(1+stir*16)
     if(b.stick<=0){stats.releases++;v.set(-p.x*.23,.09,-p.z*.23)}
    }else{
     const flow=clock*2.6+b.phase+p.y*4
     const rise=.074+.74*(r/.026)**1.45
     const drift=.024+.015*Math.sin(b.phase)
     const drag=1-Math.exp(-step*11)
     v.x+=(-stir*3.3*p.z+drift*Math.cos(flow)-v.x)*drag
     v.z+=(stir*3.3*p.x+drift*Math.sin(flow*.83)-v.z)*drag
     v.y+=(rise+.16*stir*Math.sin(flow)-v.y)*drag
     p.addScaledVector(v,step)
    }
    collide(b,r,stir)
    const surface=cup.base+h+waves.height(p.x,p.z)*(1-MathUtils.smoothstep(Math.hypot(p.x,p.z),.54,.683))
    const left=surface-p.y
    if(left<=0||b.age>25){
     if(left<=0&&left>-.03&&r>.012)waves.impulse(p.x,p.z,r*.016)
     stats.pops++;mesh.visible=false;b.r=0;b.delay=.25+random()*1.65;continue
    }
    const visible=r*Math.min(1,left/r)*Math.min(1,b.age*5)
    mesh.visible=true
    mesh.scale.set(visible,visible*(1-.072*r/.026+.017*Math.sin(clock*8+b.phase)),visible)
   }
   primed=true
  }
 }
 reset()
 return {advance,reset,stats}
}

