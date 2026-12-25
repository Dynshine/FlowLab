import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
type P=[number,number,number]
export type Operating={phase:number,opening:number,rough:boolean,flow:number}
const V=(p:P)=>new T.Vector3(...p), pi=Math.PI
export function createRig(container:HTMLElement,id:number,act:(part:string)=>void,position:(p:Record<string,P>)=>void) {
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,3,-3,.1,90)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
 renderer.setClearColor(0,0)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=true
 const canvas=renderer.domElement
 container.appendChild(canvas)
 const controls=new OrbitControls(cam,canvas)
 controls.enablePan=false;controls.minZoom=.65;controls.maxZoom=3.3;controls.maxPolarAngle=pi*.492;controls.minPolarAngle=.16
 controls.rotateSpeed=.66;controls.zoomSpeed=.8
 const main=new T.Group();scene.add(main)
 let width=1,height=1,dirty=true,ended=false,frame=0,last=0,op:Operating={phase:0,opening:0,rough:false,flow:0}
 const disposables:{dispose:()=>void}[]=[]
 function material(col:number,metal=.15,rough=.39){
  return new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough})
 }
 // Large luminous panels on a seamless grey cyclorama give brushed metal its reflections.
 const envScene=new T.Scene()
 envScene.background=new T.Color(0x77859a)
 const panel=(p:P,sz:number[],h:number)=>{
  const plane=new T.Mesh(new T.PlaneGeometry(sz[0],sz[1]),new T.MeshBasicMaterial({color:new T.Color(h,h,h)}))
  plane.position.set(...p);plane.lookAt(0,0,0);envScene.add(plane);disposables.push(plane.geometry,plane.material)
 }
 panel([0,8,1],[23,9],3.8);panel([0,1,10],[26,3],2.5);panel([0,-5,4],[20,5],.11)
 panel([-9,2,0],[12,12],2.4);panel([8,0,-1],[8,16],.35);panel([0,3,-9],[26,4],5)
 const gen=new T.PMREMGenerator(renderer),env=gen.fromScene(envScene,.035,.1,50)
 scene.environment=env.texture;scene.environmentIntensity=.77;gen.dispose();disposables.push(env)
 scene.add(new T.HemisphereLight(0xf6faff,0x7e97b3,1.03))
 const sun=new T.DirectionalLight(0xfff9ef,2.15);sun.position.set(-4,10,6);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.1,far:30})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.016;sun.shadow.bias=-.00028;sun.shadow.radius=3
 scene.add(sun)
 const blue=material(0x135acb,.38,.28),navy=material(0x163458,.55),rubber=material(0x192b3e,.23),silver=material(0xcad5e0,.87,.23),dark=material(0x64798b,.83,.28)
 const white=material(0xf3f8ff,.08),alum=material(0xb7c5d1,.62),cyan=material(0x0b87e6,.22),red=material(0xd93921,.28),ochre=material(0xf4a216,.38),black=material(0x0e2134)
 const green=material(0x009c78),gold=material(0xdd9e46,.62),rail=material(0x3b546f,.76)
 const mglass=new T.MeshPhysicalMaterial({color:0xcafaff,transparent:true,opacity:.18,roughness:.14,metalness:.05,side:T.DoubleSide,depthWrite:false})
 const liquid=new T.MeshPhysicalMaterial({color:0x09a5d8,transparent:true,opacity:.69,roughness:.19,metalness:.05,side:T.DoubleSide,depthWrite:false})
 const lightWater=material(0x44d5ee,.17,.16)
 const meshes=new Set<T.Material>(),geos=new Set<T.BufferGeometry>()
 const clickable:T.Object3D[]=[]
 function add(geo:T.BufferGeometry,m:T.Material,p:P,group:T.Object3D=main){
  const mesh=new T.Mesh(geo,m);mesh.position.set(...p);mesh.castShadow=!m.transparent;mesh.receiveShadow=true;group.add(mesh)
  meshes.add(m);geos.add(geo);return mesh
 }
 function block(p:P,d:P,m:T.Material,r=0,g=main){return add(r?new RoundedBoxGeometry(...d,2,r):new T.BoxGeometry(...d),m,p,g)}
 function cyl(a:P,b:P,r:number,m:T.Material,g=main,seg=28,r2=r){
  const v=V(b).sub(V(a)),mesh=add(new T.CylinderGeometry(r2,r,v.length(),seg),m,V(a).addScaledVector(v,.5).toArray(),g)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return mesh
 }
 function y(x:number,y:number,z:number,r:number,h:number,m:T.Material,g=main,seg=40){return cyl([x,y-h/2,z],[x,y+h/2,z],r,m,g,seg)}
 function x(x:number,y:number,z:number,r:number,w:number,m:T.Material,g=main){return cyl([x-w/2,y,z],[x+w/2,y,z],r,m,g)}
 function z(x:number,y:number,z:number,r:number,l:number,m:T.Material,g=main){return cyl([x,y,z-l/2],[x,y,z+l/2],r,m,g)}
 function ring(p:P,r:number,w:number,m:T.Material,axis='y',group=main){
  const t=add(new T.TorusGeometry(r,w,10,52),m,p,group);if(axis==='y')t.rotation.x=pi/2;if(axis==='x')t.rotation.y=pi/2;return t
 }
 function tube(pts:P[],r:number,m:T.Material,bend=.22,g=main){
  const c=new T.CurvePath<T.Vector3>();let p=V(pts[0])
  for(let j=1;j<pts.length-1;j++){
   const mid=V(pts[j]),next=V(pts[j+1]),d=Math.min(bend,mid.distanceTo(p)*.75,mid.distanceTo(next)*.45)
   const a=mid.clone().lerp(p,d/mid.distanceTo(p)),b=mid.clone().lerp(next,d/mid.distanceTo(next))
   c.add(new T.LineCurve3(p,a));c.add(new T.QuadraticBezierCurve3(a,mid,b));p=b
  }
  c.add(new T.LineCurve3(p,V(pts[pts.length-1])))
  return add(new T.TubeGeometry(c,Math.max(16,pts.length*12),r,20),m,[0,0,0],g)
 }
 function painted(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const ctx=cv.getContext('2d')!;paint(ctx)
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;disposables.push(tex);return tex
 }
 function plate(p:P,w:number,h:number,txt:string,bg='#123866',ink='#ffffff',size=68,group=main){
  const tex=painted(512,128,ctx=>{ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=ink;ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,256,67,492)})
  return add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),p,group)
 }
 function setPart(g:T.Group,name:string){g.userData.action=name;clickable.push(g);main.add(g);return g}
 function flange(cx:number,cy:number,cz:number,r=.245,m=blue,g=main){
  for(let i of [-1,1])x(cx+i*.053,cy,cz,r,.089,m,g)
  x(cx,cy,cz,r*.91,.033,rubber,g)
  for(let j=0;j<8;j++){
   const a=j*pi/4
   cyl([cx-.124,cy+Math.sin(a)*r*.78,cz+Math.cos(a)*r*.78],[cx+.124,cy+Math.sin(a)*r*.78,cz+Math.cos(a)*r*.78],.028,silver,g,6)
  }
 }
 // Shadow plane and soft contact shadows for the rack, feet and reservoir.
 const floor=add(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.15,color:0x48658a}),[0,-.02,0]);floor.rotation.x=-pi/2
 const grid=new T.GridHelper(55,55,0xb2c9e1,0xb2c9e1)
 grid.material.transparent=true;grid.material.opacity=.20;grid.position.y=-.04;scene.add(grid);disposables.push(grid.geometry,grid.material)
 const shadow=painted(128,128,c=>{const grad=c.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#183354aa');grad.addColorStop(.62,'#21385e55');grad.addColorStop(1,'#31435b00');c.fillStyle=grad;c.fillRect(0,0,128,128)})
 function shade(a:number,b:number,w:number,d:number,opacity:number){
  const sh=add(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity}),[a,0,b]);sh.rotation.x=-pi/2
 }
 shade(0,0,14,4.9,.32)
 for(const i of [-4.35,-1.72,1.72,4.35]){
  for(const k of [-1.09,1.09]){y(i,.09,k,.165,.16,rubber);y(i,.19,k,.088,.17,silver);shade(i,k,1,.65,.66)}
  block([i,.323,0],[.14,.19,2.55],rail,.015)
 }
 for(const k of [-1.24,1.24]){
  block([0,.357,k],[9.65,.235,.13],rail,.022)
  block([0,.46,k],[9.65,.035,.157],alum,.009)
  for(let i of [-4.61,-3.35,-1.72,0,1.72,3.15,4.61])z(i,.36,k+Math.sign(k)*.072,.043,.03,silver)
 }
 block([0,.445,0],[9.54,.08,2.39],alum)
 for(const i of [-2.31,1.79,4.18]){
  block([i,2.11,-.87],[.13,3.25,.13],rail,.014)
  block([i,.53,-.87],[.35,.09,.38],dark,.02)
  block([i,3.675,-.42],[.15,.13,1.04],alum)
  y(i,3.778,.04,.115,.14,dark)
  cyl([i,3.04,-.86],[i,3.63,-.08],.042,alum)
 }
 block([.93,1.79,-.87],[6.7,.11,.11],rail)
 // Acrylic tank with true cylindrical walls, graduations, fill cap and return downcomer.
 const tx=-3.62,tz=0
 const tank=setPart(new T.Group(),'tank')
 for(const dx of [-.65,.65])for(const dz of [-.5,.5])y(tx+dx,.65,dz,.094,.35,dark,tank)
 y(tx,.87,0,1.074,.18,silver,tank);y(tx,1.99,tz,1,2.12,mglass,tank,80)
 y(tx,1.677,tz,.984,1.46,liquid,tank,80)
 const surface=y(tx,2.405,0,.985,.017,lightWater,tank,72)
 for(const h of [1,3.04]){ring([tx,h,0],1.004,.046,dark,'y',tank);y(tx,h,tz,1.02,.096,silver,tank)}
 for(const h of [1.32,2.74])ring([tx,h,0],1.004,.024,silver,'y',tank)
 for(let n=0;n<4;n++){let a=n*pi/2+.3;y(tx+Math.cos(a)*1.008,2,tz+Math.sin(a)*1.008,.027,2.14,alum,tank)}
 for(let j=0;j<16;j++)block([tx-.25,1.19+j*.103,1.006],[j%5===0?.23:.115,.018,.021],white,0,tank)
 y(tx,3.133,0,1.067,.123,alum,tank);y(tx,3.237,0,.95,.1,silver,tank)
 y(tx-.54,3.34,.3,.144,.15,navy,tank)
 plate([tx+.28,1.93,1.019],.78,.225,'TANK  01','#1563a8','#ffffff',67,tank)
 // Centrifugal pump casing and ribbed induction motor.
 const motor=setPart(new T.Group(),'pump'),py=1.26,pz=.665,px=-1.08
 block([.05,.574,.59],[3.64,.15,1.19],navy,.05,motor)
 block([.56,.714,.62],[1.83,.16,1.05],blue,.03,motor)
 x(.55,py,pz,.49,1.78,blue,motor)
 for(let i=0;i<24;i++){
  const a=i*pi/12
  block([.62,py+.502*Math.cos(a),pz+.502*Math.sin(a)],[1.43,.1,.034],blue,.011,motor).rotation.x=a
 }
 x(1.51,py,pz,.484,.26,blue,motor);x(1.67,py,pz,.405,.09,navy,motor)
 for(const t of [-.256,1.355,1.589])x(t,py,pz,.518,.061,navy,motor)
 for(let i=0;i<5;i++)ring([1.72,py,pz],.064+i*.074,.014,alum,'x',motor)
 block([.53,1.84,.58],[.623,.234,.56],blue,.04,motor)
 block([.53,1.97,.58],[.66,.05,.6],navy,.014,motor)
 x(-.55,py,pz,.249,.45,dark,motor)
 for(let t of [-.635,-.39])x(t,py,pz,.291,.079,ochre,motor)
 x(px,py,pz,.587,.543,blue,motor);x(-1.375,py,pz,.421,.178,cyan,motor)
 ring([-1.36,py,pz],.486,.048,navy,'x',motor)
 block([px,.756,pz],[.52,.2,.83],blue,.052,motor)
 plate([.46,1.247,1.231],.63,.191,'P-01','#ecf4f8','#15355b',85,motor)
 // suction and delivery pipes, metallic gaskets and pressure taps
 x(-2.185,py,pz,.142,1.65,silver)
 flange(-1.64,py,pz,.259);flange(-2.707,py,pz,.232,dark)
 const lineY=2.46
 tube([[px,1.63,pz],[px,lineY,pz],[4.18,lineY,pz],[4.18,lineY,0],[4.18,3.97,0],[tx,3.97,0],[tx,2.775,0]],.123,silver,.25)
 for(const h of [1.85,1.946])y(px,h,pz,.225,.079,blue)
 for(let i of [-2.37,1.79,4.18]){
  if(i!==4.18)ring([i,3.97,0],.146,.028,dark,'x')
 }
 for(let i of [-2.62,1.15,3.68])flange(i,3.97,0,.229,i===1.15?dark:blue)
 const route=setPart(new T.Group(),'route')
 x(-1.76,3.97,0,.188,.42,dark,route);y(-1.76,4.155,0,.073,.29,gold,route)
 const handle=new T.Group();handle.position.set(-1.76,4.33,0);route.add(handle)
 block([.205,0,0],[.62,.077,.107],blue,.025,handle);y(0,.025,0,.078,.083,silver,handle)
 const vent=setPart(new T.Group(),'vent')
 y(-.47,4.155,0,.064,.315,gold,vent);y(-.47,4.317,0,.096,.118,navy,vent)
 block([-.47,4.395,0],[.33,.053,.078],ochre,.02,vent)
 const meter=setPart(new T.Group(),'meter')
 x(.39,3.97,0,.254,.8,blue,meter)
 flange(-.105,3.97,0,.273,dark,meter);flange(.886,3.97,0,.273,dark,meter)
 y(.39,4.265,0,.102,.332,silver,meter);z(.39,4.575,0,.328,.499,blue,meter)
 z(.39,4.575,.28,.291,.107,navy,meter)
 plate([.39,4.575,.339],.439,.196,'FT 01','#cef8ed','#113f4b',98,meter)
 const valveGroup=setPart(new T.Group(),'valve')
 x(2.757,3.97,0,.263,.62,blue,valveGroup)
 flange(2.36,3.97,0,.251,dark,valveGroup);flange(3.152,3.97,0,.251,dark,valveGroup)
 y(2.757,4.246,0,.18,.27,blue,valveGroup);y(2.757,4.441,0,.065,.34,silver,valveGroup)
 const wheel=new T.Group();valveGroup.add(wheel);wheel.position.set(2.757,4.65,0)
 ring([0,0,0],.424,.057,red,'y',wheel)
 for(let a=0;a<5;a++){let b=pi*2*a/5;cyl([0,0,0],[.41*Math.cos(b),0,.41*Math.sin(b)],.037,red,wheel)}
 y(0,0,0,.13,.14,red,wheel);y(0,.076,0,.067,.06,silver,wheel,6)
 // Gauges with geometrically modelled bezels, dial faces and moving needles.
 function gauge(cx:number,cy:number,cz:number,base:number,label:string){
  const g=setPart(new T.Group(),'gauge')
  y(cx,(cy+base)/2,cz,.03,cy-base,gold,g)
  y(cx,base+.157,cz,.063,.17,gold,g)
  z(cx,cy,cz,.297,.14,dark,g);ring([cx,cy,cz+.103],.27,.036,silver,'z',g)
  const face=painted(256,256,ctx=>{
   ctx.fillStyle='#f7fbff';ctx.fillRect(0,0,256,256);ctx.fillStyle='#153352'
   for(let i=0;i<=32;i++){
    ctx.save();ctx.translate(128,128);ctx.rotate(-pi*.74+i*pi*1.48/32);ctx.fillRect(-1.5,-110,i%4===0?6:3,i%4===0?22:11);ctx.restore()
   }
   ctx.textAlign='center';ctx.font='bold 30px Arial';ctx.fillText(label,128,197)
  })
  add(new T.CircleGeometry(.262,40),new T.MeshBasicMaterial({map:face}),[cx,cy,cz+.108],g)
  const pointer=new T.Group();pointer.position.set(cx,cy,cz+.117);g.add(pointer);block([0,.081,0],[.018,.219,.014],red,0,pointer);z(cx,cy,cz+.135,.026,.019,black,g)
  return pointer
 }
 let needles:T.Group[]=[]
 if(id===0){needles=[gauge(-2.02,2.03,pz,py,'P1'),gauge(-.415,3.058,pz,lineY,'P2')];flange(2.74,lineY,pz,.23)}
 else{
  for(let i of [-.61,3.64])flange(i,lineY,pz,.235)
  if(id===1){
   const sleeve=x(1.53,lineY,pz,.135,3.79,material(0x899fb0,.6))
   sleeve.name='test-pipe'
  }else{
   x(1.5,lineY,pz,.213,.658,gold);y(1.5,lineY+.213,pz,.064,.27,gold)
   block([1.71,lineY+.354,pz],[.666,.08,.146],red,.025)
   for(let j of [.582,2.42])y(j,lineY+.14,pz,.06,.19,dark)
  }
  needles=[gauge(.03,3.076,pz,lineY,id===1?'A':'F'),gauge(3.018,3.076,pz,lineY,id===1?'B':'N')]
 }
 const panelGroup=setPart(new T.Group(),'panel')
 block([3.22,1.24,.486],[1.54,1.434,.98],white,.078,panelGroup)
 block([3.22,1.256,1],[1.364,1.237,.066],dark,.031,panelGroup)
 block([3.22,1.26,1.04],[1.31,1.194,.054],alum,.025,panelGroup)
 block([3.22,1.526,1.08],[1.05,.327,.06],black,.025,panelGroup)
 const lcd=plate([3.22,1.53,1.116],.91,.23,'0.00','#112d3d','#79f5dd',97,panelGroup)
 for(let [ix,m] of [red,green,black].entries()){
  z(2.884+ix*.334,1.081,1.088,.106,.117,navy,panelGroup);z(2.884+ix*.334,1.081,1.174,.078,.075,m,panelGroup)
 }
 plate([3.22,.806,1.079],.86,.135,'F L O W L A B','#173966','#ffffff',58,panelGroup)
 tube([[.813,1.837,.48],[1.06,1.837,.14],[1.06,.654,-.16],[3.1,.654,-.16],[3.1,.9,.06]],.042,rubber)
 const streams=new T.Group();main.add(streams)
 for(let i=0;i<5;i++){
  const tip=add(new T.ConeGeometry(.07,.175,10),new T.MeshBasicMaterial({color:0x09e7ff}),[0,0,0],streams);tip.rotation.z=pi/2
 }
 // Merge only fixed parts. Interactive groups remain independent for picking and rotation.
 const permanent=new Map<T.Material,T.Mesh[]>()
 for(const child of main.children.slice()){
  const o=child as T.Mesh
  if(!o.isMesh||o.name||Array.isArray(o.material)||o.material.transparent||!(o.geometry instanceof T.BufferGeometry))continue
  const key=o.material; if(!permanent.has(key))permanent.set(key,[]);permanent.get(key)!.push(o)
 }
 permanent.forEach((arr,mat)=>{
  if(arr.length<2)return
  const parts=arr.map(m=>{m.updateMatrix();const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();geom.applyMatrix4(m.matrix);return geom})
  const geometry=mergeGeometries(parts)
  if(geometry){arr.forEach(m=>main.remove(m));add(geometry,mat,[0,0,0])}
  parts.forEach(g=>g.dispose())
 })
 const anchors:Record<string,P>={tank:[tx-1,2.48,.31],pump:[-.62,1.06,1.23],valve:[2.765,4.66,0],meter:[.4,4.6,0],route:[-1.83,4.33,0],vent:[-.47,4.39,0],gauge:[2.01,2.46,.77]}
 function renderAt(t:number){
  if(ended)return
  const live=op.phase===4&&op.flow>0
  streams.visible=live
  if(live){
   streams.children.forEach((m,i)=>{const d=(t*.00031*op.flow+i*1.44)%7.2;m.position.set(3.79-d,3.985,.152)})
   surface.position.y=2.405+.012*Math.sin(t*.003)
  }
  if(dirty||live&&t-last>52){
   renderer.render(scene,cam)
   if(dirty){
    const points:Record<string,P>={}
    for(const [name,p] of Object.entries(anchors)){const a=V(p).project(cam);points[name]=[(a.x+1)*width/2,(1-a.y)*height/2,a.z]}
    position(points)
   }
   dirty=false;last=t
  }
  frame=requestAnimationFrame(renderAt)
 }
 function reset(above=false){
  cam.position.set(above?0:5.9,above?17:8.3,above?5:18)
  controls.target.set(-.045,2.34,.05);cam.zoom=1;cam.updateProjectionMatrix();controls.update();dirty=true
 }
 function resize(){
  width=container.clientWidth||1;height=container.clientHeight||1
  const aspect=width/height,H=Math.max(6.53,11.52/aspect)
  cam.left=-H*aspect/2;cam.right=H*aspect/2;cam.top=H/2;cam.bottom=-H/2
  cam.updateProjectionMatrix();renderer.setSize(width,height);dirty=true
 }
 const observer=new ResizeObserver(resize);observer.observe(container)
 controls.addEventListener('change',()=>dirty=true)
 function update(s:Operating){
  op=s;handle.rotation.y=op.phase>0&&op.phase<5?0:pi/2;wheel.rotation.y=op.opening*.043
  wheel.position.y=4.65+op.opening*.00072
  needles.forEach((m,j)=>m.rotation.z=(op.phase===4?(j?.78-op.flow*.215:.46-op.flow*.14):.83)*2.2)
  const txt=op.phase===4?s.flow.toFixed(2):'0.00'
  const tex=(lcd.material as T.MeshBasicMaterial).map!,ctx=(tex.image as HTMLCanvasElement).getContext('2d')!
  ctx.fillStyle='#102d40';ctx.fillRect(0,0,512,128);ctx.fillStyle='#63ffdf';ctx.fillText(txt+'  Q',256,67,492);tex.needsUpdate=true
  const pipe=main.getObjectByName('test-pipe') as T.Mesh|undefined
  if(pipe)(pipe.material as T.MeshStandardMaterial).color.set(s.rough?0xb56e33:0x94b5d4)
  dirty=true
 }
 const ray=new T.Raycaster()
 function hit(ev:PointerEvent){
  const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((ev.clientX-r.left)/width*2-1,1-(ev.clientY-r.top)/height*2),cam)
  let object:T.Object3D|null=ray.intersectObjects(clickable,true)[0]?.object
  while(object&&!object.userData.action)object=object.parent
  return object?.userData.action
 }
 let down=[0,0]
 canvas.onpointerdown=e=>{down=[e.clientX,e.clientY]}
 canvas.onpointermove=e=>{canvas.style.cursor=e.buttons?'grabbing':hit(e)?'pointer':'grab'}
 canvas.onpointerup=e=>{
  if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
  const name=hit(e);if(name)act(name)
 }
 reset();resize();renderAt(0)
 return {reset,update,dispose(){
  ended=true;cancelAnimationFrame(frame);controls.dispose();observer.disconnect()
  geos.forEach(g=>g.dispose());meshes.forEach(m=>m.dispose());disposables.forEach(d=>d.dispose())
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()
 }}
}
