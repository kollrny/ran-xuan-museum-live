import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { navigation } from "./collision.js";
import { island } from "./island.js";
import { environment } from "./environment.js";
import { rooms, objects, zone } from "./rooms.js";
import { reader } from "./reader.js";

const canvas=document.querySelector("#view");
const status=document.querySelector("#status");
const loadMessage=document.querySelector("#load-message");
const notice=document.querySelector("#upgrade-notice");
const retryButton=document.querySelector("#retry");
const worldRoot=document.querySelector("#world");
const select=document.querySelector("#room-select");
const label=document.querySelector("#room-name");
const use=document.querySelector("#use");
const hint=document.querySelector("#movement-tip");
const marker=document.querySelector("#marker");
const pad=document.querySelector("#pad");
const guide=document.querySelector("#guide");
const low=matchMedia("(pointer:coarse)").matches||innerWidth<720||navigator.connection?.saveData===true;
const testing=new URLSearchParams(location.search).has("survey");
const keys=new Set();
const camera=new T.PerspectiveCamera(low?68:63,1,.045,220);
const scene=new T.Scene();
const nav=navigation();
const sightRay=new T.Raycaster();
const pointerRay=new T.Raycaster();
const screen=new T.Vector3();
const world=new T.Vector3();
const targetDirection=new T.Vector3();
const lookDirection=new T.Vector3();
const modelURL=(name)=>new URL("../models/"+name,import.meta.url).href;
const gltf=new GLTFLoader();
const draco=new DRACOLoader();
draco.setDecoderPath(new URL("../vendor/draco/",import.meta.url).href);
draco.setWorkerLimit(low?2:3);
gltf.setDRACOLoader(draco);
const renderParts=new Map();
const blockingMeshes=[];
let renderTime=0, lastTime=0,lastTargetCheck=0;
let x=rooms[0].foot[0],y=rooms[0].foot[1],z=rooms[0].foot[2],yaw=0,pitch=0;
let anchors={},landscape,viewReady=false,current,currentRoom,drag=null;
let renderer,roomsRequested=false,lastRendered=0;
const chooseHeight=.276;
const content=reader(()=>{resetInput();canvas.focus({preventScroll:true});});
function resetInput(){keys.clear();drag=null;}
document.querySelector("#help").onclick=()=>{resetInput();guide.showModal();};
guide.addEventListener("close",()=>canvas.focus({preventScroll:true}));
const active=()=>viewReady&&!guide.open&&!content.isOpen();
const vector=(key)=>Array.isArray(key)?key:anchors[key];
const normalizeTarget=(key)=>{const value=vector(key);return value?new T.Vector3(...value):null;};
function orient(key){
  const dest=normalizeTarget(key);
  if(!dest)return;
  dest.sub(world.set(x,y+1.65,z));
  yaw=Math.atan2(-dest.x,-dest.z);
  pitch=Math.atan2(dest.y,Math.hypot(dest.x,dest.z));
}
function setPose(){
  camera.position.set(x,y+1.65,z);
  camera.rotation.set(pitch,yaw,0,"YXZ");
  camera.updateMatrixWorld();
}
function resize(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
function step(dx,dz){
  const nx=x+dx,nz=z+dz;
  if(nx< -7.55||nx>7.55||nz< -7.0||nz>12.22||(nz>4.31&&(nx<-.95||nx>3.10)))return false;
  const floor=nav.floor(nx,nz,y);
  if(floor===null||!nav.clear(nx,nz,floor))return false;
  x=nx;y=floor;z=nz;
  return true;
}
function move(dx,dz){
  const segments=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.041));
  let moved=false;
  for(let j=0;j<segments;j++){
    const sx=dx/segments,sz=dz/segments;
    if(step(sx,sz))moved=true;
    else{
      if(Math.abs(sx)>.0002) moved=step(sx,0)||moved;
      if(Math.abs(sz)>.0002) moved=step(0,sz)||moved;
    }
  }
  return moved;
}
function visit(id){
  const entry=rooms.find(p=>p.id===id);
  if(!entry||!viewReady)return;
  const [fx,fy,fz]=entry.foot;
  const floor=nav.floor(fx,fz,fy);
  if(floor===null){hint.textContent="该站位暂未准备好，请沿原路前往。";return;}
  x=fx;y=floor;z=fz;
  orient(entry.look);
  setPose();
  updateTarget(performance.now(),true);
  if(entry.id!=="path"&&entry.id!=="mail")roomLayers();
  canvas.focus({preventScroll:true});
}
for(const room of rooms)select.add(new Option(room.label,room.id));
select.onchange=()=>visit(select.value);
const roomName=(id)=>rooms.find(r=>r.id===id)?.label??"魔法中庭住宅";
const canInteract=(object)=>object.point && object.point.distanceTo(camera.position)<(object.radius??2.65) &&
  Math.abs(object.point.y-camera.position.y)<(object.id==="armillary"?4:2.1);
function visible(origin,point){
  targetDirection.copy(point).sub(origin);
  const distance=targetDirection.length();
  sightRay.set(origin,targetDirection.normalize());
  sightRay.near=.02;
  sightRay.far=Math.max(.025,distance-.24);
  const got=sightRay.intersectObjects(blockingMeshes,false);
  return !got.length;
}
function updateTarget(time,force=false){
  if(!force&&time-lastTargetCheck<75)return;
  lastTargetCheck=time;
  const location=zone(x,y,z);
  if(location!==currentRoom){
    currentRoom=location;label.textContent=roomName(location);select.value=location;
  }
  camera.getWorldDirection(lookDirection);
  let score=Infinity,chosen=null;
  for(const object of objects){
    if(!canInteract(object))continue;
    const direction=targetDirection.copy(object.point).sub(camera.position);
    const distance=direction.length();
    const difference=1-lookDirection.dot(direction.normalize());
    const weight=distance*.055+difference*2;
    if(difference>.13||weight>=score||!visible(camera.position,object.point))continue;
    score=weight;chosen=object;
  }
  current=chosen;
  use.hidden=!chosen;
  if(chosen)document.querySelector("#target-label").textContent=chosen.name;
  hint.textContent=chosen?"点击物件或按 E":"沿石径走进小屋 · 拖动环顾";
  if(!chosen && currentRoom!=="path" && currentRoom!=="mail") hint.textContent="拖动环顾 · 靠近光点就能操作";
}
function updateMarker(){
  marker.classList.toggle("show",Boolean(current)&&active());
  if(!current||!active())return;
  screen.copy(current.point).project(camera);
  marker.style.left=((screen.x+1)*50)+"%";
  marker.style.top=((1-screen.y)*50)+"%";
}
function openObject(object){
  if(!object||!active())return;
  resetInput();
  content.open(object);
}
use.onclick=()=>openObject(current);
const movement=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"]);
addEventListener("keydown",(e)=>{
  if(!active() || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName))return;
  if(movement.has(e.code)){keys.add(e.code);e.preventDefault();}
  else if(e.code==="KeyE"&&!e.repeat){e.preventDefault();openObject(current);}
});
addEventListener("keyup",(e)=>keys.delete(e.code));
addEventListener("blur",resetInput);
document.addEventListener("visibilitychange",()=>{if(document.hidden)resetInput();});
for(const button of pad.querySelectorAll("[data-code]")){
  const stop=()=>keys.delete(button.dataset.code);
  button.addEventListener("pointerdown",(event)=>{
    if(!active())return;
    event.preventDefault();button.setPointerCapture(event.pointerId);
    keys.add(button.dataset.code);
  });
  for(const e of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(e,stop);
}
canvas.addEventListener("pointerdown",(e)=>{
  if(!active()||e.button!==0)return;
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
});
canvas.addEventListener("pointermove",(e)=>{
  if(!drag||drag.id!==e.pointerId||!active())return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  yaw-=dx*.0048;
  pitch=T.MathUtils.clamp(pitch-dy*.0045,-1.40,1.42);
  drag.x=e.clientX;drag.y=e.clientY;drag.distance+=Math.hypot(dx,dy);
});
canvas.addEventListener("pointerup",(e)=>{
  const gesture=drag;drag=null;
  if(!active()||!gesture||gesture.distance>7)return;
  const b=canvas.getBoundingClientRect();
  pointerRay.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},camera);
  let nearest=null,rank=Infinity;
  for(const item of objects){
    if(!canInteract(item))continue;
    const d=pointerRay.ray.distanceToPoint(item.point);
    if(d<.24&&d<rank&&visible(camera.position,item.point)){nearest=item;rank=d;}
  }
  if(nearest)openObject(nearest);
});
for(const event of ["pointercancel","lostpointercapture"])canvas.addEventListener(event,()=>drag=null);

async function getModel(name){
  const url=modelURL(name+".glb");
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),24000);
  try {
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)throw Error(name+" HTTP "+response.status);
    return (await gltf.parseAsync(await response.arrayBuffer(),new URL(".",url).href)).scene;
  } finally {clearTimeout(timeout);}
}
function adjust(g){
  g.traverse(o=>{
    if(!o.isMesh)return;
    o.material.side=T.DoubleSide;
    if(o.material.transparent||o.material.transmission>.01){
      o.material.depthWrite=false;
      if(o.material.transmission>.01){
        // Preserve a view through the original panes without a screen-sized refraction pass.
        o.material.transmission=0;
        o.material.transparent=true;
        o.material.opacity=.25;
      }
    }
  });
  return g;
}
function getLight(color,brightness,position,reach){
  const l=new T.PointLight(color,brightness,reach);
  l.position.set(...position);scene.add(l);
}
function indexHouse(g){
  g.updateMatrixWorld(true);
  g.traverse(o=>{
    if(!o.isMesh)return;
    const floor=o.name.startsWith("Floor_");
    nav.add(o,o.matrixWorld,floor,true);
    o.material.side=T.DoubleSide;
    blockingMeshes.push(o);
  });
}
function indexGarden(g){
  g.updateMatrixWorld(true);
  g.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.computeBoundingBox();
    const n=o.isInstancedMesh?o.count:1,mat=new T.Matrix4();
    for(let i=0;i<n;i++){
      if(o.isInstancedMesh)o.getMatrixAt(i,mat);else mat.identity();
      mat.premultiply(o.matrixWorld);
      const b=o.geometry.boundingBox.clone().applyMatrix4(mat);
      if(b.min.x>3.38||b.max.x<-.95||b.min.z>12.3||b.max.z<3.15||b.min.y>2.3)continue;
      nav.add(o,mat,o.name.startsWith("stone"),b.max.y>.18);
    }
  });
}
function indexExterior(group){
  group.updateMatrixWorld(true);
  group.traverse(o=>{
    if(!o.isMesh)return;
    if(o.name.startsWith("Island_Terrain")||o.name.startsWith("Garden_Path"))nav.add(o,o.matrixWorld,true,false);
    if(o.name.startsWith("Mailbox"))nav.add(o,o.matrixWorld,false,true);
  });
}
function reduceGarden(garden){
  if(!low)return;
  const transform=new T.Matrix4(),color=new T.Color();
  garden.traverse(node=>{
    if(!node.isInstancedMesh||node.name.startsWith("stone"))return;
    const stride=/^rose|^lavender|^bells|^daisy|^grass/.test(node.name)?4:2;
    let kept=0;
    for(let i=0;i<node.count;i+=stride){
      node.getMatrixAt(i,transform);
      if(node.instanceColor){node.getColorAt(i,color);node.setColorAt(kept,color);}
      node.setMatrixAt(kept++,transform);
    }
    node.count=kept;node.instanceMatrix.needsUpdate=true;
    if(node.instanceColor)node.instanceColor.needsUpdate=true;
    node.computeBoundingSphere();
  });
}
function markLoaded(name,model){
  renderParts.set(name,model);
  canvas.dataset.loaded=[...renderParts.keys()].join(",");
}
function warnOptional(error){
  console.warn("Optional island content:",error);
  notice.textContent="部分装饰暂未加载，仍可游览或打开网页版。";
  notice.hidden=false;
}
async function details(){
  const gardenTask=getModel("garden").then(garden=>{
    scene.add(garden);
    indexGarden(garden);reduceGarden(garden);markLoaded("garden",garden);
  });
  const craftTask=landscape.outdoorCraft().then(craft=>{
    indexExterior(craft);markLoaded("craft",craft);
  });
  for(const result of await Promise.allSettled([gardenTask,craftTask])){
    if(result.status==="rejected")warnOptional(result.reason);
  }

}
async function roomLayers(){
  if(roomsRequested)return;
  roomsRequested=true;
  for(const name of ["study","salon","music","upstairs"]){
    try{
      const g=adjust(await getModel(name));
      scene.add(g);markLoaded(name,g);
    } catch(error) {warnOptional(error);}
  }
}
function animate(time){
  const dt=Math.min(.065,(time-lastTime)/1000||.016);lastTime=time;
  if(active()){
    const forward=Number(keys.has("KeyW")||keys.has("ArrowUp"))-Number(keys.has("KeyS")||keys.has("ArrowDown"));
    const side=Number(keys.has("KeyD"))-Number(keys.has("KeyA"));
    yaw+=dt*1.55*(Number(keys.has("ArrowLeft"))-Number(keys.has("ArrowRight")));
    if(forward||side){
      const rate=dt*1.68/Math.max(1,Math.hypot(forward,side));
      move((side*Math.cos(yaw)-forward*Math.sin(yaw))*rate,(-forward*Math.cos(yaw)-side*Math.sin(yaw))*rate);
    }
  }
  if(viewReady&&z<4.75)roomLayers();
  setPose();
  updateTarget(time);
  updateMarker();
  if(!document.hidden&&!content.isOpen()&&(!low||time-lastRendered>=30)){
    lastRendered=time;
    if(time-renderTime>40){
      landscape?.update(time/1000,camera);renderTime=time;
    }
    renderer.render(scene,camera);
  }
  if(testing)canvas.dataset.pose=JSON.stringify({x,y,z,yaw,pitch,cameraY:camera.position.y,room:currentRoom,current:current?.id,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
}
async function start(){
  renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:low?"low-power":"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?.88:1.35));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.06;
  resize();addEventListener("resize",resize);
  const env=new T.Scene();
  environment(env,low);
  for(const child of [...env.children])if(child.isLight||child.name==="Island_Sky"||child.isPoints)scene.add(child);
  scene.fog=env.fog;
  const hemi=new T.HemisphereLight(0xfff2e3,0x9f7784,1.2);
  scene.add(hemi);
  for(const [pos,power,reach] of [
    [[-5.4,2.64,1.65],17,7],[[5.2,2.74,1.1],17,8],[[.4,5.26,-.46],27,12],
    [[-5.45,2.20,-3.05],10,6],[[-5.3,5.5,-2.94],12,5],[[5.8,5.48,1.8],12,6],[[-5.2,5.57,2.9],12,6],
  ])getLight(0xffceaa,power,pos,reach);
  const [outside,collision,structure,anchorData]=await Promise.all([
    island(scene,renderer,low,getModel),getModel("collision-fast"),getModel("structure"),
    fetch(modelURL("anchors.json")).then(response=>{if(!response.ok)throw Error("Room anchors "+response.status);return response.json();}),
  ]);
  anchors=anchorData;
  landscape=outside;
  scene.add(adjust(structure));
  markLoaded("structure",structure);markLoaded("island",outside.land);
  indexHouse(collision);indexExterior(outside.land);
  for(const object of objects)object.point=normalizeTarget(object.target);
  // Verify that the published spawn stands on the real island path.
  const floor=nav.floor(x,z,y);
  if(floor===null)throw Error("The island approach floor is unavailable.");
  y=floor;orient(rooms[0].look);setPose();
  canvas.dataset.camera="first-person";
  renderer.render(scene,camera);
  viewReady=true;worldRoot.dataset.ready="true";status.hidden=true;select.disabled=false;pad.hidden=false;
  const sceneryButton=document.querySelector("#full-scenery");
  sceneryButton.hidden=low;
  sceneryButton.onclick=async()=>{
    sceneryButton.disabled=true;
    sceneryButton.textContent="正在加载完整岛景…";
    try{
      await landscape.desktopScenery();
      sceneryButton.textContent="完整岛景已加载";
    }catch(error){
      warnOptional(error);
      sceneryButton.textContent="重试完整岛景";
      sceneryButton.disabled=false;
    }
  };
  canvas.focus({preventScroll:true});
  renderer.setAnimationLoop(animate);
  if(testing)window.houseSurvey={visit, move, orient(key){orient(key);setPose();updateTarget(performance.now(),true);},
    pose:()=>JSON.parse(canvas.dataset.pose??"{}"),openSelected:()=>openObject(current),objects:objects.map(({id,room,point})=>({id,room,point:point?.toArray()})),
    pathFree(points){
      const old=[x,y,z],broken=[];
      let count=0;
      for(const [tx,tz] of points){
        const distance=Math.hypot(tx-x,tz-z),n=Math.ceil(distance/.039),sx=(tx-x)/n,sz=(tz-z)/n;
        for(let i=0;i<n;i++){if(!step(sx,sz)){broken.push([x,y,z,tx,tz]);break;}count++;}
        if(broken.length)break;
      }
      const final=[x,y,z];
      [x,y,z]=old;setPose();
      return {count,broken,final};
    }
  };
  requestAnimationFrame(()=>{details();});
  const legacy=location.hash.slice(1);
  if(legacy){
    const routes=new Set(["home","letters","for-her","photos","timeline","wishes","artifacts","manage"]);
    if(routes.has(legacy))hint.textContent="旧收藏馆链接可从书房电脑打开。";
  }
}
function showAccess(text){
  viewReady=false;
  worldRoot.dataset.ready="false";
  resetInput();
  select.disabled=true;pad.hidden=true;
  status.hidden=false;loadMessage.textContent=text;retryButton.hidden=false;
}
canvas.addEventListener("webglcontextlost",(event)=>{
  event.preventDefault();
  renderer?.setAnimationLoop(null);
  showAccess("3D 连接已中断。可以打开网页版收藏馆，也可以重试 3D。");
});
start().catch(error=>{
  console.warn("Island startup:",error);
  showAccess("这台设备暂时没能启动 3D。可以直接打开网页版收藏馆。");
});
