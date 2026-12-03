import * as T from 'three';
const v=()=>new T.Vector3(),work=v(),down=new T.Vector3(0,-1,0);
export function navigation(){
 const grid=new Map(),steps=new Map(),cell=(x,z)=>Math.floor(x)+':'+Math.floor(z);
 function register(map,t){const xs=[t.a.x,t.b.x,t.c.x],zs=[t.a.z,t.b.z,t.c.z];for(let x=Math.max(-9,Math.floor(Math.min(...xs)));x<=Math.min(9,Math.floor(Math.max(...xs)));x++)for(let z=Math.max(-8,Math.floor(Math.min(...zs)));z<=Math.min(13,Math.floor(Math.max(...zs)));z++){const k=cell(x,z);if(!map.has(k))map.set(k,[]);map.get(k).push(t)}}
 function add(mesh,matrix,support,obstacle){const g=mesh.geometry,attr=g.attributes.position,idx=g.index;
   const bb=(g.boundingBox??(g.computeBoundingBox(),g.boundingBox)).clone().applyMatrix4(matrix);
   if(bb.min.x>8||bb.max.x< -8||bb.min.z>13||bb.max.z< -7.5)return;
   let vectors=Array.from({length:attr.count},(_,i)=>v().fromBufferAttribute(attr,i).applyMatrix4(matrix));
   for(let j=0;j<(idx?.count??attr.count);j+=3){let p=[0,1,2].map(i=>vectors[idx?idx.getX(j+i):j+i]);const t=new T.Triangle(...p);t.lo=Math.min(...p.map(a=>a.y));t.hi=Math.max(...p.map(a=>a.y));if(support&&Math.abs(t.getNormal(work).y)>.55)register(steps,t);if(obstacle)register(grid,t)}
 }
 function floor(x,z,from){let best=-Infinity;const ray=new T.Ray(new T.Vector3(x,from+.214,z),down);for(const t of steps.get(cell(x,z))||[]){if(t.lo>from+.214||t.hi<from-.22)continue;const p=ray.intersectTriangle(t.a,t.b,t.c,false,work);if(p)best=Math.max(best,p.y)}return best>=from-.215?best:null}
 function near(x,z,rad){let list=new Set();for(let a=Math.floor(x-rad);a<=Math.floor(x+rad);a++)for(let b=Math.floor(z-rad);b<=Math.floor(z+rad);b++)for(const t of grid.get(cell(a,b))||[])list.add(t);return list}
 function clear(x,z,h){for(const t of near(x,z,.277)){if(t.hi<h+.184||t.lo>h+1.995)continue;for(const ht of [.28,.50,.75,1,1.25,1.50,1.72]){let y=h+ht;if(t.hi<y-.276||t.lo>y+.276)continue;let p=new T.Vector3(x,y,z);t.closestPointToPoint(p,work);if(work.y>h+.185&&p.distanceToSquared(work)<.276**2)return false}}return true}
 function eyeGap(x,z,h){let p=new T.Vector3(x,h+1.65,z),dist=Infinity;for(const t of near(x,z,.30))dist=Math.min(dist,t.closestPointToPoint(p,work).distanceTo(p));return Number.isFinite(dist)?dist:99}
 return {add,floor,clear,eyeGap};
}
