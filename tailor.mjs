import * as T from './three.module.js';
import {tau,rgb} from './mesh.mjs';

export const ink=0x101c34,blue=0x284668,navy=0x1c3456,cyan=0x59fff0,white=0xfafffe,
  gold=0xffb117,sun=0xffd646,amber=0xed6412,red=0xff3824,berry=0xa31620;

export function textile(){
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:19,
    specular:0x1c2031,emissive:0x04050a});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 thread;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nthread=position;');
    shader.fragmentShader='varying vec3 thread;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      float weave=sin((thread.x+thread.z+thread.y)*635.)*sin((thread.x+thread.z-thread.y)*635.);
      float fade=1.-smoothstep(.003,.009,length(fwidth(thread)));
      outgoingLight+=diffuseColor.rgb*.18+rim*(vec3(.09,.155,.21)+diffuseColor.rgb*.36);
      outgoingLight*=1.+.09*weave*fade;
      #include <opaque_fragment>`);
  };
  return material;
}

const signPow=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n);

// Indexed rings share normals within one continuous piece of cloth. Separate pieces keep
// their own edge normals while drawing together as a single articulated mesh.
export class Tailor {
  constructor(level){
    this.level=level;this.n=[0,16,24,32][level];
    this.xyz=[];this.col=[];this.faces=[];this.transform=new T.Matrix4();this.point=new T.Vector3();
  }
  place(x=0,y=0,z=0,rz=0,ry=0,rx=0){
    this.transform.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);
    return this;
  }
  vertex(x,y,z,color){
    const v=this.point.set(x,y,z).applyMatrix4(this.transform),c=color.isColor?color:rgb(color);
    this.xyz.push(v.x,v.y,v.z);this.col.push(c.r,c.g,c.b);
  }
  grid(rows,n,closed,draw){
    const start=this.xyz.length/3;
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
      draw(i,j);
      if(j===0 || (!closed && i===n-1))continue;
      const a=start+(j-1)*n+i,b=a+(i===n-1?1-n:1);
      this.faces.push(a,a+n,b+n,a,b+n,b);
    }
  }
  // Row: elevation, half width, half depth, dye, forward and lateral shifts.
  loft(rows,dye,power=1,n=this.n){
    this.grid(rows.length,n,true,(i,j)=>{
      const [y,w,d=w,c=dye,z=0,x=0]=rows[j],a=i*tau/n;
      this.vertex(x+w*signPow(Math.cos(a),power),y,z+d*signPow(Math.sin(a),power),c);
    });
  }
  cushion(x,y,z,w,h,d,color,power=1,n=12){
    const rows=[],k=n>12?10:6;
    for(let i=0;i<=k;i++){
      const a=(i/k-.5)*Math.PI,r=signPow(Math.cos(a),power);
      rows.push([y+h*signPow(Math.sin(a),power),w*r,d*r,color,z,x]);
    }
    this.loft(rows,color,power,n);
  }
  cord(points,radius,color,steps=points.length*2,n=5){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const frames=curve.computeFrenetFrames(steps,false);
    const line=curve.getSpacedPoints(steps);
    this.grid(steps+1,n,true,(i,j)=>{
      const a=i*tau/n,u=-radius*Math.cos(a),v=radius*Math.sin(a);
      const p=line[j],m=frames.normals[j],b=frames.binormals[j];
      this.vertex(p.x+u*m.x+v*b.x,p.y+u*m.y+v*b.y,p.z+u*m.z+v*b.z,color);
    });
  }
  geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3));
    geo.setIndex(this.faces);geo.computeVertexNormals();return geo;
  }
  sew(parent,material=textile()){
    const mesh=new T.Mesh(this.geometry(),material);
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
}
