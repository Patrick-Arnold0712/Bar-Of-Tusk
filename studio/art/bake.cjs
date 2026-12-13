const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'msedge'})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:require('esbuild').buildSync({entryPoints:['art/fruit.js'],bundle:true,write:false}).outputFiles[0].text})
 const bin=Buffer.from(await page.evaluate(()=>window.bake()),'base64')
 const meta=JSON.parse(bin.subarray(20,20+bin.readUInt32LE(12)))
 console.log(bin.length,meta.images.length,meta.nodes.map(n=>n.name))
 fs.writeFileSync('assets/garnish.glb',bin)
}finally{await browser.close()}
})()
