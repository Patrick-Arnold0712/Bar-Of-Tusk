import {prep} from '../cellar.js'
import {sound} from '../sound.js'

// The ticket observes the same objects as the cabinet; it owns no inventory.
export function orderSlip(entries,stage){
 const slip=document.querySelector('#slip'),head=slip.querySelector('button')
 const lines=slip.querySelector('ul'),status=slip.querySelector('output')
 let items=[],drag,custom=false
 function update(){
  if(!items.length)return
  let count=0
  for(const {row,e,need,match} of items){
   const got=match()&&e.where!=='rack'&&(!need||prep.stock+Number(document.querySelector('#extras input').value)>=need)
   count+=Number(got);row.classList.toggle('got',got)
   row.title=got?(e.where==='table'?'已放在吧台':'在手中'):'未取'
  }
  status.textContent=count+' / '+items.length
  slip.querySelector('small').textContent=count===items.length?'已备齐 · 转回吧台调制':'对照酒单取物 · 轻点折起'
 }
 function order(title,parts,ice,trim,stir,record){
  const wanted=parts.map(p=>[p.i,p.id,(+p.ml.toFixed(1))+' ml'])
  wanted.unshift([8,0,"必取"])
  if(ice)wanted.push([3,0,ice+' 块'])
  if(stir)wanted.push([4,0,'搅拌'])
  trim.forEach((id,i)=>{if(id!=null)wanted.push([5+i,id,'装饰'])})
  head.querySelector('b').textContent=title
  items=wanted.map(([slot,id,qty])=>{
   const e=slot===8?{name:record?['高球杯','水晶古典杯','马天尼杯'][record.cup||0]:'酒杯',get where(){return prep.cup<0?'rack':'hand'}}:entries.find(a=>a.slot===slot&&a.id===id)
   const row=document.createElement('li'),amount=document.createElement('em')
   amount.textContent=qty;row.append(slot===3&&record?['方冰','球冰','钻石冰'][record.iceStyle||0]+'桶':e.name,amount)
   return {e,row,match:()=>!record||(slot===8?prep.cup===(record.cup||0):slot!==3||prep.kind===(record.iceStyle||0)),need:slot===3?ice:0}
  })
  lines.replaceChildren(...items.map(o=>o.row))
  slip.hidden=false;fold(false);update()
 }
 function fold(v){
  custom=false;slip.style.left=slip.style.top=''
  slip.classList.toggle('tucked',v)
  head.setAttribute('aria-expanded',String(!v))
 }
 head.onclick=e=>{if(drag?.moved&&e.detail){drag=null;return}fold(!slip.classList.contains('tucked'));sound(6,.24)}
 head.onpointerdown=e=>{
  if(e.button!==0)return
  const r=slip.getBoundingClientRect()
  drag={x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top}
  head.setPointerCapture(e.pointerId)
 }
 head.onpointermove=e=>{
  if(!drag||!head.hasPointerCapture(e.pointerId))return
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
  drag.moved=custom=true
  const r=stage.getBoundingClientRect()
  slip.style.left=Math.max(6,Math.min(r.width-slip.offsetWidth-6,e.clientX-r.left-drag.dx))+'px'
  slip.style.top=Math.max(14,Math.min(r.height-slip.offsetHeight-8,e.clientY-r.top-drag.dy))+'px'
 }
 new ResizeObserver(()=>{if(custom)fold(slip.classList.contains('tucked'))}).observe(stage)
 return {order,update,face(back){
  document.body.classList.toggle('atRack',back)
  if(items.length)fold(!back||navigator.maxTouchPoints>0&&stage.clientHeight<540)
 },clear(){items=[];slip.hidden=true;lines.replaceChildren()},
 get space(){return slip.hidden||slip.classList.contains('tucked')||stage.clientWidth<690?0:Math.min(.35,(slip.offsetWidth+30)/stage.clientWidth)}}
}
