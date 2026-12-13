// Preserve the desktop interaction path: distinguish use, carry and camera gestures
// before passing a single press to the existing scene pickers.
export function touchDesk(canvas){
 const body=document.body,stage=canvas.parentElement
 const touch=matchMedia('(any-pointer:coarse)')
 if(!touch.matches&&!navigator.maxTouchPoints)return
 body.classList.add('touchDesk')
 const $=id=>document.getElementById(id)
 // Keep the action row reachable without scrolling short landscape displays.
 const short=matchMedia('(orientation:landscape) and (max-height:600px)')
 function spread(){
  if(short.matches){
   $('flip').before($('menuRating'))
   $('flip').after($('cancelMenu'))
  }else{
   $('menuRows').after($('menuRating'))
   $('actions').after($('cancelMenu'))
  }
 }
 short.addEventListener('change',spread);spread()
 $('nameTitle').setAttribute('tabindex','-1')
 $('nameTitle').setAttribute('autofocus','')
 const fingers=new Map()
 let start,hold,timer,multi=false,pinch,scale=1,x=0,y=0
 const limit=(v,r)=>Math.max(-r,Math.min(r,v))
 function apply(){
  const r=(scale-1)/2
  x=limit(x,r*stage.clientWidth);y=limit(y,r*stage.clientHeight)
  canvas.style.transform=scale===1?'':'translate('+x+'px,'+y+'px) scale('+scale+')'
  $('fitScene').hidden=scale<=1.01
 }
 function fit(){x=y=0;scale=1;apply()}
 $('fitScene').onclick=fit
 $('view').addEventListener('click',fit)
 new ResizeObserver(fit).observe(stage)
 const state=()=>['atRack','film','review','working'].map(k=>body.classList.contains(k)).join()
 let prev=state()
 new MutationObserver(()=>{if(prev!==state()){prev=state();fit()}}).observe(body,{attributes:true,attributeFilter:['class']})
 async function fullscreen(){
  try{
   if(document.fullscreenElement){await document.exitFullscreen();return}
   await document.documentElement.requestFullscreen({navigationUI:'hide'})
   await screen.orientation?.lock?.('landscape')
  }catch{$('rotateNote').textContent='请关闭系统竖屏锁定，再将手机横过来。'}
 }
 $('enterWide').onclick=$('fullScreen').onclick=fullscreen
 if(!document.fullscreenEnabled){$('fullScreen').hidden=true;$('enterWide').hidden=true}
 document.addEventListener('fullscreenchange',()=>{$('fullScreen').textContent=document.fullscreenElement?'退出全屏':'全屏游玩'})
 function pair(){
  const [a,b]=fingers.values(),rect=stage.getBoundingClientRect()
  return {cx:(a.clientX+b.clientX-rect.width)/2-rect.left,cy:(a.clientY+b.clientY-rect.height)/2-rect.top,d:Math.max(10,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 function signal(type,right=false){
  const a=start
  canvas.dispatchEvent(new PointerEvent(type,{pointerId:a.pointerId,pointerType:'touch',clientX:a.clientX,clientY:a.clientY,
   button:right?2:0,buttons:right?2:1,bubbles:true,cancelable:true,isPrimary:true}))
 }
 function begin(right){
  clearTimeout(timer)
  if(!start||hold||multi)return
  hold=right?'carry':'use'
  signal('pointerdown',right)
  if(right){
   if(!body.classList.contains('atRack'))$('hint').textContent='拖动摆放 · 松手拿起可带走的物品'
   navigator.vibrate?.(12)
  }
 }
 function route(e){
  if(!e.isTrusted||e.pointerType!=='touch')return
  const id=e.pointerId
  if(e.type==='pointerdown'){
   if(e.target!==canvas||body.classList.contains('film'))return
   e.stopImmediatePropagation()
   canvas.setPointerCapture(id);fingers.set(id,e)
   if(fingers.size===1){
    start=e;hold=null
    if(body.classList.contains('working')&&!body.classList.contains('review'))timer=setTimeout(()=>begin(true),420)
   }else{
    clearTimeout(timer)
    if(hold)signal('pointercancel')
    hold=null;multi=true;pinch={...pair(),scale,x,y}
   }
   return
  }
  if(!fingers.has(id))return
  if(e.type==='pointermove'){
   fingers.set(id,e)
   if(multi){
    e.stopImmediatePropagation()
    if(fingers.size!==2)return
    const p=pair()
    scale=Math.min(2.6,Math.max(1,pinch.scale*p.d/pinch.d))
    x=p.cx-(pinch.cx-pinch.x)*scale/pinch.scale
    y=p.cy-(pinch.cy-pinch.y)*scale/pinch.scale
    apply();return
   }
   if(!hold&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<6){e.stopImmediatePropagation();return}
   begin(false)
   return
  }
  clearTimeout(timer)
  if(multi)e.stopImmediatePropagation()
  else if(e.type==='pointerup'&&!hold)begin(false)
  fingers.delete(id)
  if(!fingers.size){start=hold=pinch=null;multi=false}
 }
 for(const t of ['pointerdown','pointermove','pointerup','pointercancel'])window.addEventListener(t,route,true)
 window.addEventListener('blur',()=>{clearTimeout(timer);fingers.clear();start=hold=pinch=null;multi=false})
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
}
