import {shelf} from './menu.js'
import {Color,DataTexture,LinearFilter,Vector3} from 'three'
// Keep individual contributions even when the active bottle changes.
export function batch(U,inputs,output){
 const bins=[new Map(),new Map(),new Map()]
 // Equal-volume layers, with one absorption/scattering pair for each class.
 const N=48,data=new Uint8Array(4*N*4),tex=new DataTexture(data,N,4)
 tex.minFilter=tex.magFilter=LinearFilter
 U.layers={value:tex}
 const profiles=[null,new Float32Array(N*6),new Float32Array(N*6)]
 function layer(i,item,ml,old,rate){
  const field=profiles[i],prev=field.slice(),values=[...item[4],...item[5]]
  const bottom=i===2&&item[0].includes('糖浆')
  const ratio=old/(old+ml),offset=bottom?1-ratio:0
  for(let j=0;j<N;j++){
   const lo=Math.max(j/N,offset),hi=Math.min((j+1)/N,offset+ratio)
   for(let k=0;k<6;k++){
    let v=values[k]*(1-Math.max(0,hi-lo)*N)
    if(hi>lo){
     const a=(lo-offset)*N/ratio,b=(hi-offset)*N/ratio
     for(let n=Math.max(0,Math.floor(a));n<Math.min(b,N);n++)
      v+=prev[n*6+k]*ratio*(Math.min(b,n+1)-Math.max(n,a))
    }
    field[j*6+k]=v
   }
  }
  diffuse(i,Math.min(.43,ml*.003*rate))
 }
 function diffuse(i,amount){
  const f=profiles[i]
  for(let j=0;j<f.length-6;j++){
   const d=(f[j+6]-f[j])*amount
   f[j]+=d;f[j+6]-=d
  }
 }
 function step(dt,speed){
  let changed=false
  for(let i=1;i<=2;i++){
   const key=i===1?'m':'s'
   U[key+'Layers'].value=bins[i].size>1?1:0
   if(bins[i].size<2)continue
   changed=true
   const field=profiles[i],mean=[...U[key+'Abs'].value.toArray(),...U[key+'Light'].value.toArray()]
   diffuse(i,Math.min(.41,dt*(.85+12*speed)))
   const blend=1-Math.exp(-dt*(.016+2.4*speed))
   for(let j=0;j<N;j++)for(let k=0;k<6;k++){
    const p=j*6+k
    field[p]+=(mean[k]-field[p])*blend
    const row=(i-1)*2+Math.floor(k/3)
    data[(N*row+j)*4+k%3]=Math.round(255*field[p]/(k<3?6:1.2))
   }
  }
  if(changed)tex.needsUpdate=true
 }
 U.mLayers={value:0};U.sLayers={value:0}
 let active=shelf.map(a=>a[0])
 function pour(i,id,ml,rate){
  const item=shelf[i][id],bin=bins[i]
  if(!bin.size&&+inputs[i].value)bin.set(item,+inputs[i].value)
  if(i)layer(i,item,ml,+inputs[i].value,rate)
  bin.set(item,(bin.get(item)||0)+ml)
 }
 function adjust(i,ml){
  const bin=bins[i],total=[...bin.values()].reduce((a,b)=>a+b,0)
  if(!ml)bin.clear()
  else if(total)for(const [item,v] of bin)bin.set(item,v*ml/total)
  else {bin.set(active[i],ml);if(i)layer(i,active[i],ml,0,0)}
 }
 function apply(){
  const names=[]
  bins.forEach((bin,i)=>{
   const total=[...bin.values()].reduce((a,b)=>a+b,0)
   for(const [item,v] of bin)names.push(item[0]+' '+(+v.toFixed(1))+' ml')
   if(!i)return
   const k=i===1?'m':'s'
   const tint=U[k+'Tint'].value.setScalar(0),abs=U[k+'Abs'].value.setScalar(0),light=U[k+'Light'].value.setScalar(0)
   if(i===1)U.sun.value=0
   for(const [row,v] of total?bin:[[active[i],1]]){
    const f=v/(total||1)
    if(row===shelf[1][0])U.sun.value=f
    tint.addScaledVector(new Vector3().fromArray(new Color(row[2]).toArray()),f)
    abs.x+=row[4][0]*f;abs.y+=row[4][1]*f;abs.z+=row[4][2]*f
    light.x+=row[5][0]*f;light.y+=row[5][1]*f;light.z+=row[5][2]*f
   }
  })
  output.textContent=names.join(' · ')
 }
 // A preview can set the sliders directly without generating pour events.
 function contents(){
  return bins.flatMap((bin,i)=>{
   const ml=+inputs[i].value
   if(!ml)return []
   if(!bin.size)return [[active[i][0],ml]]
   const sum=[...bin.values()].reduce((a,b)=>a+b,0)
   return [...bin].map(([item,v])=>[item[0],ml*v/sum])
  })
 }
 function restore(parts){
  bins.forEach(m=>m.clear())
  const sums=[0,0,0]
  for(const {i,id,ml} of parts){
   const item=shelf[i][id]
   if(i)layer(i,item,ml,sums[i],0)
   bins[i].set(item,ml);sums[i]+=ml
  }
 }
 return {step,pour,adjust,apply,contents,restore,select(rows){active=rows},clear(){bins.forEach(m=>m.clear());apply()}}
}
