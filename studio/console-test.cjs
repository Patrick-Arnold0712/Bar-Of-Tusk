const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
const p=await b.newPage({viewport:{width:1240,height:800},deviceScaleFactor:.55})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,450));errors.push(e.text())}})
await p.addInitScript(()=>{
 const start=AudioBufferSourceNode.prototype.start
 window.sounds=[]
 AudioBufferSourceNode.prototype.start=function(...args){window.sounds.push([this.buffer?.duration,this.loop]);return start.apply(this,args)}
})
await p.goto(require('url').pathToFileURL(__dirname+'/index.html').href)
await p.waitForSelector('section[data-engine]',{timeout:18000})
const frames=n=>p.evaluate(n=>new Promise(done=>{function tick(){if(--n<=0)done();else requestAnimationFrame(tick)}tick()}),n)
const shot=async name=>{await frames(5);await p.screenshot({path:'worktop-'+name+'.jpg',quality:95})}


p.setDefaultTimeout(45000)
const tap=id=>p.click('#'+id)
const m=p.mouse
await frames(6)
const click=id=>p.evaluate(id=>document.getElementById(id).click(),id)
await click('fold')
for(const tab of ['bar','environment','lighting']){
 await click(tab+'Tab');await frames(2)
 const ui=await p.evaluate(()=>[document.body.classList.contains('working'),...[...document.querySelectorAll('aside button,aside input,aside select')].filter(el=>el.getClientRects().length).map(el=>el.id)])
 console.log(tab,ui);assert(ui[0]);assert(!ui.some(id=>/^(tool|musicKey|openMenu|serve|lime|mint|stir|cupForm|iceForm)/.test(id)))
}
await click('barTab');await click('fold');await frames(8)
await m.click(125,448);await p.waitForSelector('#naming',{timeout:4000});await tap('browse');await tap('preview');await frames(5)
console.log('preview',await p.innerText('#barTab'));await click('barTab');await frames(5)
assert(await p.locator('body.working').count());assert(!errors.length);console.log('PASS')
}finally{await b.close()}
})()
