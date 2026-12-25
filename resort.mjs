import {Batch,group} from './mesh.mjs';
import {center,surface} from './game.mjs';

export function cottage(b,x,y,z,p){
  const cedar=0x93482e, dark=0x502e2a,glass=0xffc45b;
  b.box(x,y+1.1,z,6.9,5.5,5.6,cedar);
  for(let i=0;i<12;i++) b.box(x,y+.32*i,z,7.06,.074,5.7,dark);
  for(const side of [-1,1]){
    b.tri([x-3.45,y+3.8,z+side*2.81],[x+3.45,y+3.8,z+side*2.81],[x,y+6.25,z+side*2.81],cedar);
    const roof=(a,d,h)=>[x+side*4.2*a,y+6.05-2.66*a+h,z+3.6*d];
    b.quad(roof(0,1,0),roof(1,1,0),roof(1,-1,0),roof(0,-1,0),dark);
    b.quad(roof(0,1,.38),roof(1,1,.38),roof(1,-1,.38),roof(0,-1,.38),p.snow);
    b.quad(roof(0,1,.02),roof(1,1,.02),roof(1,1,.38),roof(0,1,.38),p.shade);
    b.quad(roof(1,1,0),roof(1,-1,0),roof(1,-1,.38),roof(1,1,.38),p.shade);
    b.box(x+side*3.17,y+1.77,z+2.87,.21,3.96,.21,dark);
    for(const a of [-1,1]){
      b.box(x+2*side+.27*a,y+2,z+2.88,.47,1.24,.09,glass);
      b.box(x+3.56,y+2,z+side*1.36+.27*a,.08,1.24,.46,glass);
    }
    b.box(x+2*side,y+2,z+2.97,1.12,.1,.08,dark);
    b.box(x+2*side,y+1.3,z+2.99,1.4,.12,.29,p.snow);
  }
  b.box(x,y+1.25,z+2.91,1.3,2.5,.18,dark);
  b.box(x,y+4.48,z+2.85,1.03,.79,.08,glass);
  b.box(x,y+4.48,z+2.97,.1,.79,.08,dark);
  b.box(x-2.32,y+5.5,z-.99,.75,2.54,.78,cedar);
  b.box(x-2.32,y+6.77,z-.99,.94,.26,.98,p.snow);
}

function gondola(root){
  const b=new Batch(),red=0xff3019,black=0x132239;
  b.lathe([[0,-1.2,0,0,0],[0,-1.2,0,1.03,.92],[0,-1,0,1.34,1.11],
    [0,-.56,0,1.44,1.18],[0,-.47,0,1.45,1.18,0xfff5d8],[0,-.4,0,1.46,1.2],
    [0,.47,0,1.43,1.13,0x132e4d],[0,.72,0,1.32,1.08,0x345e79],
    [0,.81,0,1.33,1.1,black],[0,.89,0,1.35,1.12],[0,1.05,0,1.17,1],[0,1.05,0,0,0]],red,8,Math.PI/8);
  for(const i of [-1,1]) for(const j of [-1,1]){
    b.pole([i*.55,-.41,j*1.11],[i*.5,.78,j*1.01],.053,black);
    b.pole([i*1.35,-.41,j*.45],[i*1.22,.78,j*.41],.052,black);
  }
  b.box(0,.17,1.056,.063,1.17,.13,black);
  b.box(0,1.09,0,1.84,.19,.78,black);
  b.box(0,1.69,0,.115,1.29,.14,black);
  b.box(0,2.23,0,.28,.2,1.14,black);
  b.box(0,-1.22,0,1.71,.18,1.48,black);
  return b.mesh(root);
}

export function lift(parent,id){
  const root=group(parent),b=new Batch(),towers=[],cars=[];
  const metal=0x33435a;
  // Fixed spans anchored to the bank, interpolated for cabins and cable alike.
  for(let s=-29;s<=2450;s+=65)towers.push([center(s,id)+12.6,11.85+surface(s,0),-s]);
  const point=(n,f,side)=>{
    const [x,y,z]=towers[n],q=towers[n+1];
    return [x+(q[0]-x)*f+side*2,y+(q[1]-y)*f-6.5*f*(1-f),z-65*f];
  };
  towers.forEach(([x,y,z],n)=>{
    b.pole([x,y-14,z],[x,y-.07,z],.29,metal,8,.18);
    b.box(x,y-.16,z,5.1,.25,.42,metal);
    for(let side of [-1,1]){
      b.pole([x,y-2,z],[x+2*side,y-.16,z],.083,metal);
      b.box(x+2*side,y-.06,z,.49,.37,1.8,metal);
      if(n<towers.length-1) for(let w=0;w<10;w++){
        const a=point(n,w/10,side),c=point(n,(w+1)/10,side);
        b.quad(a,c,[c[0],c[1]+.064,c[2]],[a[0],a[1]+.064,a[2]],0x112338);
      }
    }
  });
  b.mesh(root);
  for(let i=0;i<10;i++)cars.push(gondola(root));
  return (s,t)=>{
    cars.forEach((car,i)=>{
      const side=i%2?1:-1;
      const distance=25+Math.floor(i/2)*48+(i%2)*24+side*t*1.1;
      const dist=((distance-s+12)%240+240)%240+s-12;
      const index=(dist+29)/65;
      car.position.set(...point(Math.floor(index),index%1,side));
      car.position.y-=2.23;
      car.rotation.set(0,.28,Math.sin(t+i)*.025);
    });
  };
}
