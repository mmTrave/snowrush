import * as T from './three.module.js';
import {Batch,shade,mix,tau} from './mesh.mjs';
import {random} from './game.mjs';

// One shared crown per detail tier. The lobes of each whorl are offset from the next.
function spruce(p,detail,seed){
  const b=new Batch(),rand=random(seed),layers=[4,6,8][detail];
  const fir=mix(p.fir,0x126456,.47),snow=mix(0xfffeff,p.snow,.36);
  b.pole([0,-.5,0],[0,6.7,0],.204,0x634239,7,.059);
  for(let l=0;l<layers;l++){
    const f=l/layers,base=1.03+7.67*f;
    const width=2.16*(1-.81*f)*(.86+rand()*.22);
    const crown=[0,l===layers-1?10:base+3.2-1.13*f,0];
    const lobes=detail===0?5:Math.round(9-f*4),steps=detail===2?4:2;
    const n=lobes*steps,rot=l*2.317+rand();
    const ends=Array.from({length:lobes},()=>[.86+.32*rand(),(rand()-.5)*width*.28,rand()]);
    const edges=[];
    for(let i=0;i<n;i++){
      const a=rot+i*tau/n,dx=Math.cos(a),dz=Math.sin(a);
      const [reach,sag,ice]=ends[Math.floor(i/steps)];
      const lobe=Math.sin(i%steps*Math.PI/steps);
      const r=width*reach*(.53+.47*lobe);
      const y=base+sag+width*(.26-.34*lobe);
      const thickness=(.13+.1*ice)*width+.055;
      const at=(rad,dy)=>[r*dx*rad,y+dy,r*dz*rad];
      edges.push({tip:at(1.05,-.055*width-rand()*.16),leaf:at(.96,.125*width),
        under:at(.97,.12*width),lip:at(1.012,.12*width+.48*thickness),
        cap:at(.91,.12*width+thickness),high:at(.52,.22*width+thickness+(crown[1]-base)*.26),
        green:shade(fir,.45+rand()*.55),white:shade(snow,.9+rand()*.15)});
    }
    for(let i=0;i<n;i++){
      const a=edges[i],c=edges[(i+1)%n];
      b.quad(a.tip,a.leaf,c.leaf,c.tip,shade(a.green,.49),a.green,c.green,shade(c.green,.49));
      if(detail){
        const dark=shade(fir,.28);
        b.tri(a.tip,c.tip,[0,base+.46*width,0],a.green,c.green,dark);
        const edge=mix(a.white,p.ice,.35);
        b.quad(a.under,a.lip,c.lip,c.under,shade(edge,.58),edge,edge,shade(edge,.58));
        b.quad(a.lip,a.cap,c.cap,c.lip,edge,a.white,c.white,edge);
        if(detail===2){
          const barb=a.tip.map((v,j)=>j===1?v-.075-rand()*.2:v*1.1+c.tip[j]*.045);
          b.tri(a.leaf,barb,c.leaf,a.green,shade(c.green,.62),c.green);
          b.quad(a.cap,a.high,c.high,c.cap,a.white,shade(a.white,.76),shade(c.white,.76),c.white);
          b.tri(a.high,crown,c.high,shade(a.white,.76),l===layers-1?snow:shade(snow,.46),shade(c.white,.76));
        }else b.tri(a.cap,crown,c.cap,a.white,shade(snow,.8),c.white);
      }else b.tri(a.leaf,crown,c.leaf,a.white,snow,c.white);
    }
  }
  const geometry=b.geometry();geometry.computeVertexNormals();return geometry;
}

export class Forest {
  constructor(root,p,q){
    this.level=q.level;
    this.trees=Array.from({length:q.level},(_,i)=>{
      const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
      const trees=new T.InstancedMesh(spruce(p,i,608+i*31),mat,512);
      trees.castShadow=i>0;trees.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(trees);return trees;
    });
  }
  populate(chunks,s){
    for(const t of this.trees)t.count=0;
    for(const part of chunks)for(const tree of part.userData.pines){
      const dz=tree.s-s;
      if(dz< -11 || dz>140)continue;
      const tier=dz<42 && tree.side<21?2:dz<77 && tree.side<31?1:0;
      const mesh=this.trees[Math.min(this.level-1,tier)];
      mesh.setMatrixAt(mesh.count++,tree.matrix);
    }
    for(const t of this.trees){t.instanceMatrix.needsUpdate=true;t.computeBoundingSphere();}
  }
}
