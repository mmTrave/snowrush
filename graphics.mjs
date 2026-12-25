import * as T from './three.module.js';

const presets=[
  {level:1,shadow:0,flakes:135,spray:80,pixels:1240000,minScale:.85,maxScale:1.15},
  {level:2,shadow:1024,flakes:295,spray:165,pixels:2600000,minScale:1,maxScale:1.65},
  {level:3,shadow:2048,flakes:540,spray:320,pixels:5400000,minScale:1.25,maxScale:2.4},
];
export const graphics=level=>presets[level-1]??presets[2];
export function pixelRatio(q,w,h,dpr){
  return Math.min(Math.max(q.minScale,dpr*(q.level===1?.85:1)),q.maxScale,Math.sqrt(q.pixels/(w*h)));
}

// A moving shadow volume covers the rider and upcoming gates, not the whole mountain.
export function sunlight(scene,id,q){
  const sky=[0xdceeff,0xd4cbff,0x97caff][id], bounce=[0xb0c8f7,0xcfaedd,0x7387cb][id];
  const sun=new T.DirectionalLight([0xfff0ce,0xffb66e,0x9ffbff][id],[3.4,4.1,3.2][id]);
  const rim=new T.DirectionalLight([0xfff2d1,0xffba6e,0x53ffec][id],1.55);
  rim.position.set(2,2,-4);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(sky,bounce,id===2?1.8:2.15));
  sun.castShadow=!!q.shadow;
  sun.shadow.mapSize.set(q.shadow,q.shadow);
  sun.shadow.bias=-.00021;sun.shadow.normalBias=.015;
  sun.shadow.radius=q.level===3?2.65:1.5;
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:19,bottom:-19,near:1,far:95});
  sun.shadow.camera.updateProjectionMatrix();
  const angle=new T.Vector3(-1,id===1?.57:1,-.71).normalize().multiplyScalar(45);
  return (x,z)=>{
    sun.target.position.set(x,0,z-10);
    sun.position.copy(sun.target.position).add(angle);
  };
}
