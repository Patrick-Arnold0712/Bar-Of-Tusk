import {cup} from './vessels.js'
import {strike,runoff} from './impact.js'
import * as T from 'three'
const {clamp,smoothstep}=T.MathUtils
const gravity=76, table=-.068
const flight=(dy,v)=>(Math.sqrt(v*v+2*gravity*dy)-v)/gravity

// Bottles rotate around the nozzle. The pourer restricts discharge; syrup has a smaller coefficient.
export function discharge(b,i,max,origin=new T.Vector3()){
 const angle=Math.abs(b.rotation.z),head=clamp(-Math.cos(angle),0,1)
 const rate=max*Math.sqrt(head)*smoothstep(head,0,.26)
 const speed=(i===2?2.2:4.2)*Math.sqrt(head)
 const vx=-Math.sin(b.rotation.z)*speed, down=head*speed
 const {x,y,z}=b.position
 const cross=x-origin.x+vx*flight(y-cup.lip,down)
 const radius=.012+.005*Math.sqrt(rate)
 const caught=1-smoothstep(Math.hypot(cross,z-origin.z),cup.r1-radius,cup.r1+radius)
 return {origin,x,y,z,vx,down,cross,radius,rate,caught,i}
}

export function jets(parent,specs,wet=()=>{}){
 const pending=[]
 const mat=new T.MeshPhysicalMaterial({roughness:.08,clearcoat:1,transparent:true,opacity:.88,depthWrite:false})
 const tube=new T.BufferGeometry()
 const attribute=()=>new T.BufferAttribute(new Float32Array(384*24*3),3).setUsage(T.DynamicDrawUsage)
 const xyz=attribute(),normals=attribute(),rgb=attribute(),indices=[]
 for(let j=0;j<384;j++)for(let k=0;k<12;k++){
  const a=j*24+k,b=j*24+(k+1)%12
  indices.push(a,b,a+12,b,b+12,a+12)
 }
 tube.setIndex(indices);tube.setAttribute('position',xyz);tube.setAttribute('normal',normals);tube.setAttribute('color',rgb)
 mat.vertexColors=true
 const lines=new T.Mesh(tube,mat)
 lines.frustumCulled=false;lines.renderOrder=9;tube.setDrawRange(0,0);parent.add(lines)
 let count=0
 const colors=specs.slice(0,3).map(s=>new T.Color(s[3]))
 function segment(a,b,q,t0,t1){
  if(count>=384||a.y<=b.y)return
  const color=colors[q.i]
  for(let side=0;side<2;side++){
   const p=side?b:a,t=side?t1:t0
   const dy=q.down+gravity*t
   const speed=Math.hypot(q.vx,dy)
   const r=q.radius*Math.sqrt((1+Math.hypot(q.vx,q.down))/(1+speed))
   for(let k=0;k<12;k++){
    const idx=count*24+side*12+k
    const x=Math.cos(k*Math.PI/6),z=Math.sin(k*Math.PI/6)
    xyz.setXYZ(idx,p.x+r*x,p.y,p.z+r*z)
    normals.setXYZ(idx,x*dy/speed,x*q.vx/speed,z)
    rgb.setXYZ(idx,color.r,color.g,color.b)
   }
  }
  count++
 }
 // Each slice keeps its own initial velocity, even after release or a change of aim.
 function emit(q,ml,dt){
  for(const inside of [true,false]){
   const amount=ml*(inside?q.caught:1-q.caught)
   if(amount<=0)continue
   pending.push({...q,inside,amount,age:0,duration:dt})
  }
 }
 function advance(dt,level,land,cubes=[],onIce=()=>{}){
  count=0
  for(let k=pending.length-1;k>=0;k--){
   const q=pending[k],y=q.inside?level:table
   const stop=flight(q.y-y,q.down),edge=flight(q.y-cup.lip,q.down)
   const at=t=>{
    let x=q.x+q.vx*t
    if(t>=edge){
     if(q.inside){
       const limit=cup.radius(q.y-q.down*t-gravity*t*t/2)-.025
       x=q.origin.x+clamp(x-q.origin.x,-limit,limit)
      }
     else{
      const side=Math.sign(q.cross)||1
      x=q.origin.x+side*Math.max(cup.r1+cup.wall+.03,side*(x-q.origin.x))
     }
    }
    return new T.Vector3(x,q.y-q.down*t-gravity*t*t/2,q.z)
   }
   const prev=q.age; q.age+=dt
   if(q.inside&&!q.hit){
    const hit=strike(cubes,at,Math.max(prev,edge),Math.min(q.age,stop))
    if(hit&&hit.point.y>level+.022){
     q.hit=hit;hit.streams=runoff(hit,q)
     onIce(q,hit)
    }
   }
   const start=Math.max(0,q.age-q.duration),end=Math.min(q.age,stop,q.hit?.time??Infinity)
   const n=Math.ceil((end-start)*135)
   let a=at(start)
   for(let j=1;j<=n;j++){
    const t=start+(end-start)*j/n,b=at(t)
    segment(a,b,q,start+(end-start)*(j-1)/n,t)
    a=b
   }
   if(q.hit){
    let done=true
    for(const path of q.hit.streams){
     if(path.landed)continue
     const limit=path.stop(level)
     const lo=Math.max(0,start-q.hit.time),hi=Math.min(limit,q.age-q.hit.time)
     const branch={...q,rate:q.rate*path.f,radius:q.radius*Math.sqrt(path.f),amount:q.amount*path.f,down:2}
     const parts=Math.ceil((hi-lo)*115)
     let a=path.at(lo)
     for(let j=1;j<=parts;j++){
      const t=lo+(hi-lo)*j/parts,b=path.at(t)
      segment(a,b,branch,lo+(hi-lo)*(j-1)/parts,t)
      a=b
     }
     if(lo>=limit){
      const p=path.at(limit);p.y=level
      land(branch,p);path.landed=true
      q.remaining=(q.remaining??q.amount)-branch.amount
     }else done=false
    }
    if(done)pending.splice(k,1)
   }else if(start>=stop){
    const point=at(stop)
    if(!q.inside)wet(point.x,point.z,q.i,q.amount)
    land(q,point);pending.splice(k,1)
   }
  }
  tube.setDrawRange(0,count*72)
  xyz.needsUpdate=normals.needsUpdate=rgb.needsUpdate=true
 }
 function clear(){
  pending.length=count=0;
tube.setDrawRange(0,0)
 }
 return {advance,emit,clear,pending,recolor(){colors.forEach((c,i)=>c.setHex(specs[i][3]))}}
}
