import * as T from './three.module.js';
import {clamp} from './game.mjs';

export const PI=Math.PI, tau=PI*2;
export const rgb=c=>new T.Color(c);
export const mix=(a,b,t)=>rgb(a).lerp(rgb(b),clamp(t,0,1));
export const shade=(c,v)=>rgb(c).multiplyScalar(v);
export function dispose(root){
  root.traverse(o=>{
    if(o.isInstancedMesh || o.isLight)o.dispose();
    if(o.geometry) o.geometry.dispose();
    if(o.material){o.material.map?.dispose();o.material.dispose();}
  });
  root.removeFromParent();
}
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}

// One vertex-colour batch per moving part or stretch of piste.
export class Batch {
  constructor(){this.xyz=[];this.rgb=[];}
  v(p,col){
    const c=col.isColor?col:rgb(col);
    this.xyz.push(...p);this.rgb.push(c.r,c.g,c.b);
  }
  tri(a,b,c,col,cb=col,cc=col){this.v(a,col);this.v(b,cb);this.v(c,cc);}
  quad(a,b,c,d,col,cb=col,cc=col,cd=col){this.tri(a,b,c,col,cb,cc);this.tri(a,c,d,col,cc,cd);}
  box(x,y,z,w,h,d,col){
    let [l,r,b,t,f,k]=[x-w/2,x+w/2,y-h/2,y+h/2,z+d/2,z-d/2];
    this.quad([l,b,f],[r,b,f],[r,t,f],[l,t,f],shade(col,.87));
    this.quad([r,b,k],[l,b,k],[l,t,k],[r,t,k],shade(col,.8));
    this.quad([l,b,k],[l,b,f],[l,t,f],[l,t,k],shade(col,1.04));
    this.quad([r,b,f],[r,b,k],[r,t,k],[r,t,f],shade(col,.54));
    this.quad([l,t,k],[l,t,f],[r,t,f],[r,t,k],shade(col,1.2));
    this.quad([l,b,f],[l,b,k],[r,b,k],[r,b,f],shade(col,.35));
  }
  // Ring profiles let the rider's jacket, boots, helmet and gondolas share the same builder.
  lathe(rings,col,n=10,rot=0){
    let prev;
    rings.forEach(([x,y,z,rx,rz=rx,c=col],j)=>{
      let ring=[];
      for(let i=0;i<n;i++){
        const a=rot+tau*i/n;
        ring.push([x+Math.cos(a)*rx,y,z+Math.sin(a)*rz]);
      }
      if(prev){
        const slope=clamp((rings[j-1][3]-rx)/(y-rings[j-1][1]||.001),-1,1);
        for(let i=0;i<n;i++){
          const a=rot+tau*(i+.5)/n, k=(i+1)%n;
          const v=.82-.3*Math.cos(a)+.08*Math.sin(a)+slope*.36;
          this.quad(prev[i],ring[i],ring[k],prev[k],shade(c,clamp(v,.34,1.4)));
        }
      }
      prev=ring;
    });
  }
  pole(a,b,r,col,n=6,r2=r){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A).normalize();
    const u=new T.Vector3().crossVectors(d,Math.abs(d.z)<.91?new T.Vector3(0,0,1):new T.Vector3(1,0,0)).normalize();
    const v=d.clone().cross(u);
    let p,q;
    for(let i=0;i<=n;i++){
      const dir=u.clone().multiplyScalar(Math.cos(i*tau/n)).addScaledVector(v,Math.sin(i*tau/n));
      const c=A.clone().addScaledVector(dir,r).toArray(),e=B.clone().addScaledVector(dir,r2).toArray();
      if(i){
        this.quad(p,c,e,q,shade(col,.84-.27*dir.x+.26*dir.y+.08*dir.z));
        this.tri(q,e,b,col);this.tri(c,p,a,shade(col,.7));
      }
      p=c;q=e;
    }
  }
  geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    return geo;
  }
  mesh(parent,settings={}){
    const result=new T.Mesh(this.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,...settings}));
    parent.add(result);return result;
  }
}
