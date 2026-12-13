/* Relative sweetness, acidity, bitterness, spirit warmth; sensory model, not a chemical assay. */
const profiles=[
 [['龙舌兰草本',0,0,1,10],['净爽谷物',0,0,0,10],['甘蔗',1,0,0,10],['杜松',0,0,2,10],['苏打',0,0,0,0]],
 [['鲜橙',6,4,1,0],['柠檬气泡',5,4,0,0],['焦糖',7,2,1,0],['西柚',4,6,4,0],['奎宁',4,2,6,0],['菠萝',7,4,0,0],['蔓越莓',4,7,2,0]],
 [['石榴',31,4,0,0],['橙皮',16,2,3,5],['青柠',1,32,2,0],['接骨木花',30,1,0,0],['紫罗兰',18,0,1,5],['薄荷',32,0,0,0]]
]
export function evaluate(r){
 const total=r.parts.reduce((a,p)=>a+p.ml,0)
 if(!total)return ''
 const levels=[0,0,0,0]
 const dilution=1+Math.min(.18,(r.ice||0)*(r.iceStyle===1?.012:.02)*(1+(r.blend||0)/150))
 for(const {i,id,ml} of r.parts){
  const p=profiles[i][id],f=ml/total
  levels.forEach((v,k)=>levels[k]+=p[k+1]*f/dilution)
 }
 const [sweet,acid,bitter,spirit]=levels
 // A = high intensity, D = minimal. ABV band uses nominal spirit strengths.
 const band=(v,a,b,c)=>v>=a?'A':v>=b?'B':v>=c?'C':'D'
 return '酸度　'+band(acid,6,3.4,1.5)+'　　 甜度　'+band(sweet,7,4.5,2)+'\n酒精度　'+band(spirit*4,18,10,4)+'　　 苦度　'+band(bitter,3.4,1.8,.65)
}
export function showTaste(node,text){
 const fragments=Array.from(text.matchAll(/(酸度|甜度|酒精度|苦度)\s*([ABCD])/g),([,name,grade])=>{
  const cell=document.createElement('span'),letter=document.createElement('b')
  letter.textContent=grade;cell.append(name,' ',letter)
  return cell
 })
 node.replaceChildren(...fragments)
}
const key='vesper.tasting.v1'
export function journal(){
 try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a:[]}catch{return []}
}
export function archive(r){
 try{localStorage.setItem(key,JSON.stringify([r,...journal()].slice(0,30)));return true}catch{return false}
}
