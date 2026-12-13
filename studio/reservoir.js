import * as T from 'three'

// Inner wall in bottle coordinates. Integrate circular segments, not height
// percentages: a fixed amount occupies the same volume at any orientation.
const profile=[[.266,-2.235],[.303,-2.19],[.313,-2.12],[.313,-.92],[.284,-.803],[.12,-.63],[.092,-.54],[.082,-.27]]
function radius(y){
 if(y<profile[0][1])return 0
 for(let j=1;j<profile.length;j++){
  const [r,b]=profile[j],[s,a]=profile[j-1]
  if(y<=b)return s+(r-s)*(y-a)/(b-a)
 }
 return 0
}
const slices=Array.from({length:160},(_,k)=>{
 const y=-2.235+1.965*(k+.5)/160,r=radius(y)
 return {y,r,area:Math.PI*r*r}
})
const full=slices.reduce((s,p)=>s+p.area,0)
function volume(s,c,d){
 let sum=0
 for(const {y,r,area} of slices){
  const x=d-c*y
  if(x>=s*r)sum+=area
  else if(x> -s*r){
   const f=x/(s*r)
   sum+=r*r*(Math.acos(-f)+f*Math.sqrt(1-f*f))
  }
 }
 return sum/full
}
export function level(angle,fraction){
 const s=Math.abs(Math.sin(angle)),c=Math.cos(angle)
 let lo=-2.5,hi=2.5
 for(let j=0;j<21;j++){
  const d=(lo+hi)*.5
  if(volume(s,c,d)<fraction)lo=d
  else hi=d
 }
 return (lo+hi)*.5
}

export function reservoir(root,i,color){
 const initial=[420,320,230][i],capacity=initial/.86
 const plane=new T.Vector3()
 const paint=new T.MeshPhysicalMaterial({color,roughness:.13,clearcoat:1,transparent:true,opacity:[.59,.92,.89][i],depthWrite:false})
 paint.onBeforeCompile=shader=>{
  shader.uniforms.fillPlane={value:plane}
  shader.vertexShader='varying vec2 bottleXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bottleXY=position.xy;')
  shader.fragmentShader='uniform vec3 fillPlane; varying vec2 bottleXY;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(dot(bottleXY,fillPlane.xy)>fillPlane.z)discard;')
 }
 const shape=[[0,-2.235],...profile,[0,-.27]].map(p=>new T.Vector2(...p))
 const liquid=new T.Mesh(new T.LatheGeometry(shape,72),paint)
 liquid.renderOrder=3
 const geo=new T.BufferGeometry(),n=180,points=new T.BufferAttribute(new Float32Array((n+1)*6),3),idx=[]
 for(let k=0;k<n*2;k+=2)idx.push(k,k+1,k+2,k+1,k+3,k+2)
 geo.setAttribute('position',points);geo.setIndex(idx)
 const surface=new T.Mesh(geo,new T.MeshPhysicalMaterial({color:new T.Color(color).lerp(new T.Color(0xffefbe),.21),roughness:.07,clearcoat:1,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false}))
 surface.renderOrder=4;surface.frustumCulled=false
 root.add(liquid,surface)
 let ml=initial,lean=0,speed=0,lastX=root.position.x,lastRot=0,previous=NaN,stock=-1
 function step(dt){
  const rot=root.rotation.z
  const impulse=(root.position.x-lastX)*.65+(rot-lastRot)*1.3
  lastX=root.position.x;lastRot=rot
  speed+=T.MathUtils.clamp(impulse,-1.8,1.8)
  for(let t=dt;t>0;t-=.008){
   const delta=Math.min(t,.008)
   speed-=(105*lean+(i===2?10:5.8)*speed)*delta
   lean=T.MathUtils.clamp(lean+delta*speed,-.21,.21)
  }
  const angle=rot+lean
  if(stock===ml&&Math.abs(angle-previous)<.00015)return
  stock=ml;previous=angle
  liquid.visible=surface.visible=ml>0
  if(!ml)return
  const s=Math.sin(angle),c=Math.cos(angle),d=level(angle,ml/capacity)
  plane.set(s,c,d)
  // Slice the plane along its tangent to form the open liquid surface.
  for(let k=0;k<=n;k++){
   const u=1.25*s+(k/n-.5)*2.18
   const x=d*s+u*c,y=d*c-u*s,r=radius(y)
   const z=Math.sqrt(Math.max(0,r*r-x*x))
   points.setXYZ(2*k,x,y,z);points.setXYZ(2*k+1,x,y,-z)
  }
  points.needsUpdate=true;geo.computeVertexNormals()
 }
 step(0)
 return {
  tint(hex){paint.color.setHex(hex);surface.material.color.setHex(hex).lerp(new T.Color(0xffefbe),.21)},
  step,get ml(){return ml},
  supply(){
   // A shallow tilt cannot feed the spout once the neck runs dry.
   return ml?T.MathUtils.smoothstep(plane.z+.27*plane.y+.082*Math.abs(plane.x),0,.084):0
  },
  draw(amount){const taken=Math.min(ml,amount);ml-=taken;return taken},
  refill(value=initial){ml=value;lean=speed=0;lastRot=root.rotation.z;lastX=root.position.x;step(0)}
 }
}
