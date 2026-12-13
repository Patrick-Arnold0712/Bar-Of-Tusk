import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Linear data textures, generated once and shared by all copies in the cellar.
const maps=new Map()
export function finish(material,kind='turned',relief=.001){
 if(!maps.has(kind)){
  const n=256,bytes=new Uint8Array(n*n*4)
  let seed=413
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)-.5
  for(let y=0;y<n;y++){
   const streak=rand()
   for(let x=0;x<n;x++){
    const i=4*(y*n+x),u=x*Math.PI/128,v=y*Math.PI/128
    const pebble=Math.sin(39*u+2*Math.sin(19*v))*Math.cos(34*v+2*Math.cos(22*u))
    const h=kind==='hide'?pebble*.28+rand()*.49:streak*.48+rand()*.14+.08*Math.sin(74*v+Math.sin(u))
    bytes[i]=128+190*h;bytes[i+1]=205+94*h;bytes[i+2]=bytes[i];bytes[i+3]=255
   }
  }
  const map=new T.DataTexture(bytes,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
  maps.set(kind,map)
 }
 material.bumpMap=material.roughnessMap=maps.get(kind)
 material.bumpScale=relief
 return material
}
export function turned(profile,segments=64){
 return new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),segments)
}
// One draw per metal finish; decorative parts travel with their movable parent.
export function detail(parent,material,parts){
 const geometry=mergeGeometries(parts)
 for(const part of parts)part.dispose()
 const mesh=new T.Mesh(geometry,material)
 parent.add(mesh)
 return mesh
}
export function bead(r,y,t=.006){
 return new T.TorusGeometry(r,t,8,64).rotateX(Math.PI/2).translate(0,y,0)
}
