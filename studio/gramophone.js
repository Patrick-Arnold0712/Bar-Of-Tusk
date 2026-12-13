import collection from './assets/records/catalog.json'
import {musicBus,sound} from './sound.js'

export function gramophone(){
 const $=s=>document.querySelector(s),dialog=$('#jukebox'),audio=new Audio()
 const records=[],sleeves=$('#sleeves'),message=$('#musicInfo')
 let current=-1,url='',db,version=0
 audio.volume=.32
 function draw(){
  const playing=!audio.paused
  dialog.classList.toggle('playing',playing)
  $('#musicKey').classList.toggle('playing',playing)
  $('#playDisc').textContent=playing?'暂停':'播放'
  $('#trackName').textContent=records[current]?.name||'等待放入唱片'
  $('#disc').style.setProperty('--label',['#923728','#205c55','#414478','#883e5a','#987533','#34434e','#a55629','#654161'][Math.max(0,current)%8])
  for(const [i,b] of [...sleeves.children].entries())b.setAttribute('aria-pressed',i===current)
  for(const id of ['#prevDisc','#nextDisc','#playDisc'])$(id).disabled=!records.length
 }
 // Load one local record at a time. Blob URLs keep Web Audio usable under file://.
 function source(record){
  if(record.file)return Promise.resolve(record.file)
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=record.src
   script.onerror=()=>{script.remove();reject(Error(record.name))}
   script.onload=()=>{
    try{
     const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(script.track):Uint8Array.from(atob(script.track),c=>c.charCodeAt(0))
     resolve(new Blob([bytes],{type:'audio/mpeg'}))
    }catch(e){reject(e)}finally{script.track=null;script.remove()}
   }
   document.head.append(script)
  })
 }
 function select(i){
  version++
  current=(i+records.length)%records.length
  audio.pause()
  if(url){audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);url=''}
  draw()
  const item=sleeves.children[current]
  if(dialog.open)item.scrollIntoView({block:'nearest'})
 }
 async function play(){
  if(current<0)return
  const token=++version
  musicBus(audio)
  try{
   if(!url){
    const file=await source(records[current])
    if(token!==version)return
    url=URL.createObjectURL(file)
    audio.src=url
   }
   await audio.play()
   if(token===version)draw()
  }catch(e){if(token===version&&e.name!=='AbortError')message.textContent='这张唱片无法播放，请检查音频文件'}
 }
 function change(i){
  sound(6,.16,-1.1);select(i);play()
 }
 function add(record){
  const i=records.length,b=document.createElement('button')
  records.push(record)
  b.textContent=String(i+1).padStart(2,'0')+'　'+record.name
  b.onclick=()=>change(i);sleeves.append(b)
 }
 collection.forEach(add)
 select(0)
 const fallback=()=>{message.textContent='无法写入本地唱片库，本次仍可播放'}
 try{
  const request=indexedDB.open('VesperVinyl',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('records',{keyPath:'id'})
  request.onerror=fallback
  request.onsuccess=()=>{
   db=request.result
   const all=db.transaction('records').objectStore('records').getAll()
   all.onsuccess=()=>{
    for(const r of all.result)if(!records.some(v=>v.id===r.id))add(r)
    if(current<0&&records.length)select(0)
    draw()
   }
   all.onerror=fallback
  }
 }catch{fallback()}
 $('#vinylFiles').onchange=e=>{
  let first=-1
  for(const file of e.target.files){
   if(!audio.canPlayType(file.type)&&!/[.](mp3|ogg|m4a|wav|flac)$/i.test(file.name)){message.textContent='请选择音频文件';continue}
   const id=file.name+':'+file.size+':'+file.lastModified
   const known=records.findIndex(r=>r.id===id)
   if(first<0)first=known>=0?known:records.length
   if(known>=0)continue
   const record={id,name:file.name.replace(/[.][^.]*$/,''),file}
   add(record)
   try{
    const tx=db.transaction('records','readwrite')
    tx.onabort=fallback;tx.objectStore('records').put(record)
   }catch{fallback()}
  }
  e.target.value=''
  if(first>=0)change(first)
 }
 $('#musicKey').onclick=()=>{dialog.showModal();draw()}
 $('#musicClose').onclick=()=>dialog.close()
 $('#importDisc').onclick=()=>$('#vinylFiles').click()
 $('#playDisc').onclick=()=>audio.paused?play():audio.pause()
 $('#disc').onclick=()=>records.length?$('#playDisc').click():$('#importDisc').click()
 $('#prevDisc').onclick=()=>change(current-1)
 $('#nextDisc').onclick=audio.onended=()=>change(current+1)
 audio.onpause=()=>{message.textContent='顺序循环 · 点击唱片切换';draw()}
 audio.onplaying=()=>{message.textContent='正在播放 · '+records[current].name;draw()}
 $('#musicLevel').oninput=e=>{audio.volume=+e.target.value/100}
 draw()
 return {
  get name(){return records[current]?.name||''},get index(){return current},
  get color(){return $('#disc').style.getPropertyValue('--label')},
  get playing(){return !audio.paused},get volume(){return audio.volume},
  get progress(){return audio.duration?audio.currentTime/audio.duration:0}
 }
}
