import * as T from './three.module.js';
import {Tailor,red,berry,sun,white} from './tailor.mjs';
import {group,tau} from './mesh.mjs';

export function scarf(body,level){
  const root=group(body,-.143,.676,.164),b=new Tailor(level);
  const n=level===1?24:48;
  const dye=t=>t>.925?berry:t>.86?red:t>.81?white:t>.735?sun:t>.71?berry:red;
  b.grid(n+1,12,true,(i,j)=>{
    const t=j/n,a=i*tau/12;
    b.vertex(-t,.079*Math.sin(a),.021*Math.cos(a),i===9?berry:dye(t));
  });
  for(let i=0;i<9;i++){
    const y=(i-4)*.015;
    b.cord([[-.99,y,0],[-1.04,y*1.08,0],[-1.073-.021*Math.sin(i*3.6),y*1.15,.014*Math.sin(i)]],.0057,i%3?red:sun,4,5);
  }
  const mesh=b.sew(root),geo=mesh.geometry,attr=geo.attributes.position,rest=attr.array.slice();
  attr.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
  return (menu,time,lean)=>{
    root.rotation.y=menu?-.49:1.65-lean*.35;
    const phase=time*(menu?3.4:10.5);
    let t=-1,dy,dz,theta;
    for(let i=0;i<attr.count;i++){
      const u=-rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
      if(t!==u){
        t=u;dy=t*(.102*Math.sin(phase-t*7.6)+(menu?-.17:.045));
        dz=t*.077*Math.sin(phase*.71-t*tau);
        theta=t*.62*Math.cos(phase-t*6);
      }
      attr.setXYZ(i,-t,dy+y*Math.cos(theta)-z*Math.sin(theta),dz+z*Math.cos(theta)+y*Math.sin(theta));
    }
    attr.needsUpdate=true;geo.computeVertexNormals();
  };
}
