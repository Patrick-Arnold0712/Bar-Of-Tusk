import {cup} from './vessels.js'
import ice0 from './assets/audio/ice0.ogg'
import ice1 from './assets/audio/ice1.ogg'
import ice2 from './assets/audio/ice2.ogg'
import bell from './assets/audio/bell.ogg'
import water from './assets/audio/pour.ogg'
import spoon from './assets/audio/stir.ogg'
import a from './assets/audio/impact_glass_light_000.ogg'
import b from './assets/audio/impact_glass_light_001.ogg'
import c from './assets/audio/impact_glass_light_002.ogg'
import bottle from './assets/audio/impact_glass_medium_001.ogg'
import steel from './assets/audio/impact_metal_light_000.ogg'
import wood from './assets/audio/impact_wood_medium_000.ogg'
import leaves from './assets/audio/cloth_2.ogg'

let ctx,out,noise,muted=false,last=-1,pour=null,stir=null
const samples=[]
let music,room,player,duckUntil=0
export function musicBus(el){
 start()
 if(!player){
  player=ctx.createMediaElementSource(el)
  music=ctx.createGain();player.connect(music).connect(out)
 }
}
function duck(){
 const now=ctx.currentTime
 if(!music||now<duckUntil)return
 duckUntil=now+.16
 music.gain.cancelScheduledValues(now)
 music.gain.setTargetAtTime(.48,now,.035)
 music.gain.setTargetAtTime(1,now+.42,.32)
}
function reflections(){
 const send=ctx.createBiquadFilter();send.type="lowpass";send.frequency.value=5400;send.Q.value=.4
 for(const [time,x,v] of [[.013,-.63,.087],[.021,.66,.074],[.043,-.34,.038],[.058,.48,.032]]){
  const delay=ctx.createDelay(),pan=ctx.createStereoPanner(),gain=ctx.createGain()
  delay.delayTime.value=time;pan.pan.value=x;gain.gain.value=v
  send.connect(delay).connect(gain).connect(pan).connect(out)
 }
 return send
}
const rnd=Math.random
function connect(src,volume,x){
 const g=ctx.createGain(),pan=ctx.createStereoPanner()
 g.gain.value=volume;pan.pan.value=Math.max(-1,Math.min(.86,Math.tanh(x*.32)))
 src.connect(g).connect(pan).connect(out)
 if(room)pan.connect(room)
 return g.gain
}
function stream(){
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 src.buffer=noise;src.loop=true;filter.type='bandpass';filter.Q.value=.75
 src.connect(filter);const gain=connect(filter,0,0);src.start()
 return {gain,hz:filter.frequency}
}
function start(){
 if(!ctx){
  ctx=new AudioContext()
  out=ctx.createGain();out.gain.value=.6
  const comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-14;comp.knee.value=12;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.18
  out.connect(comp).connect(ctx.destination);room=reflections()
  noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=rnd()*2-1
  pour=stream();stir=stream()
  ;[a,b,c,bottle,steel,wood,leaves,bell,water,spoon,ice0,ice1,ice2].forEach(async(bytes,i)=>{
   try{samples[i]=await ctx.decodeAudioData(bytes.slice().buffer)
    document.querySelector('#audio').dataset.loaded=samples.filter(Boolean).length
   }catch(e){console.warn(e)}
  })
 }
 if(ctx.state==='suspended')ctx.resume()
}
function tone(f,v,d,x,rise=1,delay=0){
 if(!ctx||muted)return
 const t=ctx.currentTime+delay,src=ctx.createOscillator()
 src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(f*rise,t+d)
 const env=connect(src,0,x)
 env.setValueAtTime(0,t);env.linearRampToValueAtTime(v,t+.004);env.exponentialRampToValueAtTime(.00001,t+d)
 src.start(t);src.stop(t+d+.01)
}
export function sound(id,v=.25,x=0,rate=1,delay=0,cutoff=0){
 if(!ctx||muted)return
 const buf=samples[id]
 if(!buf){tone(id===5?134:1250,v*.21,.13,x);return}
 const src=ctx.createBufferSource();src.buffer=buf
 src.playbackRate.value=rate*(id===7?1:.94+.12*rnd());let signal=src
 if(cutoff){
  const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=cutoff;low.Q.value=.43
  src.connect(low);signal=low
 }
 connect(signal,v,x);src.start(ctx.currentTime+delay)
}
let lastIce=-1,tip=-1,cupX=0,sliding
// Contact noise follows the actual displacement, not the pointer speed at a barrier.
export function glide(name,x,speed,release=false){
 if(!ctx||muted)return
 const now=ctx.currentTime,glass=name==='glass'||/^[012]-/.test(name)
 const metal=name==='bell'||/^[34]-/.test(name),soft=name==='book'||/^[567]-/.test(name)
 const power=Math.min(1,Math.sqrt(speed*.17))
 if(!release){
  if(!sliding){
   const src=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),pan=ctx.createStereoPanner()
   src.buffer=noise;src.loop=true;eq.type='bandpass';eq.Q.value=glass?1.3:.65
   src.connect(eq).connect(pan);sliding={eq,pan,gain:connect(pan,0,0),src}
   src.start(now,rnd())
  }
  const {gain,eq,pan}=sliding
  pan.pan.setTargetAtTime(Math.tanh(x*.32),now,.025)
  eq.frequency.setTargetAtTime((glass?670:metal?940:soft?1450:280)*(.65+power),now,.03)
  gain.cancelScheduledValues(now);gain.setTargetAtTime(power*(soft?.029:.049),now,.014)
  gain.setTargetAtTime(0,now+.05,.038)
  return
 }
 if(!sliding)return
 sliding.gain.cancelScheduledValues(now);sliding.gain.setTargetAtTime(0,now,.018)
 sliding.src.stop(now+.14);sliding=null
 sound(soft?6:5,.062+.082*power,x,soft?.97:.83,0,3100)
 if(glass||metal)sound(glass?Math.floor(rnd()*3):4,.048+.059*power,x,name==='glass'?cup.pitch:.87,.009,6800)
}
// Close, dry transient first; shorter and darker resonance below the surface.
export function impact(speed,x,wet,fill=0,kind=0){
 if(!ctx||muted||speed<.49||ctx.currentTime-last<.083)return
 last=ctx.currentTime
 const power=Math.min(.66,.11+Math.sqrt(speed)*.177),pos=cupX+x*1.62
 const id=(lastIce+1+Math.floor(rnd()*2))%3
 lastIce=id
 const rate=(kind===1?.86:kind===2?1.09:1)*(wet?.9:1)
 sound(10+id,power*(wet?.62:.89),pos,rate,0,wet?4200:14500)
 sound(Math.floor(rnd()*3),power*(wet?.135:.24),pos,cup.pitch*(1.02-.18*fill),.005,wet?3800:12500)
 if(speed>2.4)sound(10+(id+1)%3,power*(wet?.073:.14),pos+.15,rate*.82,.032+rnd()*.031,5400)
 const f=cup.pitch*(1890-390*fill)*(1+rnd()*.028)
 tone(f,power*.043,cup.decay*(wet?.42:1),pos);tone(f*1.51,power*.015,cup.decay*.58,pos,1,.009)
 duck()
}
export function scrape(theta,step,fill){
 if(!ctx||muted||Math.abs(step)<.035||ctx.currentTime-tip<.16)return
 tip=ctx.currentTime
 const x=cupX+.94*Math.cos(theta)
 const power=Math.min(.32,.082+Math.abs(step)*.24)
 sound(4,power*.51,x,1.2);sound(1,power*.46,x,cup.pitch*(1.08-.12*fill))
 tone(cup.pitch*(2450-400*fill),power*.054,cup.decay*.69,x)
 duck()
}
const loops=new Map()
function foley(i,level,rate,x=0){
 const now=ctx.currentTime
 let track=loops.get(i)
 if(!track&&level>0&&samples[i]){
  const src=ctx.createBufferSource()
  src.buffer=samples[i];src.loop=true
  const pan=ctx.createStereoPanner()
  src.connect(pan);track={src,gain:connect(pan,0,0),pan}
  src.start(now,i===8?rnd()*.42:0)
  loops.set(i,track)
 }
 if(!track)return
 track.pan.pan.setTargetAtTime(x,now,.055)
 track.gain.setTargetAtTime(level,now,level?.029:.055)
 track.src.playbackRate.setTargetAtTime(rate,now,.095)
 if(!level){track.src.stop(now+.29);loops.delete(i)}
}
export function chime(){
 if(!ctx||muted)return
 duck()
 if(samples[7])sound(7,.82,1.15)
 else{tone(1545,.19,1.5,1);tone(3120,.08,.76,1)}
}
let next=0,nextTap=0
export function movement(flow,i,fill,spin,x=0,center=0){
 cupX=center
 if(!ctx)return
 const now=ctx.currentTime,q=Math.min(1,flow/45)
 if(flow||spin>.065)duck()
 foley(8,flow?.19+.48*q:0,.82+.23*q+fill*.044-(i===2?.1:0),Math.tanh((center+x)*.32))
 foley(9,spin>.055?.36*spin:0,.74+.49*spin,Math.tanh((center+x)*.32))
 pour.gain.setTargetAtTime(flow&&!samples[8]?.042+q*.088:0,now,.042)
 pour.hz.setTargetAtTime(cup.pitch*((i===2?670:1140)+fill*3.14/cup.depth*241+q*620),now,.09)
 stir.gain.setTargetAtTime(spin*(samples[9]?.018:.12),now,.06);stir.hz.setTargetAtTime(560+380*spin,now,.09)
 if(flow&&samples[8]&&now>=next){
  next=now+.065+.115*rnd()
  const f=(i===2?315:470)*(1+.32*rnd())*(1+.36*fill/cup.depth)
  tone(f,.004+.012*q,.042+rnd()*.038,center+x,1.48)
  if(q>.6&&rnd()<.29)tone(115+rnd()*48,.023,.096,center+x,1.35,.011)
 }
 if(flow&&!samples[8]&&now>=next){
  next=now+.04+rnd()*.085
  for(let k=0;k<4;k++)tone((170*cup.pitch+fill*68+rnd()*480)*(i===2?.66:1),.015+q*.018,.038+rnd()*.064,0,1.28+rnd()*.56,k*.023)
  if(rnd()<.25)tone(95+rnd()*50,.06,.13,i===2?1:-1,1.55)
 }
 if(!samples[9]&&spin>.17&&now>nextTap){
  nextTap=now+.14+rnd()*.21
  sound(rnd()<.4?4:1,.17*spin,0,1.18)
 }
}
export function enableAudio(){
 const button=document.querySelector('#audio')
 for(const event of ['pointerdown','keydown'])window.addEventListener(event,start,{capture:true})
 button.onclick=()=>{start();muted=!muted;button.textContent=muted?'静音':'声音 · 开';button.setAttribute('aria-pressed',!muted);out.gain.setTargetAtTime(muted?0:.6,ctx.currentTime,.015);if(!muted)sound(1,.14)}
 window.addEventListener('blur',()=>movement(0,0,0,0))
}
