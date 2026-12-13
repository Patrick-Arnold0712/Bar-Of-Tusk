import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import {forms,bowl,stem,lathe} from './vessels.js'
globalThis.FileReader=class {
 async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
}
const mat=new T.MeshPhysicalMaterial({color:0xf8ffff,transmission:1,roughness:.045,ior:1.51,thickness:.002,metalness:0})
const path='crystal-models/'
fs.mkdirSync(path,{recursive:true})
for(const c of forms){
 const root=new T.Group()
 root.name=['Highball','CrystalRocks','Martini'][c.id]
 root.scale.set(.03953,.037,.03953)
 const add=geo=>root.add(new T.Mesh(geo,mat))
 add(bowl(c))
 if(c.id===2)add(stem())
 else add(lathe([[0,-.055],[c.r0-.066,-.055],[c.r0+.012,-.051],[c.r0+.023,.02],[c.r0+.01,c.base-.005],[0,c.base-.005]]))
 const out=await new GLTFExporter().parseAsync(root,{binary:true})
 const file=path+root.name+'.glb'
 fs.writeFileSync(file,new Uint8Array(out))
 const scene=(await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync(file)).buffer,'')).scene
 const size=new T.Box3().setFromObject(scene).getSize(new T.Vector3())
 console.log(file,out.byteLength,size.toArray().map(x=>x.toFixed(4)))
}
