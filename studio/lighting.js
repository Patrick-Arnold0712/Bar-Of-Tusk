import * as T from 'three'
export function setup(scene,renderer,U){
 const $=s=>document.querySelector(s)
 const presets=[
 [[-52,44,95,48,'#ffdda1'],[68,28,42,74,'#b3deff'],[156,30,85,23,'#ffac54']],
 [[-118,19,135,26,'#ff772f'],[41,33,31,80,'#ffccab'],[134,14,85,32,'#ffb22f']],
 [[-76,33,100,36,'#62dfff'],[32,48,34,65,'#e2ecff'],[124,21,120,20,'#be73ff']],
 [[-37,62,95,92,'#fff6dc'],[55,46,56,86,'#f0f6ff'],[180,55,60,65,'#fff9ec']]
 ]
 const names=['主光','补光','轮廓光']
 const lamps=names.map(()=>{
  const l=new T.DirectionalLight()
  l.castShadow=true
  Object.assign(l.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:24})
  l.shadow.camera.updateProjectionMatrix()
  l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0003;l.shadow.normalBias=.009
  l.target.position.y=1.75;scene.add(l,l.target)
  return l
 })
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 U.beams={value:lamps.map(()=>new T.Vector3())}
 U.radiance={value:lamps.map(()=>new T.Color())}
 U.widths={value:new Float32Array(3)}
 let selected=0,settings
 function apply(yaw=0,sweep=0,fade=0){
  const key=settings.findIndex(v=>v[5]&&v[2]>0)
  lamps.forEach((light,i)=>{
   const [az,el,intensity,soft,color,on]=settings[i],p=on?intensity/100:0
   const v=U.beams.value[i].setFromSphericalCoords(1,T.MathUtils.degToRad(90-el),T.MathUtils.degToRad(az)+yaw+Math.sin(yaw)*[-.2,-.36,-.09][i]+sweep*[.54,-.29,.78][i])
   light.position.copy(v).multiplyScalar(10).add(light.target.position)
   light.castShadow=i===key;light.color.set(color);light.intensity=p*2.05;light.shadow.radius=1+soft*.065
   U.radiance.value[i].copy(light.color).multiplyScalar(p)
   // Drive the physical shadow lamps and refractive shader with the same exposure.
   const gain=1+fade*[-.13,-.29,.48][i]+sweep*[.19,-.1,.24][i]
   light.intensity*=gain
   U.radiance.value[i].multiplyScalar(gain)
   U.widths.value[i]=soft*.01
  })
 }
 const buttons=names.map((name,i)=>{
  const button=document.createElement('button');button.textContent=name;button.onclick=()=>{selected=i;sync()}
  $('#lamps').append(button);return button
 })
 const fields=[['水平角度',-180,180,'°'],['仰角',8,88,'°'],['亮度',0,200,'%'],['柔和度',0,100,'%'],['灯光颜色',0,0,'']]
 const sliders=fields.map(([name,min,max,unit],i)=>{
  const label=document.createElement('label')
  label.innerHTML=name+'<output></output><input id="light'+i+'" type="'+(i===4?'color':'range')+'" min="'+min+'" max="'+max+'">'
  $('#lightFields').append(label)
  const el=label.lastChild
  el.oninput=()=>{settings[selected][i]=i===4?el.value:+el.value;$('#preset').value='custom';sync()}
  return el
 })
 function sync(){
  const current=settings[selected]
  buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',i===selected);b.style.borderBottomColor=settings[i][5]?settings[i][4]:'#414749'})
  $('#power').textContent=current[5]?'已开启':'已关闭';$('#power').setAttribute('aria-pressed',current[5])
  sliders.forEach((el,i)=>{el.value=current[i];el.previousSibling.textContent=current[i]+fields[i][3]})
  apply()
 }
 function load(i){settings=presets[i].map(p=>[...p,true]);$('#preset').value=i;sync()}
 $('#preset').onchange=e=>load(+e.target.value)
 $('#power').onclick=()=>{settings[selected][5]=!settings[selected][5];$('#preset').value='custom';sync()}
 $('#restoreLights').onclick=()=>{selected=0;load(0)}
 for(const id of ['bar','environment','lighting'])$('#'+id+'Tab').onclick=()=>{
  for(const s of ['bar','environment','lighting']){$('#'+s).hidden=s!==id;$('#'+s+'Tab').setAttribute('aria-pressed',s===id)}
 }
 $('#drinkTab').onclick=()=>{
  for(const id of ['bar','environment','lighting']){
   $('#'+id).hidden=id!=='environment'
   $('#'+id+'Tab').setAttribute('aria-pressed',id==='environment')
  }
  $('#barTab').textContent='返回调制'
 }
 $('#barTab').addEventListener('click',()=>$('#barTab').textContent='调制')
 load(0)
 return apply
}

export const lightGLSL=`
 uniform vec3 beams[3],radiance[3];
 uniform float widths[3];
 vec3 specularRig(vec3 N,vec3 V,float rough){
  vec3 r=reflect(-normalize(V),normalize(N)),s=vec3(0.);
  for(int i=0;i<3;i++){
   float w=rough+.009+.18*widths[i]*widths[i];
   s+=radiance[i]*exp((dot(r,beams[i])-1.)/w)*.075/(.066+w);
  }
  return s;
 }
 vec3 irradiance(vec3 normal){
  vec3 s=vec3(0.);
  for(int i=0;i<3;i++)s+=radiance[i]*max(0.,dot(normal,beams[i]));
  return s;
 }
`

