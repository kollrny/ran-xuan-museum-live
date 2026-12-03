import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { plantLOD } from "./plant-lod.js";

function lake() {
  return new T.ShaderMaterial({
    uniforms: { time: {value:0}, shoreProbe: {value:null} },
    vertexShader: `varying vec3 wp;
    void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec3 wp; uniform float time;uniform samplerCube shoreProbe;
    float hash(vec2 p){return fract(sin(dot(p,vec2(73.1,127.9)))*1158.34);}
    float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec2 p=wp.xz;vec3 V=normalize(cameraPosition-wp);
      vec2 g=vec2(0.);float footprint=length(fwidth(p));
      for(int i=0;i<6;i++){float k=float(i);vec2 D=vec2(cos(k*1.76+.4),sin(k*1.76+.4));float freq=1.24*pow(1.8,k);
        g+=D*cos(dot(p,D)*freq+time*(.57+k*.29)+2.8*sin(dot(p,D.yx)*.29)+4.*noise2(p*.22+D))*(.054-.005*k)*(1.-smoothstep(.35,2.,freq*footprint));}
      vec3 N=normalize(vec3(g.x,1.,g.y)),R=reflect(-V,N);
      vec2 uv=vec2(p.x/30.,-p.y/36.);float a=atan(uv.y,uv.x);
      float coast=length(uv)/(1.+.079*sin(3.*a+.8)+.057*cos(5.*a-.7)+.035*sin(8.*a)+.022*cos(13.*a));
      vec3 body=mix(vec3(.18,.43,.34),vec3(.041,.19,.205),smoothstep(.89,1.25,coast+.046*noise2(p*.6)));
      float fres=.035+.83*pow(1.-max(dot(V,N),0.),3.);
      vec3 sky=mix(vec3(.85,.58,.49),vec3(.27,.35,.53),smoothstep(.02,.67,R.y));
      vec3 sun=normalize(vec3(-.52,.16,-.84));float shine=pow(max(dot(R,sun),0.),160.)*.82;
      float wash=(1.-smoothstep(.012,.031,abs(coast-.92+.012*sin(a*35.)+.004*sin(dot(p,g)*5.+time))))*.15;
      vec3 reflected=textureCube(shoreProbe,vec3(R.x,abs(R.y),R.z)).rgb;
      sky=mix(sky,reflected,.41*(1.-smoothstep(.18,.60,R.y)));
      vec3 c=mix(body,sky,fres)+vec3(1.,.7,.38)*shine+wash;
      c=mix(c,vec3(.70,.53,.54),smoothstep(50.,210.,distance(cameraPosition,wp))*.85);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
}
// Merge the coloured petal/leaf primitives once per prototype, then stamp its distant LOD.
function botany(scene, source, renderer, low) {
  const lod=plantLOD(renderer,scene,low), groups=new Map();
  source.updateMatrixWorld(true);
  for (const root of source.children) {
    const parts=[]; root.traverse(o=>{if(o.isMesh) parts.push(o);});
    if(!parts.length) continue;
    const key=parts.map(o=>o.geometry.uuid).join("/");
    if(!groups.has(key)) groups.set(key,{parts, matrices:[], name:root.name});
    groups.get(key).matrices.push(root.matrixWorld.clone());
  }
  for(const {parts, matrices, name} of groups.values()) {
    if (/^Island_Rocks/.test(name)) {
      for(const part of parts){
        const m=new T.InstancedMesh(part.geometry,part.material,matrices.length);
        matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix)); m.receiveShadow=true; scene.add(m);
      }
      continue;
    }
    const painted=parts.map(o=>{
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      for(const attribute of Object.keys(g.attributes)) if(!["position","normal"].includes(attribute))g.deleteAttribute(attribute);
      const c=new Float32Array(g.attributes.position.count*3);
      const tint=o.material.map ? new T.Color("#84694e") : o.material.color;
      for(let i=0;i<c.length;i+=3)tint.toArray(c,i);
      g.setAttribute("color",new T.BufferAttribute(c,3));return g;
    });
    const geo=mergeGeometries(painted); painted.forEach(g=>g.dispose());
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
    const m=new T.InstancedMesh(geo,material,matrices.length);m.name=name;m.receiveShadow=true;scene.add(m);
    const tree=name.startsWith("Island_Trees");
    m.castShadow=tree;
    lod.add(tree?"tree":name.startsWith("Meadow_")?"sedge":"flower",{geo,items:matrices,colors:matrices.map(()=>new T.Color(1,1,1))},m);
  }
  return lod;
}
export async function island(scene,renderer,low,getModel) {
  const land=await getModel("island-landing");
  scene.add(land);
  let ground,waterMesh;
  land.traverse(o=>{
    if(!o.isMesh)return;
    if(o.name.startsWith("Island_Water"))waterMesh=o;
    if(o.name.startsWith("Island_Terrain"))ground=o;
  });
  if(!ground || !waterMesh)throw Error("The landing model lacks its ground or lake.");
  const liteWater=new T.MeshStandardMaterial({color:0x4d7573,roughness:.72,metalness:.04});
  waterMesh.material=liteWater;
  const trim=[];
  let water,lod,target;
  async function outdoorCraft(){
    const craft=await getModel("island-craft");
    craft.traverse(o=>{
      if(o.name.startsWith("Cottage_Exterior"))trim.push(o);
    });
    scene.add(craft);
    for(const o of trim)o.visible=false;
    return craft;
  }
  async function desktopScenery(){
    if(low)return;
    const [textures,plants]=await Promise.all([getModel("island-landscape"),getModel("island-botany")]);
    const mapped=new Map();
    textures.traverse(o=>{if(o.isMesh)mapped.set(o.name,o.material);});
    land.traverse(o=>{
      if(o.isMesh&&o!==waterMesh&&mapped.has(o.name)){
        o.material=mapped.get(o.name);
        if(o.material.map)o.material.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      }
    });
    lod=botany(scene,plants,renderer,false);
    // Optional desktop lighting probe. Opening the island never waits on six reflection renders.
    if(!renderer.extensions.has("EXT_color_buffer_float"))return;
    water=lake();
    target=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    const probe=new T.CubeCamera(.18,445,target);
    probe.position.set(7,-.3,42);
    waterMesh.visible=false;
    try{probe.update(renderer,scene);}
    finally{waterMesh.visible=true;}
    scene.environment=target.texture;
    scene.environmentIntensity=.72;
    water.uniforms.shoreProbe.value=target.texture;
    waterMesh.material=water;
  }
  return {land,outdoorCraft,desktopScenery,update(t,camera){
    if(water)water.uniforms.time.value=t;
    lod?.update(camera);
  }};
}
