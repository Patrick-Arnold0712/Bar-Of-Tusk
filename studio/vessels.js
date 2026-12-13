import * as T from 'three'
// Local vessel coordinates. One continuous inside profile drives all consumers.
export const forms=[
 ['高球杯',.205,3.465,.652,.713,.029,1,.43],
 ['水晶古典杯',.37,2.275,.862,.946,.064,.78,.23],
 ['马天尼杯',1.72,3.61,.128,1.49,.021,1.33,.72]
].map(([name,base,lip,r0,r1,wall,pitch,decay],id)=>{
 const depth=lip-base, slope=(r1-r0)/depth
 const radius=y=>r0+slope*T.MathUtils.clamp(y-base,0,depth)
 const volume=h=>56.82*Math.PI*h*(r0*r0+r0*slope*h+slope*slope*h*h/3)
 const capacity=Math.floor(volume(depth-.055))
 function level(ml){
  let lo=0,hi=depth-.055
  for(let i=0;i<19;i++){
   const h=(lo+hi)/2
   if(volume(h)<ml)lo=h;else hi=h
  }
  return ml>0?(lo+hi)*.5:0
 }
 return {id,name,base,lip,r0,r1,wall,pitch,decay,depth,slope,radius,capacity,level,volume}
})
export let cup=forms[0]
export function selectForm(i){cup=forms[i]}
export function lathe(points,n=192){return new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)}
// Kenney Glass Wine CC0: measured foot / stem radii 0.0907 / 0.0117.
// Re-turn with a narrow stem, rolled foot and a tangent transition into the V bowl.
export function stem(){
 const foot=.774,shaft=foot*.0117/.0907*.55
 return lathe([[0,-.062],[.64,-.062],[.72,-.069],[.76,-.062],[foot,-.045],[foot,-.03],[.762,-.012],[.68,.006],[.31,.038],[.18,.064],[.105,.102],[.071,.17],[shaft,.31],[shaft*.92,1.4],[.064,1.53],[.09,1.596],[.155,1.67],[.135,1.725],[0,1.725]])
}
export function bowl(c){
 const {r0,r1,base,lip,wall,id}=c
 const a=r0+wall,b=r1+wall
 const points=id===1?[[.82,-.066],[.873,-.061],[.897,-.043],[.914,-.008],[a,.082],[a,base]]:id===2?[[.097,1.625],[a,1.666],[a+.04,base]]:[[a-.068,-.066],[a-.042,-.061],[a-.018,-.043],[a-.005,-.012],[a,.03],[a,base]]
 const firstCut=points.length
 if(id===1)for(let j=1;j<13;j++)points.push([a+(b-a)*j/13,base+(lip-base)*j/13])
 // Rolled fire-polished lip, using the actual wall thickness.
 for(let j=0;j<=8;j++){
  const theta=j*Math.PI/8
  points.push([r1+wall*.5*(1+Math.cos(theta)),lip-wall*.5*(1-Math.sin(theta))])
 }
 points.push([r0,base],[0,base])
 const g=lathe(points,id===1?96:192)
 if(id!==1)return g
 // Cut diamonds into the exterior only; never perturb the inner liquid boundary.
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const j=i%points.length,k=Math.floor(i/points.length)
  if(j<firstCut||j>=firstCut+12)continue
  const d=(j%2===0&&k%4===0||j%2===1&&k%4===2)?.034*Math.min(1,(firstCut+12-j)/4):0
  const scale=1-d/points[j][0]
  p.setXYZ(i,p.getX(i)*scale,p.getY(i),p.getZ(i)*scale)
 }
 const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();return flat
}
