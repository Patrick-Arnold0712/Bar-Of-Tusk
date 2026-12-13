import * as T from 'three'
const X=48,Y=36,N=X*Y,W=X*12,H=Y*12,L=2*Math.PI*.72,B=3.48
const {clamp}=T.MathUtils
// The drink uses 84 ml per unit of height at inner radius .686.
// A flattened spherical cap with height .20r has volume pi*h*(3r²+h²)/6.
const capMl=84/(Math.PI*.686**2)*Math.PI*.20*(3+.20**2)/6
const wrap=x=>(x+L)%L
const cell=(x,y)=>Math.floor(x*X/L)%X+X*clamp(Math.floor(y*Y/B),0,Y-1)
export function dewPoint(temp,rh){
 const a=Math.log(rh/100)+17.62*temp/(243.12+temp)
 return 243.12*a/(17.62-a)
}

// Periodic cylinder, local coordinates. Accelerated lumped heat transfer
// with a 0 C ice reservoir and wall conduction; no ice mass loss model.
export function condensation(){
 const heat=new Float32Array(N),next=new Float32Array(N),mist=new Float32Array(N),trail=new Float32Array(N)
 const xw=new Float32Array(X),zw=new Float32Array(X)
 for(let x=0;x<X;x++){
  const angle=2*Math.PI*((x+.5)/X-.5)
  xw[x]=.69*Math.cos(angle);zw[x]=.69*Math.sin(angle)
 }
 const rgba=new Uint8Array(4*W*H),tex=new T.DataTexture(rgba,W,H)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.wrapS=T.RepeatWrapping
 const stats={drops:0,merged:0,runs:0,drained:0,low:24,dew:0}
 const beads=[],bins=Array.from({length:N},()=>[])
 let seed,fluid,previous,lag,wasWet
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 function reset(room=24){
  heat.fill(room);mist.fill(0);trail.fill(0);rgba.fill(0);tex.needsUpdate=true
  beads.length=0;seed=511;fluid=room;previous=lag=0;wasWet=false
  Object.assign(stats,{drops:0,merged:0,runs:0,drained:0,low:room})
 }
 reset()
 function cool(dt,height,volume,ice,spin,room,rh){
  if(volume>previous)fluid=(previous*fluid+(volume-previous)*room)/volume
  previous=volume
  const sink=ice.length*(.14+.06*spin)*120/Math.max(65,volume)
  fluid=volume?fluid+dt*((room-fluid)*.032-sink*fluid):room
  stats.dew=dewPoint(room,rh);stats.low=Infinity
  for(let y=0;y<Y;y++)for(let x=0;x<X;x++){
   const k=x+X*y,t=heat[k],py=(y+.5)*B/Y
   const contact=height?clamp((.4+height-py)*3.6,0,1)*clamp((py+.04)*3,0,1):0
   let chill=0
   for(const p of ice){
    const r2=(xw[x]-p.x)**2+(zw[x]-p.z)**2+(py-p.y)**2
    if(r2<1)chill+=1.9*Math.exp(-6*r2)
   }
   const lap=heat[x? k-1:k+X-1]+heat[x<X-1?k+1:k-X+1]+heat[y?k-X:k]+heat[y<Y-1?k+X:k]-4*t
   next[k]=t+dt*(.86*lap+.108*(room-t)+.93*contact*(fluid-t)-chill*t)
   stats.low=Math.min(stats.low,next[k])
   const delta=stats.dew-next[k]
   trail[k]=Math.max(0,trail[k]-dt*.72)
   mist[k]=clamp(mist[k]+dt*(delta>0?.085*delta*(1-mist[k]):.075*delta),0,1)
   if(delta>.3&&py<3.4&&beads.length<360&&random()<dt*.0033*Math.min(delta,11)*(1-trail[k])){
    beads.push({x:L*(x+random())/X,y:B*(y+random())/Y,r:.003+.004*random(),v:0,
     grow:.38+random()**3*1.4,pin:.026+random()*.012,phase:6.28*random()})
   }
  }
  heat.set(next)
 }
 function move(dt,drip){
  for(const bin of bins)bin.length=0
  for(const b of beads){
   const k=cell(b.x,b.y),d=stats.dew-heat[k]
   // Small nucleation sites saturate; only occasional large sites feed runoff.
   const feed=clamp(1-b.r/(.010+.033*(b.grow/1.78)**8),0,1)
   b.r=Math.sqrt(Math.max(0,b.r*b.r+dt*d*(d>0?.000005*b.grow*feed:.000023)))
   if(b.r<.002){b.r=0;continue}
   // Weight ~ r^3, contact line pinning ~ r. Sliding has lower retention.
   const ratio=(b.v>.005?.68:1)*b.pin/b.r
   const accel=9.81*(1-ratio*ratio)
   if(!b.v&&accel>0)stats.runs++
   b.v=clamp((b.v+dt*accel)/(1+dt*13),0,.47)
   if(b.v>0){
    const dy=b.v*dt
    mist[k]*=.68;trail[k]=1
    b.y-=dy;b.x=wrap(b.x+.12*dy*Math.sin(b.y*13+b.phase))
    b.r*=Math.exp(-.21*dy)
    if(b.y<.018){
     drip(2*Math.PI*(b.x/L-.5),capMl*b.r**3)
     b.r=0;stats.drained++;continue
    }
   }
   const j=cell(b.x,b.y),ix=j%X,iy=Math.floor(j/X)
   for(let y=Math.max(0,iy-1);y<=Math.min(Y-1,iy+1)&&b.r;y++)
    for(let x=ix-1;x<=ix+1&&b.r;x++)for(const a of bins[y*X+(x+X)%X]){
     const dx=wrap(b.x-a.x+L/2)-L/2
     if(dx*dx+(a.y-b.y)**2>(a.r+b.r)**2)continue
     const vol=a.r**3+b.r**3,f=b.r**3/vol
     a.x=wrap(a.x+dx*f);a.y+=(b.y-a.y)*f
     a.v+=(b.v-a.v)*f;a.r=Math.cbrt(vol);b.r=0;stats.merged++;break
    }
   if(b.r)bins[j].push(b)
  }
  let n=0
  for(const b of beads)if(b.r)beads[n++]=b
  beads.length=stats.drops=n
 }
 // Encode slopes, coverage and depth of each droplet cap in glass-local UV.
 const fogBytes=new Uint8Array(N*4),fog=new T.DataTexture(fogBytes,X,Y)
 fog.magFilter=fog.minFilter=T.LinearFilter;fog.wrapS=T.RepeatWrapping
 function draw(){
  rgba.fill(0)
  for(let i=0;i<N;i++){
   fogBytes[4*i]=mist[i]*255;fogBytes[4*i+1]=trail[i]*255
  }
  for(const b of beads){
   const cx=W*b.x/L,cy=H*b.y/B,rx=Math.max(.81,b.r*W/L),ry=rx*(1+.16*Math.min(1,b.r/.03)+.38*b.v)
   for(let y=Math.max(0,Math.floor(cy-ry));y<=Math.min(H-1,cy+ry);y++){
    const ny=(y-cy)/ry
    for(let x=Math.floor(cx-rx*1.6);x<=cx+rx*1.6;x++){
     const nx=(x-cx)/rx*(1+ny*(.09+b.v*.23)),s=1-nx*nx-ny*ny
     if(s<=0)continue
     const k=4*((x+W)%W+W*y)
     // Premultiply to keep interpolated edge normals unbiased.
     const alpha=Math.min(1,s*rx*1.22)
     if(rgba[k+3]>alpha*255)continue
     rgba[k]=(127+nx*126)*alpha;rgba[k+1]=(127+ny*126)*alpha
     rgba[k+2]=Math.min(255,b.r*7200)*alpha;rgba[k+3]=alpha*255
    }
   }
  }
  tex.needsUpdate=fog.needsUpdate=true
 }
 function advance(dt,height,volume,ice,spin,room,rh,drip=()=>{}){
  lag+=dt
  if(lag<1/30)return
  const step=Math.min(.08,lag);lag=0
  cool(step,height,volume,ice,spin,room,rh)
  move(step,drip)
  const wet=!!beads.length||mist.some(m=>m>0)||trail.some(v=>v>0)
  if(wet||wasWet)draw()
  wasWet=wet
 }
 return {advance,stats,beads,tex,fog,reset(room){reset(room);draw()}}
}
