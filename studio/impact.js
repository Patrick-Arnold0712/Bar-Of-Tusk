import {cup} from './vessels.js'
import * as T from 'three'
const {clamp}=T.MathUtils
const ray=new T.Raycaster()
const normalMatrix=new T.Matrix3()
// Sweep the part of the stream travelled this frame, in world space. Use
// the rendered rounded, irregular facets rather than a sphere at the ice center.
export function strike(cubes,at,from,to){
 if(to<=from||!cubes.length)return null
 const n=Math.ceil((to-from)*75)
 let a=at(from)
 for(let j=1;j<=n;j++){
  const t=from+(to-from)*j/n,b=at(t)
  ray.ray.origin.copy(a);ray.ray.direction.subVectors(b,a)
  ray.far=ray.ray.direction.length();ray.ray.direction.normalize()
  const hit=ray.intersectObjects(cubes,false)[0]
  if(hit){
   const normal=(hit.normal||hit.face.normal).clone().applyNormalMatrix(normalMatrix.getNormalMatrix(hit.object.matrixWorld))
   const time=from+(to-from)*(j-1+hit.distance/ray.far)/n
   return {time,point:hit.point,normal,object:hit.object}
  }
  a=b
 }
 return null
}

// Surface runoff: the downslope and off-centre impact bias the two lobes.
// The shorter path to a free edge carries more of the incident volume.
export function runoff(hit,q){
 const {normal,point,object}=hit
 const offset=point.clone().sub(object.getWorldPosition(new T.Vector3()))
 const downhill=new T.Vector3(normal.x,0,normal.z)
 const axis=new T.Vector3(.85,0,.53).applyQuaternion(object.getWorldQuaternion(new T.Quaternion()))
 axis.y=0
 if(axis.lengthSq()<.06)axis.set(1,0,.4)
 axis.normalize()
 const bias=clamp(.51*downhill.dot(axis)+.92*offset.dot(axis)+.035*q.vx*axis.x,-.34,.34)
 const fraction=.5+bias
 return [1,-1].map(sign=>{
  const f=sign>0?fraction:1-fraction
  const dir=axis.clone().multiplyScalar(sign).addScaledVector(downhill,1.65)
  dir.x+=q.vx*.083
  dir.normalize()
  const reach=clamp(.355-offset.dot(dir),.11,.61)
  const slide=reach/(3.5+.045*q.rate)
  const target=point.clone().addScaledVector(dir,reach)
  const tangent=-(normal.x*dir.x+normal.z*dir.z)/Math.max(.15,normal.y)
  const fall=clamp(-tangent*reach,.018,.24)
  const velocity=.9+.025*q.rate
  return {f,dir,at(t){
   const dt=Math.max(0,t-slide),u=Math.min(t/slide,1)
   const p=point.clone().lerp(target,u)
   p.y-=fall*u+.034*u*u*u+dt*(1.3+fall/slide*.3)+38*dt*dt
   p.addScaledVector(dir,velocity*dt)
   p.sub(q.origin)
   const r=Math.hypot(p.x,p.z)
   const limit=cup.radius(p.y)-.018;if(r>limit){p.x*=limit/r;p.z*=limit/r}
   p.add(q.origin)
   return p
  },stop(level){
   let lo=0,hi=.55
   for(let j=0;j<13;j++){
    const mid=(lo+hi)*.5
    if(this.at(mid).y>level)lo=mid
    else hi=mid
   }
   return hi
  }}
 })
}

// Local disturbances on the same periodic cylinder used by the optical shader.
// Each channel is a transient excess over the bulk recipe, not extra volume.
export function plumes(){
 const W=96,H=72,N=W*H*4
 let field=new Float32Array(N),next=new Float32Array(N),ttl=0,time=0
 const bytes=new Uint8Array(N),tex=new T.DataTexture(bytes,W,H)
 tex.wrapS=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter
 function clear(){ttl=0;time=0;bytes.fill(0);field.fill(0);tex.needsUpdate=true}
 function inject(p,i,ml){
  ttl=5
  const cx=W*(.5+Math.atan2(p.z,p.x)/(Math.PI*2))
  const width=4+4*(1-Math.min(1,Math.hypot(p.x,p.z)/.65))
  for(let j=0;j<14;j++)for(let dx=-22;dx<=22;dx++){
   const k=((H-1-j)*W+(Math.round(cx)+dx+W)%W)*4+i
   const v=ml*(i===2?.92:.38)*Math.exp(-.5*((dx/width)**2+(j/5)**2))
   field[k]=1-(1-field[k])*Math.exp(-v)
  }
 }
 function advance(dt,spin,height){
  if(!ttl)return
  ttl-=dt
  if(ttl<=0||!height){clear();return}
  time+=dt
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const z=y/H,a=x*Math.PI*2/W
   const swirl=Math.sin(a*3+time*3+z*7)
   const sx=x-dt*(swirl*8+spin*(48+22*z)+4*Math.cos(z*10-time))
   const ix=Math.floor(sx),fx=sx-ix
   for(let i=0;i<3;i++){
    const fall=[.55,.84,1.5][i]/Math.max(.55,height)
    const sy=y+dt*H*(fall*(1+.32*swirl)+spin*.31*Math.sin(2*a))*Math.min(1,.12+z*7)
    const iy=Math.floor(sy),fy=sy-iy
    const sample=(u,v)=>v>=H?0:field[4*((u+W)%W+Math.max(0,v)*W)+i]
    const v=(1-fy)*((1-fx)*sample(ix,iy)+fx*sample(ix+1,iy))+fy*((1-fx)*sample(ix,iy+1)+fx*sample(ix+1,iy+1))
    const k=4*(y*W+x)+i
    next[k]=v*Math.exp(-dt*(.93+spin*2.6))
    bytes[k]=Math.round(255*next[k])
   }
  }
  ;[field,next]=[next,field];tex.needsUpdate=true
 }
 return {tex,advance,inject,clear}
}
