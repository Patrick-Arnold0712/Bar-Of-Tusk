import {water,physics} from './simulation.js'
import {cup,forms,selectForm} from './vessels.js'
import * as T from 'three'
import assert from 'node:assert/strict'
const cubes=Array.from({length:6},()=>new T.Object3D)
let hits=0
const sim=await physics(cubes,water(),()=>hits++)
const points=Float32Array.from(new T.DodecahedronGeometry(.341).attributes.position.array)
for(let i=0;i<3;i++){
 selectForm(i)
 for(let ml=1;ml<=cup.capacity;ml++)assert(Math.abs(cup.volume(cup.level(ml))-ml)<.01)
 for(let k=0;k<3;k++){
  sim.shape(k,points)
  hits=0
  for(let n=1;n<=4;n++){
   sim.drop(n%2?.16:-.15,n*1.5)
   for(let j=0;j<110;j++)sim.advance(1/90,n,cup.level(100+17*n),0)
  }
  for(let j=0;j<250;j++)sim.advance(1/90,4,cup.level(248),.18)
  const pts=cubes.slice(0,4).map(o=>o.position)
  console.log(cup.name,cup.capacity,k,hits,pts.map(p=>p.y.toFixed(2)))
  assert(hits>0)
  for(const p of pts)assert(p.y>cup.base&&p.y<cup.lip+.38&&Math.hypot(p.x,p.z)<cup.radius(p.y))
 }
}
console.log('PASS')
