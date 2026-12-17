import {touchDesk} from './mobile.js'
import {worktop} from '../worktop.js'
import {turntable} from './turntable.js'
import {cup} from '../vessels.js'
import {prep} from '../cellar.js'
import {archive,showTaste} from '../tasting.js'
import {gramophone} from '../gramophone.js'
import {glassware} from '../glassware.js'
import {service} from '../service.js'
import {batch} from '../batch.js'
import {cabinet} from './cabinet.js'
import {shelf,menu,library} from '../menu.js'
import {condensation} from '../dew.js'
import {plumes} from '../impact.js'
import {enableAudio,impact} from '../sound.js'
import {backbar} from '../props.js'
import {bar} from './bar.js'
import {setup,lightGLSL} from '../lighting.js'
import {carbonation} from '../bubbles.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import fruit from '../assets/garnish.glb'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
import hdr from '../assets/studio.hdr'
import stone from '../assets/slate.jpg'
import {physics,water,dyeField} from '../simulation.js'
const $=s=>document.querySelector(s), stage=$('section'), scene=new T.Scene, camera=new T.PerspectiveCamera(17,1,.1,60)
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true}), canvas=renderer.domElement
stage.prepend(canvas);enableAudio();touchDesk(canvas);const player=gramophone()
const env=new HDRLoader().parse(hdr.buffer)
const studio=new T.DataTexture(env.data,env.width,env.height,T.RGBAFormat,env.type)
studio.mapping=T.EquirectangularReflectionMapping;studio.flipY=true
studio.minFilter=studio.magFilter=T.LinearFilter;studio.needsUpdate=true
scene.environment=studio;scene.environmentIntensity=.68
const rock=new T.TextureLoader().load(stone);rock.wrapS=rock.wrapT=T.RepeatWrapping
const waves=water(),dye=dyeField(),plume=plumes()
const glass=new T.Group;scene.add(glass);glass.scale.set(1.068,1,1.068)
function mesh(geo,mat,parent=glass,order=0){
 const m=new T.Mesh(geo,mat);parent.add(m);m.renderOrder=order;return m
}
function standard(color,roughness=.32){return new T.MeshStandardMaterial({color,roughness})}
const dew=condensation()
const U={droplets:{value:dew.tex},fogMap:{value:dew.fog},impactDye:{value:plume.tex},concentration:{value:dye.tex},studio:{value:studio},rock:{value:rock}}; for(let k of ['h','red','juice','blend','time','speed'])U[k]={value:0}
const aimLights=setup(scene,renderer,U)
for(const key of ['mAbs','mLight','sAbs','sLight','mTint','sTint'])U[key]={value:new T.Vector3()}
U.sun={value:1}
function palette(rows){
 const [,m,s]=rows
 U.mAbs.value.fromArray(m[4]);U.mLight.value.fromArray(m[5])
 U.sAbs.value.fromArray(s[4]);U.sLight.value.fromArray(s[5])
 U.mTint.value.fromArray(new T.Color(m[2]).toArray())
 U.sTint.value.fromArray(new T.Color(s[2]).toArray())
 U.sun.value=m===shelf[1][0]?1:0
}
palette(shelf.map(group=>group[0]))
U.origin={value:glass.position};U.hasCup={value:0};U.vessel={value:new T.Vector4()};U.brim={value:0};U.iceCenters={value:Array.from({length:6},()=>new T.Vector4())};U.turn={value:0};U.shape={value:0};U.cut={value:0}
// Capture the image behind each dielectric layer, once per pass.
U.screen={value:null};U.size={value:new T.Vector2()}
let captured=-1,layer=-1
function capture(r){
 if(captured===r.info.render.frame && layer===this.renderOrder)return
 captured=r.info.render.frame;layer=this.renderOrder
 r.copyFramebufferToTexture(U.screen.value)
}
const backdrop=mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{cinema:{value:new T.Vector2()},back:{value:backbar()},work:{value:1}},depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`uniform vec2 cinema;uniform sampler2D back;uniform float work;varying vec2 q;void main(){
 vec2 a=(q-vec2(.82,.55))*vec2(2.35,2.4),b=(q-vec2(.02,.51))*vec2(2.8,3.);
 vec3 c=vec3(.051,.09,.10)+vec3(.013,.242,.267)*exp(-dot(a,a))+vec3(.54,.275,.094)*exp(-dot(b,b));
 c=mix(c,texture2D(back,q).rgb,work*(.34+.55*smoothstep(.12,.42,abs(q.x-.5))));
 if(cinema.x>0.){
  vec2 flow=vec2(sin(cinema.y),cos(cinema.y));
  c*=1.-.42*cinema.x;
  vec2 halo=(q-vec2(.5+.23*flow.x,.61+.08*flow.y))*vec2(3.6,2.3);
  c+=cinema.x*vec3(.035,.12,.14)*exp(-dot(halo,halo));
  // Distant, defocused practical lights drift behind the refracting glass.
  for(int i=0;i<12;i++){
   float j=float(i),a=6.283185*j/12.+cinema.y;
   vec2 center=vec2(.5+.59*sin(a),.58+.26*sin(37.*j)+.04*flow.y);
   vec2 delta=(q-center)*vec2(1.55,1.);
   float r=length(delta)/(.022+.019*(1.+cos(j*21.)));
   vec3 tint=mix(vec3(.92,.46,.16),vec3(.19,.6,.73),step(.5,fract(j*.618)));
   c+=tint*cinema.x*smoothstep(-.15,.63,cos(a))*(.13*exp(-r*r*.46)+.23*(1.-smoothstep(.45,1.35,r)));
  }
 }
 vec2 frame=q-.5;
 c*=1.-.34*smoothstep(.095,.52,dot(frame,frame));
 c+=.006*(fract(sin(dot(q,vec2(5414.,3182.)))*19524.)-.5);gl_FragColor=vec4(c,1.);}`
}),scene,-10)
backdrop.frustumCulled=false
function shader(code,depthWrite=false){
 return new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite,
 vertexShader:`varying vec3 N,V,P; varying vec3 localP,localEye;
 void main(){localP=position;localEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vec4 p=modelViewMatrix*vec4(position,1.);P=(modelMatrix*vec4(position,1.)).xyz;N=normalMatrix*normal;V=-p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 N,V,P; varying vec3 localP,localEye;
 ${lightGLSL}
 uniform sampler2D layers;uniform float mLayers,sLayers;
 uniform vec3 mAbs,mLight,sAbs,sLight,mTint,sTint;uniform float sun;uniform vec4 iceCenters[6];uniform float turn,shape,cut,brim;
 uniform vec3 origin;uniform vec4 vessel;uniform float hasCup;
 float bore(float y){return vessel.y+vessel.z*clamp(y-vessel.x,0.,brim-vessel.x);}
 uniform sampler2D droplets,fogMap,impactDye,concentration,studio,rock,screen;
 vec3 sky(vec3 d){
  d=normalize(d);
  vec2 tex=vec2(atan(d.z,d.x)*.159155+.5,asin(clamp(d.y,-1.,1.))*.31831+.5);
  vec3 e=texture2D(studio,tex).rgb;
  // Long narrow stripboxes reflected in curved surfaces.
  float window=1.-smoothstep(.36,.88,abs(d.y));
  float leftStrip=1.-smoothstep(.018,.085,abs(d.x+.82));
  float rightStrip=1.-smoothstep(.008,.047,abs(d.x-.74));
  e+=window*(vec3(.75,.89,1.)*leftStrip+vec3(1.,.71,.42)*rightStrip)*smoothstep(.05,.42,d.z);
  return sqrt(e/(.8+e));
 }
 // Display-space shoulder: preserve midtones, roll bright metal and ice into white.
 vec3 shoulder(vec3 rgb){
  vec3 over=max(rgb-.72,vec3(0.));
  return min(rgb,vec3(.72))+.28*over/(over+.28);
 }
 // Ray / truncated cone. Choose the physical, forward intersection.
 float hit(vec3 o,vec3 d,float radius,float side){
  float r=vessel.y+vessel.z*(o.y-vessel.x)+(radius>.70?vessel.w:0.);
  float slope=d.y*vessel.z;
  float a=dot(d.xz,d.xz)-slope*slope,b=dot(o.xz,d.xz)-r*slope,c=dot(o.xz,o.xz)-r*r;
  float det=b*b-a*c;
  if(det<0.)return -1.;
  if(abs(a)<.00001)return abs(b)<.00001?-1.:-.5*c/b;
  float t=(-b+side*sqrt(det))/a;
  if(t<0.&&a<0.)t=(-b-side*sqrt(det))/a;
  return (r+slope*t<0.)?-1.:t;
 }
 vec3 radial(vec3 o){return normalize(vec3(o.x,-vessel.z*length(o.xz),o.z)+vec3(1.e-8,0.,0.));}
 vec3 bend(vec3 d,vec3 n,float ratio){
  vec3 v=refract(d,n,ratio);
  return dot(v,v)<.001?reflect(d,n):v;
 }
 // Air -> glass -> liquid -> glass -> studio. Y-clipping at the floor and free surface.
 vec3 traceCup(vec3 o,vec3 d,float fill,out float distanceWet){
  distanceWet=0.;
  vec3 ray=bend(d,radial(o),1./1.51);
  float t=hit(o,ray,.686,-1.);
  if(t<0.)return sky(reflect(d,radial(o)));
  o+=ray*t;
  float ior=(o.y<fill && o.y>vessel.x)?1.344:1.;
  ray=bend(ray,radial(o),1.51/ior);
  t=max(0.,hit(o,ray,.686,1.));
  if(ior>1.){
   float vertical=(ray.y>0.?fill-o.y:o.y-vessel.x)/max(abs(ray.y),.0001);
   distanceWet=min(t,vertical);
   if(vertical<t)return sky(bend(ray,vec3(0.,-sign(ray.y),0.),ior/(ray.y>0.?1.:1.51)));
  }
  o+=ray*t;ray=bend(ray,-radial(o),ior/1.51);
  o+=ray*max(0.,hit(o,ray,.72,1.));
  return sky(bend(ray,-radial(o),1.51));
 } uniform vec2 size; uniform float h,red,juice,blend,time,speed;
 float peak(float a,float w){return exp(-a*a/w);}
 void main(){
 vec3 n=normalize(N);float f=pow(1.-abs(dot(n,normalize(V))),2.);
 float x=n.x;float y=P.y;vec3 cupP=(P-origin)/vec3(1.068,1.,1.068);
 vec2 uv=gl_FragCoord.xy/size;
 vec2 scale=vec2(size.y/size.x,1.)*16./length(V);
 vec3 gold=vec3(1.,.72,.33);
 vec3 wn=normalize((vec4(n,0.)*viewMatrix).xyz);
 vec3 wo=normalize(cameraPosition-P);
 vec2 front=normalize(cameraPosition.xz-origin.xz);
 float towards=dot(cupP.xz,front);
 ${code}
 }`})
}
const wall=shader(`
 if(towards<0.) discard;
 if(cut==2.&&y<vessel.x-.04){
  vec3 reflected=sky(reflect(-wo,wn));
  vec3 under=texture2D(screen,uv+scale*n.xy*.017).rgb;
  gl_FragColor=vec4(mix(under,reflected,.16+.65*f)+specularRig(wn,wo,.011)*.89+.11*f,.94);return;
 }
 if(cut==1.&&y<brim-.04){
  float groove=sin(24.*atan(localP.z,localP.x));
  n=normalize(n+vec3(.088*groove,.01,0.)*(1.-smoothstep(2.2,3.34,y)));
  f=pow(1.-abs(dot(n,normalize(V))),2.);
 }
 float e=abs(x);
 vec3 ray=refract(-normalize(V),n,.665);
 vec2 offset=scale*ray.xy*(.006+.011*f)*(vessel.w/.03);
 vec3 transmitted=texture2D(screen,uv+offset).rgb;
 if(cut==1.){
  transmitted.r=texture2D(screen,uv+offset*1.035).r;
  transmitted.b=texture2D(screen,uv+offset*.965).b;
  transmitted+=.085*sky(reflect(-wo,wn))+.38*specularRig(wn,wo,.018);
 }
 float travel;
 vec3 eye=normalize(cupP-(cameraPosition-origin)/vec3(1.068,1.,1.068));
 vec3 lighting=traceCup(cupP,eye,h+vessel.x,travel);
 vec3 refl=sky(reflect(eye,radial(P-origin)));
 transmitted=mix(transmitted,lighting,.038+.22*f);
 transmitted+=refl*(.024+.27*f);
 vec3 c=transmitted*(1.-.60*peak(e-.964,.00007));
 vec2 mirror=normalize(reflect(-wo,wn).xz);
 for(int i=0;i<3;i++){
  float s=widths[i];
  vec2 axis=normalize(beams[i].xz);
  float gap=length(mirror-axis);
  float vertical=peak(y-(.56+3.1*beams[i].y),1.45+3.*s);
  float strip=1.-smoothstep(.025+s*.14,.045+s*.31,gap);
  c+=radiance[i]*(.24*strip+.064*peak(gap,.045+s*.18))*vertical/(.71+s);
 }
 c+=specularRig(wn,wo,.008)*.45+vec3(.24)*peak(e-.987,.000045);
 if(y>vessel.x&&y<brim-.02&&length(localP.xz)>bore(y)+.01){
  vec2 st=vec2(atan(localP.z,localP.x)*.159155+.5,(y-vessel.x)/(brim-vessel.x));
  vec2 film=texture2D(fogMap,st).rg;

  float grain=fract(sin(dot(floor(st*vec2(719.,577.)),vec2(73.13,18.31)))*3717.);
  float haze=film.r*(.022+.044*grain);
  // The window of the droplet map travels with the glass, not the camera.
  vec3 T=normalize(vec3(-wn.z,0.,wn.x)),B=vec3(0.,1.,0.);
  vec2 metric=vec2(.207,.28736);
  vec3 shadow=vec3(0.),focus=vec3(0.);
  for(int i=0;i<3;i++){
   vec3 L=beams[i];
   float side=dot(L,wn),w=widths[i];
   vec2 along=vec2(dot(L,T),L.y);
   // Project the cap toward each lamp to test occlusion on its far side.
   // Two taps approximate the penumbra cast by an extended light.
   vec2 shift=metric*along*(.016/(.52+abs(side)));
   vec4 occ=texture2D(droplets,st+shift*sign(side));
   vec4 soft=texture2D(droplets,st+shift*sign(side)*(.55+.22*w));
   float coverage=mix(occ.a*occ.b,soft.a*soft.b,.28+.4*w);
   vec3 energy=radiance[i]*(.26+.74*abs(side));
   shadow+=energy*coverage*(.45-.22*w);
   vec2 arc=occ.rg/max(.01,occ.a)*2.-1.;
   float spot=peak(length(arc+.39*along*sign(side)),.087+.23*w);
   focus+=energy*spot*coverage*(.84-.47*w);
  }
  c=mix(c,vec3(.74,.84,.87),haze);
  c=c*exp(-.58*shadow)+.55*focus+.24*film.g*(.035*irradiance(wn)+.28*specularRig(wn,wo,.08));
 }
 gl_FragColor=vec4(shoulder(c),1.);`)
function revolve(points,mat,order){
 return mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),192),mat,glass,order)
}
const shell=revolve([[.72,-.051],[.72,3.465],[.686,3.465],[.686,.24]],wall,6)
// Curved lip and foot catch narrow studio light strips
const rim=shader(`
 if(y<.28 && towards<0.) discard; vec3 R=reflect(-normalize(V),n);
 float l=.48+.52*cos(R.y*3.+R.x*2.);
 vec3 c=mix(vec3(.075,.064,.06),vec3(1.,.72,.32),l);
 c+=peak(R.y-.48,.03)+peak(R.x+.72,.018)*.74+f*.74;
 gl_FragColor=vec4(c*.69+specularRig(wn,wo,.008)*1.35,.92);`)
function ring(radius,tube,height,mat,order){
 const m=mesh(new T.TorusGeometry(radius,tube,20,192),mat,glass,order)
 m.rotation.x=Math.PI/2;m.position.y=height;return m
}
const lip=ring(.703,.013,3.464,rim,7)
const foot=ring(.705,.013,-.052,rim,7)
const base=shader(`
 float v=(y+.054)/(vessel.x+.054);
 float u=x+.018*sin(6.*v)+.035*v;
 vec3 c=mix(vec3(.035,.055,.075),vec3(.37,.47,.54),peak(u+.36,.09)+peak(u-.87,.004));
 c+=vec3(1.,.49,.095)*(peak(u-.37,.026)+.37*peak(u+.72,.027)+.4*peak(v-.9,.018));
 c+=vec3(.64,.8,.94)*(.58*peak(u+.55,.003)+peak(u-.8,.0007));
 c*=.53+.43*smoothstep(.02,.21,v);c*=1.-.49*peak(v-.38,.002);c+=.06*sky(reflect(normalize(P-cameraPosition),radial(P-origin)));
 c+=vec3(1.,.74,.41)*(.55*peak(v-.37,.00045)+.35*peak(v-.94,.001));
 c+=vec3(.32,.13,.052)*peak(v-.08,.004)+vec3(.16,.19,.19)*peak(v-.265,.0007);
 c=mix(c,sTint*.66+(sTint+.09)*.65*peak(x-.56,.045),smoothstep(.82,1.,v)*smoothstep(0.,.1,red));
 gl_FragColor=vec4(c*.74+specularRig(wn,wo,.1)+.13*irradiance(wn),.96);`)
const puck=mesh(new T.CylinderGeometry(.715,.709,.302,192),base,glass,0)
const heel=ring(.682,.008,.235,rim,2)
const fluid=shader(`

 // Front-to-back integration in the liquid cylinder, in cup units.
 vec3 eye=normalize(cupP-(cameraPosition-origin)/vec3(1.068,1.,1.068));
 bool surface=abs(wn.y)>.88;
 vec3 ray=bend(eye,surface?wn:radial(cupP),1./1.344);
 float ceiling=h+vessel.x;
 float side=hit(cupP,ray,.685,1.);if(side<0.)side=4.;
 float cap=(ray.y>0.?ceiling-y:y-vessel.x)/max(abs(ray.y),.0001);
 float dist=clamp(min(side,cap),.001,2.8);
 float baseFade=smoothstep(.0,.20,y-vessel.x);
 vec3 exitP=cupP+ray*dist;
 vec3 outRay=ray;
 if(side<cap+.12){
  exitP=cupP+ray*side;
  outRay=bend(ray,-radial(exitP),1.344/1.51);
  vec3 end=exitP+max(.0,hit(exitP,outRay,.72,1.))*outRay;
  vec3 leave=-radial(end);
  float cosine=dot(leave,outRay);
  float k=1.-1.51*1.51*(1.-cosine*cosine);
  vec3 reflected=reflect(outRay,leave);
  vec3 through=1.51*outRay-(1.51*cosine+sqrt(max(.0,k)))*leave;
  outRay=normalize(mix(reflected,through,smoothstep(-.12,.12,k)));
  outRay=normalize(mix(ray,outRay,smoothstep(-.12,.12,cap-side)));
 }
 vec3 refracted=texture2D(screen,clamp(uv+scale*(outRay.xy-eye.xy)*.24,.001,.999)).rgb;
 vec3 env=sky(outRay);
 float citrus=juice*(1.42-.42*juice);
 float d=1.-exp(-red*3.7);
 vec3 beam=vec3(1.),scatter=vec3(0.);
 const int STEPS=7;
 float stepLen=dist/float(STEPS);
 for(int sampleId=0;sampleId<STEPS;sampleId++){
  vec3 p=cupP+ray*stepLen*(float(sampleId)+.5);
  float z=clamp((p.y-vessel.x)/max(.001,h),.0,1.);
  float theta=(atan(p.z,p.x)+turn)*.159155+.5;
  float r=mix(texture2D(concentration,vec2(theta,z)).r,d,blend);
  vec3 excess=texture2D(impactDye,vec2(theta,z)).rgb;
  float fresh=clamp(excess.r+excess.g,0.,1.);
  float orange=mix(citrus,1.,excess.g*.95)*(1.-.73*excess.r);
  r=mix(r*(1.-.7*fresh),1.,excess.b*.95);
  float hz=clamp(z+.044*sin(theta*12.56+z*5.+time*.7)*(fresh+speed),.0,1.);
  vec3 ma=mAbs,sa=sAbs,ml=mLight,sl=sLight;
  if(mLayers>.5){
   ma=mix(texture2D(layers,vec2(hz,.125)).rgb*6.,ma,blend);
   ml=mix(texture2D(layers,vec2(hz,.375)).rgb*1.2,ml,blend);
  }
  if(sLayers>.5){
   sa=mix(texture2D(layers,vec2(hz,.625)).rgb*6.,sa,blend);
   sl=mix(texture2D(layers,vec2(hz,.875)).rgb*1.2,sl,blend);
  }
  vec3 pigment=orange*(ma+sun*vec3(0.,.57*(1.-z),0.))+sa*r*(.34+.66*r);
  vec3 sigma=pigment+vec3(.025+.13*orange);
  vec3 localLight=vec3(.047,.041,.035);
  for(int i=0;i<3;i++){
   vec3 L=beams[i];
   float path=hit(p,L,.686,1.);
   float t=min(path<0.?4.:path,max(.0,ceiling-p.y)/max(.001,L.y));
   float forward=max(.0,dot(ray,L));
   // Approximate the cylindrical lens and moving ice by a soft shadow
   // core plus a narrow refractive lobe around the projected silhouette.
   float across=dot(p.xz,normalize(vec2(L.z,-L.x)));
   float focus=1.+3.55*peak(across,.012+widths[i]*.074)*smoothstep(-.25,.54,-dot(p,L)+p.y*L.y);
   for(int j=0;j<6;j++){
    vec3 delta=iceCenters[j].xyz-p;
    float axial=dot(delta,L);
    float rr=length(delta-axial*L);
    float gate=iceCenters[j].w*smoothstep(-.04,.19,axial)*(1.-smoothstep(t,t+.24,axial));
    focus+=gate*(1.37*peak(rr-.24,.0014+widths[i]*.004)-.94*peak(rr,.032));
   }
   vec3 incident=radiance[i]*exp(-sigma*t*.86);
   localLight+=incident*(.18+1.04*pow(forward,4.))*max(.12,focus);
  }
  vec3 attenuation=exp(-sigma*stepLen);
  vec3 source=(orange*ml+r*sl+.019)*localLight;
  scatter+=beam*source*(1.-attenuation)/sigma;
  beam*=attenuation;
 }
 vec3 rear=.73*refracted+.22*env;

 for(int i=0;i<3;i++){
  float alignment=max(.0,dot(outRay,beams[i]));
  rear+=radiance[i]*pow(alignment,6.+14.*(1.-widths[i]))*1.55;
 }
 if(cut==2.){
  float soft=.5+.5*dot(radial(cupP),normalize(vec3(.65,.04,.76)));
  rear=mix(vec3(.24,.19,.18)+vec3(.63,.55,.49)*soft,rear,.24);
 }
 float redBottom=texture2D(concentration,vec2(.5,.02)).r*(1.-blend)+d*blend;
 vec3 baseFilter=exp(-(mAbs*citrus*.81+sAbs*redBottom)*(1.-baseFade));
 // Rear softbox imaged through the curved glass. Offset its footprint
 // along the incident beam; only light transmitted by the dye survives.
 vec3 pool=vec3(0.);
 for(int i=0;i<3;i++){
  vec3 L=beams[i];
  float back=smoothstep(.06,.97,dot(L,eye));
  float u=dot(outRay,L);
  float lens=peak(1.-u,.036+.12*widths[i]);
  float crossRay=dot(cupP.xz,normalize(vec2(L.z,-L.x)));
  float ribbon=peak(abs(crossRay)-.86*bore(y),.002+.013*widths[i]);
  float vertical=peak(y-ceiling+.38,.34+widths[i]);
  pool+=radiance[i]*back*((cut==2.?.32:1.)*lens*(.29+.82*vertical)+ribbon*.49);
  for(int j=0;j<6;j++){
   vec3 delta=iceCenters[j].xyz-.29*L-cupP;
   float b=dot(delta,eye);
   float radius=length(delta-eye*b);
   float halo=peak(radius-.21,.004+.009*widths[i]);
   pool+=radiance[i]*iceCenters[j].w*max(0.,dot(L,eye)+.35)*(.42*halo+.34*peak(radius,.08));
  }
 }
 vec3 c=beam*(rear+mix(mLight*.42,vec3(.38,.19,.08),sun)*citrus)*baseFilter+scatter+pool*sqrt(beam)*baseFilter;
 c*=1.-redBottom*.39*(1.-smoothstep(.01,.34,(y-vessel.x)/h));
 c+=sTint*.18*redBottom;
 // Soft shoulder keeps detail in strongly backlit regions.
 c=1.-exp(-c*1.34);c.r=min(1.,c.r*(1.+.098*citrus*sun));
 c+=.055*env*pow(abs(x),4.);
 if(surface){
  float fresnel=.022+.978*pow(1.-clamp(dot(wn,wo),0.,1.),5.);
  c=mix(c,sky(reflect(eye,wn)),.54*fresnel)+specularRig(wn,wo,.06)*.46;
 }
 c+=.54*sqrt(beam)*baseFilter*pool/(1.+pool)*vec3(.65,.77,.47);
 float wallDist=max(0.,bore(y)-length(cupP.xz));
 float rimWet=peak(wallDist,.00038)*peak(y-ceiling,.00083);
 c+=gold*peak(y-ceiling,.000041)*.18;
 c=mix(c,sky(reflect(-wo,wn)),.28*rimWet);
 c+=rimWet*specularRig(wn,wo,.032)*.27;
 c=shoulder(c);
 gl_FragColor=vec4(c,1.);`)
const liquid=mesh(new T.CylinderGeometry(.683,.683,1,192,1,true),fluid,glass,1)
shell.onBeforeRender=liquid.onBeforeRender=capture
const meniscus=ring(.677,.009,3.,rim,5)
// A triangulated free surface, displaced by the same field used for buoyancy.
const surface=mesh(new T.RingGeometry(.00001,.683,96,23).rotateX(-Math.PI/2),fluid,glass,1.5)
const vertices=surface.geometry.attributes.position
function freeSurface(h){
 surface.visible=h>0
 if(!surface.visible)return
 surface.position.y=cup.base+h
 const size=(cup.radius(surface.position.y)-.003)/.683
 surface.scale.set(size,1,size)
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i)
  const falloff=1-T.MathUtils.smoothstep(Math.hypot(x,z),.54,.683)
  vertices.setY(i,falloff*waves.height(x*size,z*size)*Math.min(1,h*9))
 }
 vertices.needsUpdate=true;surface.geometry.computeVertexNormals()
}
const iceMat=shader(`
 vec3 view=normalize(V);
 vec3 ripple=sin(localP.yzx*32.+sin(localP.zxy*18.))+.44*cos(localP.zxy*57.);
 n=normalize(n+.042*ripple);

 vec3 R=reflect(-view,n);
 
 // Trace a refracted ray in local ice coordinates to the opposite facets.
 vec3 eye=normalize(localP-localEye);
 vec3 face=normalize(localP-clamp(localP,vec3(-.20),vec3(.20)));
 if(shape>.5)face=shape<1.5?normalize(localP):normalize(cross(dFdx(localP),dFdy(localP)));
 vec3 ray=refract(eye,face,0.87);
 vec3 extent=(sign(ray)*.286-localP)/(ray+vec3(.000001));
 vec3 exitP=abs(localP+ray*min(extent.x,min(extent.y,extent.z)));
 if(shape>.5)exitP=abs(localP-ray*(2.*dot(localP,ray)));
 vec3 edgeD=max(exitP-.179,vec3(0.));
 float nearest=.151+.088*sqrt(max(0.,dot(edgeD,edgeD)-.01145)*100.)+.009*ripple.x+.005*ripple.z;

 float internal=peak(nearest-.218,.00034)+.45*peak(nearest-.241,.000061);
 float wet=smoothstep(-.02,.05,h+vessel.x-y);
 vec2 shift=(refract(-view,n,.765).xy*.046+vec2(exitP.x-.15,exitP.y-.13)*.047)*scale;
 vec3 behind=texture2D(screen,uv+shift).rgb;
 vec3 tint=texture2D(screen,uv).rgb;
 vec3 c=mix(behind,tint,.12)*(.98+.083*cos(8.*localP.y+localP.x));
 vec3 gleam=mix(vec3(.86,.96,1.),sqrt(tint)+.09,wet*.93);
 float dark=peak(nearest-.195,.0012)*.082+.093*peak(R.y+.86,.006);
 float spec=peak(R.x+.62,.006)*.43+peak(R.x-.78,.0013)*.54+peak(R.y-.67,.003)*.5;
 float glint=pow(max(0.,dot(n,normalize(vec3(-.51,.67,.52)))),76.);
 c=c*(1.-dark)+gleam*(.017+.059*internal+.18*sqrt(f)+spec*.31);
 c+=vec3(1.,.95,.79)*(glint*.45+.29*f+.055*peak(nearest-.274,.000026));
 vec3 reflected=sky((vec4(R,0.)*viewMatrix).xyz);
 c+=reflected*(.035+.39*f);
 float micro=fract(sin(dot(floor(localP*310.),vec3(83.7,193.33,7.13)))*9941.);
 // Clouded core and hairline fractures stay in ice space.
 vec3 grainP=localP+vec3(.008*ripple.z,.006*ripple.x,.003*ripple.y);
 float vein=dot(grainP,vec3(.71,-.42,.17))+.014*sin(31.*grainP.y+12.*grainP.z);
 float aa=max(.001,fwidth(vein));
 float hair=(1.-smoothstep(0.,aa+.001,abs(vein+.034)))*.001/aa;
 float cloud=peak(length(grainP.xy-vec2(.06,-.04)),.018);
 c=mix(c,gleam,.12*cloud+.19*hair*(.2+cloud));
 c+=gleam*max(0.,micro-.985)*3.;
 c+=gleam*.34*peak(R.y-.5,.0018)*peak(R.x+.47,.055);
 c=mix(c,tint,.19*wet);
 float line=peak(nearest-.227+.012*ripple.z,.00004);
 float flash=peak(R.y-.25,.0023)*smoothstep(.34,.925,abs(R.x));
 float underside=peak(R.y+.72,.018)*.067;
 c*=1.-underside;
 c+=vec3(1.,.86,.61)*(.125*line+.64*flash+.044*internal);
 c+=vec3(.98,.95,.84)*(.38*peak(n.x+.49,.007)*peak(n.y-.42,.024));

 float film=pow(clamp(1.-dot(n,view),0.,1.),.55);
 vec3 glintColor=mix(vec3(.98,.96,.91),vec3(1.,.88,.56),wet);
 c+=glintColor*(.42*peak(n.y-.54,.0013)*peak(n.x+.33,.062)+.51*peak(n.x-.53,.002)*peak(n.y-.15,.065));
 float fleck=peak(n.y-.57,.004)*peak(n.x-.185,.008)+peak(n.x+.63,.0018)*peak(n.y-.1,.054);
 c+=glintColor*(.075*peak(length(localP)-.295,.00085)+.64*fleck);
 c+=vec3(.94,.74,.41)*max(0.,micro-.996)*21.;
 c=mix(c,c*mix(vec3(1.),mTint,.38),.49*wet*smoothstep(.13,.8,juice));

 c+=specularRig(wn,wo,.011)*.62+irradiance(wn)*gleam*.044;gl_FragColor=vec4(shoulder(c),min(.98,.69+.35*film));`)
const cubes=Array.from({length:6},()=> {
 const geo=new RoundedBoxGeometry(.579,.579,.579,8,.084)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
 p.setXYZ(i,x+.014*Math.sin(16*y+8*z),y+.013*Math.cos(12*x-6*z),z+.012*Math.cos(9*y+7*x))
 }
 geo.computeVertexNormals()
 const m=mesh(geo,iceMat,glass,3);m.scale.setScalar(.877);m.onBeforeRender=capture;return m
})
// Separate convex interfaces on the exterior. Local +Z points away from glass.
const dewMat=shader(`
 vec3 baseN=radial(P-origin);
 if(dot(baseN,wo)<-.025)discard;
 vec3 incoming=-wo,waterRay=refract(incoming,wn,1./1.333);
 vec3 glassRay=bend(waterRay,baseN,1.333/1.51);
 vec3 dry=bend(incoming,baseN,1./1.51);
 vec2 shift=(viewMatrix*vec4(glassRay-dry,0.)).xy;
 float thickness=max(.0,length(cupP.xz)-bore(y)-vessel.w);
 vec3 through=texture2D(screen,clamp(uv+scale*shift*(.012+.83*thickness),.001,.999)).rgb;
 float mu=clamp(dot(wo,wn),0.,1.);
 float fresnel=.0204+.9796*pow(1.-mu,5.);
 vec3 colour=mix(through*(.67+.31*mu),sky(reflect(-wo,wn)),.05+.85*fresnel);
 vec3 rimLight=vec3(0.);
 for(int i=0;i<3;i++){
  vec3 L=beams[i];
  float side=dot(baseN,L);
  vec3 internal=bend(-L,baseN,.75);
  float opposite=dot(reflect(internal,baseN),wn);
  float caustic=peak(1.-opposite,.011+.035*widths[i]);
  rimLight+=radiance[i]*(.37*caustic*smoothstep(.18,.8,1.-mu)
   +.25*max(-side,0.)*peak(mu-.45,.044));
 }
 colour+=rimLight+1.7*specularRig(wn,wo,.019);
 gl_FragColor=vec4(colour,.94);`)
dewMat.vertexShader=dewMat.vertexShader.replace('localP=position;', 'localP=position; vec4 vertex=instanceMatrix*vec4(position,1.);')
 .replaceAll('Matrix*vec4(position,1.)','Matrix*vertex')
 .replace('vertex=instanceMatrix*vertex','vertex=instanceMatrix*vec4(position,1.)')
 .replace('N=normalMatrix*normal','N=normalMatrix*transpose(inverse(mat3(instanceMatrix)))*normal')
const dome=new T.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2)
dome.rotateX(Math.PI/2)
const coords=dome.attributes.position
for(let k=0;k<coords.count;k++){
 const u=coords.getX(k),v=coords.getY(k),z=coords.getZ(k)
 coords.setXYZ(k,u*(1-.105*v),v,z*(.97-.13*v))
}
dome.computeVertexNormals()
const caps=new T.InstancedMesh(dome,dewMat,360)
glass.add(caps);caps.renderOrder=6.5;caps.onBeforeRender=capture;caps.frustumCulled=false;caps.count=0
const pose=new T.Object3D()
function placeCaps(){
 let count=0
 for(const b of dew.beads){
  const a=b.x/.72-Math.PI,r=b.r*1.18
  const y=cup.base+cup.depth*b.y/3.465,R=cup.radius(y)+cup.wall
  pose.position.set(R*Math.cos(a),y,R*Math.sin(a))
  pose.rotation.set(Math.atan(cup.slope),Math.PI/2-a,.16*Math.sin(b.phase),'YXZ')
  pose.scale.set(r,r*(1.04+.16*Math.sin(b.phase)+.72*b.v),r*(.45+.13*Math.cos(b.phase)))
  pose.updateMatrix();caps.setMatrixAt(count++,pose.matrix)
 }
 caps.count=count;caps.visible=count>0;caps.instanceMatrix.needsUpdate=true
}
const fizz=shader(`
 // Trace the chord through a gas sphere, then refract back into the drink.
 vec3 eye=-normalize(V);
 float mu=clamp(dot(-eye,n),0.,1.);
 float depth=max(0.,sqrt(max(0.,bore(y)*bore(y)-dot(cupP.xz,cupP.xz)+towards*towards))-towards);
 vec3 tint=texture2D(screen,uv).rgb;
 vec3 inGas=refract(eye,n,1.344);
 vec3 outRay=reflect(eye,n);
 float reflection=1.;
 if(dot(inGas,inGas)>.001){
  vec3 exitN=normalize(n-2.*dot(n,inGas)*inGas);
  outRay=bend(inGas,-exitN,1./1.344);
  float ct=abs(dot(n,inGas));
  float rs=(1.344*mu-ct)/(1.344*mu+ct);
  float rp=(mu-1.344*ct)/(mu+1.344*ct);
  reflection=.5*(rs*rs+rp*rp);
 }
 vec3 lens=texture2D(screen,clamp(uv+scale*(outRay.xy-eye.xy)*.013,.001,.999)).rgb;
 vec3 R=reflect(-wo,wn);
 vec3 gas=mix(lens,tint*.42+sky(R)*(.065+.25*tint),reflection);
 vec3 shine=1.26*specularRig(wn,wo,.037);
 for(int i=0;i<3;i++){
  float align=dot(R,beams[i]);
  float arc=peak(mu-.645,.012)*smoothstep(-.2,.94,align);
  float back=peak(1.-dot(outRay,(viewMatrix*vec4(beams[i],0.)).xyz),.024);
  shine+=radiance[i]*(arc*.82+back*.41);
 }
 vec3 attenuation=exp(-depth*(vec3(.48)+juice*.38*mAbs+red*sAbs));
 gas+=shine*sqrt(.16+tint);
 gl_FragColor=vec4(mix(tint,gas,attenuation),.9);`)
const pearl=new T.SphereGeometry(1,20,14)
const bubbles=Array.from({length:86},()=>{
 const b=mesh(pearl,fizz,glass,4);b.onBeforeRender=capture;return b
})
const gas=carbonation(bubbles,cubes,waves)
const lime=new T.Group,mint=new T.Group
// The notch roof rests exactly on the crest of the lip, at all azimuths.
lime.position.set(-.703,3.464+.017+.076,0)
lime.rotation.y=.32
lime.position.applyAxisAngle(new T.Vector3(0,1,0),lime.rotation.y)
mint.position.set(.52,3.47,.22);mint.rotation.z=-.18
const modelReady=new GLTFLoader().parseAsync(fruit.buffer,'').then(({scene:model})=>{
 const wheel=model.getObjectByName('Lime'),sprig=model.getObjectByName('Mint')
 wheel.traverse(obj=>{
  if(!obj.isMesh)return
  for(const m of [obj.material].flat()){
   const flesh=m.map.image.width>1024
   m.emissiveMap=m.map;m.emissive.setHex(0xffffff);m.emissiveIntensity=flesh?.21:.08;m.color.setRGB(.48,.54,.1)
   m.bumpMap=m.map;m.bumpScale=flesh?.001:.002
   m.roughness=flesh?.32:.5;m.envMapIntensity=.22
  }
 })
 sprig.traverse(o=>{if(o.isMesh&&o.material.map){
  const m=o.material;m.emissiveMap=m.map;m.emissive.setHex(0xffffff);m.color.setRGB(.66,.91,.43);m.emissiveIntensity=.09
 }})
 for(const o of [wheel,sprig])o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});lime.add(wheel);mint.add(sprig)
})
const slate=shader(`
 vec2 p=P.xz;
 float grain=fract(sin(dot(floor(p*vec2(113.,226.)),vec2(27.44,35.13)))*4358.12);
 float v=peak(p.x+.55,.025)+peak(p.x-.37,.017);
 vec3 col=mix(vec3(.175,.208,.222),vec3(.44,.268,.174),peak(p.x+3.,3.));
 vec3 stoneDiffuse=col;col*=.45;
 p-=origin.xz;
 // Trace each incident beam through the cylindrical drink to the stone.
 for(int i=0;i<3;i++){
  vec3 L=beams[i];
  vec2 axis=normalize(L.xz);
  float along=-dot(p,axis),crossing=abs(dot(p,vec2(-axis.y,axis.x)));
  float slope=L.y/length(L.xz),height=along*slope;
  float pen=.018+widths[i]*.17*max(0.,along);
  float shadow=hasCup*(1.-smoothstep(bore(height)*1.068-pen,bore(height)*1.068+pen,crossing))*smoothstep(-.12,.3,along)*(1.-smoothstep(brim-pen,brim+pen,height));
  float inside=(1.-smoothstep(vessel.x+h-pen,vessel.x+h+pen,height))*smoothstep(vessel.x-pen,vessel.x+pen,height);
  float syrup=red*min(1.,3.*(1.-height/max(.3,h)));
  vec3 tint=mix(vec3(.86,.94,1.),mTint,juice);
  tint=mix(tint,sTint,clamp(syrup*9.,0.,1.));
  vec3 through=mix(vec3(.76),tint*.33,inside);
  vec3 direct=stoneDiffuse*.54+vec3(.052,.058,.065);
  col+=direct*radiance[i]*L.y*mix(vec3(1.),through,shadow);
  float focus=peak(crossing-.07,.018+pen*.31)*peak(along-1.28,.44+pen);
  col+=radiance[i]*mix(vec3(.94),tint,inside)*focus*shadow*.46/(.6+widths[i]);
 }
 col+=.16*specularRig(wn,wo,.13);
 col*=.64+texture2D(rock,P.xz*.16+.37).rgb*1.65;col+=(grain-.5)*(.036+.041*v);
 float baseR=cut==2.?.824:1.068*(vessel.y+vessel.w);
 float dist=length(p);
 col*=1.-hasCup*(.62*peak(dist,baseR*baseR*.78)+.17*peak(dist-baseR,.003));
 vec2 sideDir=p/max(.001,dist);
 vec3 edgeLight=vec3(0.);
 for(int k=0;k<3;k++){
  float grazing=dot(sideDir,beams[k].xz);
  edgeLight+=radiance[k]*(.04+.48*peak(grazing+.64,.074))/(1.+widths[k]);
 }
 col+=hasCup*edgeLight*(.38*peak(dist-baseR,.00052)+.12*peak(dist-baseR-.018,.013));
 gl_FragColor=vec4(col,1.-smoothstep(5.3,5.68,-dot(P.xz,normalize(cameraPosition.xz))));`)
const table=mesh(new T.PlaneGeometry(80,50),slate,scene,-1)
table.rotation.x=-Math.PI/2;table.position.y=-.075;
const receiver=mesh(table.geometry,new T.ShadowMaterial({opacity:.23,depthWrite:false}),scene,-.5);receiver.rotation.copy(table.rotation);receiver.position.y=-.074;receiver.receiveShadow=true
let savedRecipe=null
const defaults=[45,120,15,4,0,0],units=[' ml',' ml',' ml',' 块','%','°']
const inputs=['龙舌兰酒','橙汁','石榴糖浆','冰块','混合程度','装饰方位'].map((name,i)=>{
 const label=document.createElement('label')
 label.innerHTML=name+'<output></output><input type=range min="'+(i===5?-180:0)+'" max="'+[264,264,264,6,100,180][i]+'" step="'+['any','any','any',1,'any',1][i]+'">'
 $(i<3?'#recipe':'#extras').append(label)
 let el=label.lastChild;el.value=defaults[i];el.oninput=()=>{if(i<4)bench.adjust(i);if(i===4)stop();if(i<5)displayMode(false);update()};return el
})
const garnish=new T.Group;glass.add(garnish);garnish.add(lime,mint)
let showcase=true
function displayMode(use){
 showcase=use
 $('#mode').setAttribute('aria-pressed',String(use))
 $('#mode').textContent=use?'▶　开启物理':'Ⅱ　成品展示'
 if(use){
  stop();U.speed.value=0
  // Only recompose the signature drink. Other recipes keep their resting poses.
  if(cup.id===0&&count===4&&U.h.value>2.6){sim?.clear()}
  else if(sim){
   for(let i=0;i<50;i++)sim.advance(.08,count,U.h.value,0)
   waves.reset()
  }
 }
}
$('#mode').onclick=()=>displayMode(!showcase)
let sim;let count=4,zoom=1,pitch=.133
function update(){
 const [a,b,c,n,m,r]=inputs.map((el,i)=>{el.previousSibling.textContent=(+Number(el.value).toFixed(1))+units[i];return +el.value})
 const total=a+b+c
 $('#sum').textContent=(+total.toFixed(1))+' ml'
 count=n;U.red.value=c/Math.max(total,1);U.juice.value=b/Math.max(1,a+b);U.blend.value=m/100
 const h=cup.level(total+Math.min(n*17,total*1.2))
 U.h.value=h
 const top=cup.radius(cup.base+h)-.003
 meniscus.visible=liquid.visible=!!total;meniscus.position.y=cup.base+h
 meniscus.scale.setScalar(top/.683)
 liquid.position.y=cup.base+h/2;liquid.scale.y=Math.max(h,.00001)
 const pos=liquid.geometry.attributes.position,normal=liquid.geometry.attributes.normal
 for(let i=0;i<pos.count;i++){
  const a=(i%193)*Math.PI/96,r=pos.getY(i)>0?top:cup.r0-.003
  pos.setXYZ(i,r*Math.sin(a),pos.getY(i),r*Math.cos(a))
  normal.setXYZ(i,Math.sin(a),-cup.slope*h,Math.cos(a))
 }
 pos.needsUpdate=normal.needsUpdate=true;liquid.geometry.computeBoundingSphere()
 garnish.rotation.y=r*Math.PI/180;mixing.apply()
}
for(const [id,obj] of [['#lime',lime],['#mint',mint]])$(id).onclick=()=>$(id).setAttribute('aria-pressed',obj.visible=!obj.visible)
function stop(){U.speed.value=0}
let yawTarget=0,pitchTarget=.133,zoomTarget=1
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
$('#view').onclick=()=>{glass.rotation.y=yawTarget=0;zoom=zoomTarget=1;pitch=pitchTarget=.133}
$('#reset').onclick=()=>{mixing.clear();dew.reset(+room.value);gas.reset();U.speed.value=0;inputs.forEach((el,i)=>{el.value=defaults[i];if(i<3)mixing.adjust(i,defaults[i])});if(savedRecipe)mixing.restore(savedRecipe.parts);['#lime','#mint'].forEach((id,i)=>{if(($(id).getAttribute('aria-pressed')==='true')!==(!savedRecipe||savedRecipe.trim[i]!=null))$(id).click()});$('#view').click();update();displayMode(true)}
let drag
canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{if(!drag)return;yawTarget+=(e.clientX-drag[0])*.011;pitchTarget=T.MathUtils.clamp(pitchTarget+(e.clientY-drag[1])*.005,.025,.85);drag=[e.clientX,e.clientY]}
canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>{e.preventDefault();zoomTarget=T.MathUtils.clamp(zoomTarget*Math.exp(T.MathUtils.clamp(e.deltaY*(e.deltaMode===1?16:1),-250,250)*.001),review?.94:.58,1.4)}
const mobileGPU=matchMedia("(pointer:coarse)").matches
const cap=mobileGPU?900000:1900000
let budget=cap,elapsed=0,samples=0
function resize(width=stage.clientWidth,height=stage.clientHeight,ratio=Math.min(devicePixelRatio,1.25,Math.sqrt(budget/Math.max(1,width*height)))){
 camera.aspect=width/height;camera.updateProjectionMatrix()
 renderer.setPixelRatio(ratio);renderer.setSize(width,height,false)
 renderer.getDrawingBufferSize(U.size.value); U.screen.value?.dispose();U.screen.value=new T.FramebufferTexture(canvas.width,canvas.height);U.screen.value.minFilter=U.screen.value.magFilter=T.LinearFilter
}
new ResizeObserver(()=>resize()).observe(stage)
$('#photo').onclick=()=>{
 if(!sim)return
 const saved=camera.position.clone()
 try{
  resize(1600,1600,1)
  const d=(cup.id===1?12.8:16.9)*zoom
  const center=cup.id===1?1.33:1.97;camera.position.set(0,center+d*Math.sin(pitch),d*Math.cos(pitch))
  camera.lookAt(0,center,0)
  renderer.render(scene,camera)
  canvas.toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a');a.download=(bench.signature||$('h1+p').textContent).replace(/[\\/:*?"<>|]/g,'-').replaceAll(' ','-')+'.png';a.href=URL.createObjectURL(blob)
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  })
 }finally{
  resize();camera.position.copy(saved);camera.lookAt(0,1.97,0);renderer.render(scene,camera)
 }
}
const climate=(name,unit,min,max,value)=>{
 const label=document.createElement('label')
 label.innerHTML=name+'<output></output><input type="range" min="'+min+'" max="'+max+'" value="'+value+'">'
 $('#climate').append(label)
 const slider=label.lastChild
 slider.oninput=()=>slider.previousSibling.textContent=slider.value+unit
 slider.oninput();return slider
}
const room=climate('室温',' °C',16,34,24),humidity=climate('相对湿度','%',20,95,65)
const mixing=batch(U,inputs,$('#batch'))
let film,review=false
const cinema=backdrop.material.uniforms.cinema.value
function present(title,custom,{rows,total}){
 glass.position.set(0,0,0)
 const list=$('#filmRows')
 list.replaceChildren(...rows.map(([name,amount])=>{
  const row=document.createElement('li'),qty=document.createElement('span')
  qty.textContent=amount;row.append(name,qty);return row
 }))
 $('#filmTotal').textContent=total
 list.classList.toggle('long',rows.length>10)

 const entry={...bench.snapshot(),title}
 showTaste($('#filmRating'),entry.rating)
 if(!archive(entry))$('#filmRating').append('本地存储不可用')
 const card=$('#credit')
 $('#filmName').textContent=title
 $('#filmKind').textContent=custom?'HOUSE SIGNATURE':'CLASSIC COCKTAIL'
 card.style.setProperty('--letters',Math.max(4,Array.from(title).length))

 document.activeElement?.blur()
 film={start:null,still:matchMedia('(prefers-reduced-motion: reduce)').matches}
 document.body.classList.add('film')
 resize()
}
let lastShot
$('#lastShot').onclick=()=>{
 if(!lastShot)return
 const a=document.createElement('a');a.href=lastShot.url;a.download=lastShot.title+'.png';a.click()
}
function leaveFilm(){
 if(!film)return
 const title=$('#filmName').textContent.replace(/[\\/:*?"<>|]/g,'-')
 canvas.toBlob(b=>{
  if(!b)return
  if(lastShot)URL.revokeObjectURL(lastShot.url)
  lastShot={title,url:URL.createObjectURL(b)}
  $('#lastShot').hidden=false
 })
 film=null
 cinema.set(0,0)
 aimLights()
 document.body.classList.remove('film')
 document.body.classList.add('fold')
 $('#fold').setAttribute('aria-expanded','false');$('#fold').title='拉开控制抽屉'
 review=true;document.body.classList.add('review')
 $('#hint').hidden=false;$('#hint').textContent=navigator.maxTouchPoints?'单指旋转 · 双指缩放 · 按铃清台':'拖动旋转 · 滚轮缩放 · 再按铃清台'
 resize()
}
function finishReview(){
 if(!review)return
 review=false;document.body.classList.remove('review')
 savedRecipe=null;releaseMenu?.()
 cupboard.clear(false);bench.nextRound()
 $('#barTab').click();gas.reset();waves.reset();U.speed.value=0
 $('h1').textContent='自由调配';$('h1+p').textContent='House Blend'
 $('aside>small').textContent='VESPER　/　NEXT ROUND'
 $('#hint').textContent='吧台已收好 · 翻开酒单或转身开始下一杯'
 resize()
}
function frameFilm(ms){
 film.start??=ms
 const t=film.still?1:T.MathUtils.clamp((ms-film.start)/16000,0,1)
 const ease=(a,b)=>T.MathUtils.smootherstep(t,a,b)
 const orbit=ease(.055,.98),yaw=orbit*Math.PI*2
 const lift=Math.sin(Math.PI*orbit),sweep=Math.sin(yaw*1.5)*lift
 const tilt=.239-.146*ease(0,.31)+.216*lift+.04*ease(.7,1)
 const portrait=camera.aspect<=1.16
 const focus=2.22-(cup.id===1?.69:.22)*ease(0,.32)-(portrait?.63:0)
 const approach=(22.5-(cup.id===1?9.8:5.78)*ease(0,.38)+.55*lift)*Math.max(portrait?1.39:1,.74/camera.aspect)
 const halfHeight=Math.max(focus+.12,cup.lip+.89-focus)*1.08
 const halfWidth=(cup.r1+cup.wall+.46)*1.068
 const distance=Math.max(approach,(portrait?1:1.04)*halfHeight/.149,halfWidth/(.149*camera.aspect*(portrait?.84:.41)))
 const radius=distance*Math.cos(tilt)
 camera.position.set(radius*Math.sin(yaw),focus+distance*Math.sin(tilt),radius*Math.cos(yaw))
 camera.lookAt(0,focus,0)
 cinema.set(.72+.28*lift,yaw)
 aimLights(yaw,sweep,ease(0,.22)*(1-ease(.82,1)))
}
for(const type of ['pointerdown','keydown','wheel','contextmenu']){
 window.addEventListener(type,e=>{
  if(!film)return
  e.preventDefault();e.stopImmediatePropagation()
  if(type==='pointerdown'||type==='keydown'&&['Escape',' ','Enter'].includes(e.key))leaveFilm()
 },{capture:true,passive:false})
}
worktop(canvas,camera,glass,()=>(cup.r1+cup.wall)*1.068,()=>!!sim&&!review&&!film&&!cupboard?.opened&&bench.canOpen())
const bench=bar({present,mixing,resetDew:()=>dew.reset(+room.value),cubes,plume,scene,canvas,camera,stage,inputs,glass,sim:()=>sim,waves,update,displayMode,ready:()=>!!sim,stop,h:()=>U.h.value,view:()=>{$('#view').click();gas.reset()}})
const deck=turntable(scene,camera,canvas,player,bench.canOpen)
const chooseWare=glassware({lip,foot,heel,puck,lime,mint,changed(){gas.reset();dew.reset(+room.value);update()},glass,shell,wall,ring,cubes,sim:()=>sim,uniforms:U})
$('#barTab').addEventListener('click',()=>{
 if(prep.cup>=0)chooseWare(prep.cup,prep.kind)
})
let station,releaseMenu
let prev=0,cupboard
Promise.all([physics(cubes,waves,impact),modelReady]).then(([engine])=>{
 sim=engine;bench.bind([lime,mint])
 let assets
 const dress=library(lime,mint,a=>assets=a)
 const swap=menu((rows,ml,trim,ids,action,record)=>{
  const only=action==='trimOnly'||action==='cabinet'
  if(!only){if(record)chooseWare(record.cup??0,record.iceStyle??0);savedRecipe=record;bench.loadPlan(record);$('#barTab').click();bench.reset();defaults.splice(3,3,record?.ice??4,record?.blend??0,record?.angle??0)}
  dress(ids)
  bench.bind([lime,mint])
  bench.stock(rows,ml,trim)
  if(!only)bench.setMode(!!record||$('h1').textContent!=='自由调配')
  if(action!=='cabinet')bench.configure([...rows.map((row,i)=>shelf[i].indexOf(row)),0,0,...ids,0],only)
  mixing.select(rows);palette(rows);mixing.apply()
  for(let i=0;i<3;i++){
   defaults[i]=ml[i]
   inputs[i].parentNode.firstChild.nodeValue=rows[i][0]
  }
  $('#lime').textContent=trim[0][0];$('#mint').textContent=trim[1][0]
  if(action==='preview'){$('#drinkTab').click();$('#reset').click()}
  if(action!=='cabinet')cupboard?.clear(only)
  if(action==='make'){
   const parts=record?.parts||rows.map((row,i)=>({i,id:shelf[i].indexOf(row),ml:ml[i]}))
   if(record)cupboard.prepare(parts,defaults[3],record.trim,defaults[4]>0)
   cupboard.order($('h1').textContent,parts,defaults[3],record?.trim||ids,defaults[4]>0,record)
   cupboard.open()
   if(record)inputs[5].value=record.angle
  }
  if(!only)window.scrollTo(0,0)
 },bench)
 cupboard=cabinet({chooseWare,bench,canvas,camera,room:scene,studio,assets,tools:bench.targets,current:bench.current,counts:bench.counts,ready:bench.canOpen,choose:(i,id,take)=>bench.choose(i,id,take,swap)})
 releaseMenu=swap.release
 station=service(scene,camera,canvas,bench)
 bench.connect(cupboard);$('#shelf').disabled=false
 $('#photo').disabled=false;stage.dataset.engine='rapier'
}).catch(e=>{console.error(e);$('footer').textContent='物理引擎加载失败，请刷新'})

renderer.setAnimationLoop(ms=>{
 if(mobileGPU&&innerHeight>innerWidth&&innerWidth<760){prev=ms;return}
 const dt=Math.min(.08,(ms-prev)*.001);prev=ms;let t=ms*.001

 const follow=reduced.matches?1:1-Math.exp(-dt*32)
 glass.rotation.y+=(yawTarget-glass.rotation.y)*follow
 pitch+=(pitchTarget-pitch)*follow
 zoom+=(zoomTarget-zoom)*(reduced.matches?1:1-Math.exp(-dt*16))
 if(prep.cup<0||!bench.active())glass.position.set(0,0,0)
 if(sim)bench.tick(dt,t);U.time.value=t;U.speed.value=T.MathUtils.damp(U.speed.value,bench.speed,5,dt)

 let h=U.h.value
 if(!sim)return
 mixing.step(dt,U.speed.value)
 plume.advance(dt,U.speed.value,U.h.value)
 dye.advance(dt,U.red.value,U.blend.value,U.speed.value)
 sim.advance(showcase?0:dt,count,h,U.speed.value)
 glass.updateMatrix();U.turn.value=glass.rotation.y
 cubes.forEach((cube,i)=>{
  const p=cube.position
  U.iceCenters.value[i].set(p.x,p.y,p.z,0).applyMatrix4(glass.matrix);U.iceCenters.value[i].sub(new T.Vector4(glass.position.x,0,glass.position.z,0)).multiplyScalar(1/1.068);U.iceCenters.value[i].y=p.y;U.iceCenters.value[i].w=cube.visible?1:0
 })
 dew.advance(dt,h,inputs.slice(0,3).reduce((a,e)=>a+ +e.value,0),cubes.filter(m=>m.visible).map(m=>m.position),U.speed.value,+room.value,+humidity.value,(angle,ml)=>{
  if(bench.active())bench.drip(angle-glass.rotation.y,ml)
 })
 const ds=dew.stats,reading='露点 '+ds.dew.toFixed(1)+' °C · 最低壁温 '+ds.low.toFixed(1)+' °C'
 if($('#thermal').textContent!==reading)$('#thermal').textContent=reading
 stage.dataset.dew=ds.drops;stage.dataset.runs=ds.runs
 freeSurface(h)
 placeCaps()
 gas.advance(dt,h,U.speed.value)
 const work=backdrop.material.uniforms.work
 work.value=T.MathUtils.damp(work.value,bench.active()?1:0,7,dt)
 if(Math.abs(work.value-(bench.active()?1:0))<.002)work.value=bench.active()?1:0
 let d=T.MathUtils.lerp((cup.id===1?12.9:16.9)*zoom*Math.max(1,.54/camera.aspect),22.5*zoom*Math.max(1,.96/camera.aspect),work.value)
 if(review)d=Math.max(d,cup.id===1?11.8:15.9)
 const focus=(cup.id===1?1.33:1.97)+(cup.id===1?.16:.25)*work.value,tilt=pitch+.106*work.value;camera.position.set(0,focus+d*Math.sin(tilt),d*Math.cos(tilt));camera.lookAt(0,focus,0)
 cupboard?.tick(dt,bench.active())
 glass.visible=prep.cup>=0||!bench.active()
 U.hasCup.value=Number(glass.visible)
 deck(dt,bench.active()&&!cupboard?.opened&&!film&&!review)
 station?.(ms*.001,review||bench.active()&&!cupboard?.opened&&!film,review?finishReview:null)
 if(film)frameFilm(ms)
 // Adjust only after sustained load; still image exports use explicit dimensions.
 if(!document.hidden&&!film&&dt>0){
  elapsed+=dt;samples++
  if(samples>=60&&elapsed>2){
   const avg=elapsed/samples,next=avg>.033?Math.max(mobileGPU?310000:820000,budget*.78):avg<.019?Math.min(cap,budget*1.14):budget
   if(next!==budget){budget=next;if(canvas.width*canvas.height>budget||next>canvas.width*canvas.height&&renderer.getPixelRatio()<Math.min(devicePixelRatio,1.25))resize()}
   samples=elapsed=0
  }
 }
 if(U.screen.value)renderer.render(scene,camera)

})










