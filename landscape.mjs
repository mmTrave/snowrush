import * as T from './three.module.js';
import {random,clamp,center,surface,courses,gateWidth,rampWidth,rampLength,rampHeight} from './game.mjs';
import {Batch,dispose,group,shade,mix,tau} from './mesh.mjs';
import {light} from './sky.mjs';
import {lift,cottage} from './resort.mjs';
import {snowCover} from './snow.mjs';
import {Forest} from './forest.mjs';

function ground(s,x){
  const side=Math.max(0,Math.abs(x)-9);
  return surface(s,clamp(x,-10,10))+side*(.26+.13*Math.sin(s*.1+x*.17)+.12*Math.sin(x*.55+s*.07));
}

function snowfield(root,id,start,end,p,rng,q,board){
  const b=new Batch(),offsets=[];
  let prev;
  const cols=[-62,-48,-36,-28,-22,-18,-15,-12,-10,-9,-7,-5,-2,0,2,5,7,9,10,12,15,18,22,28,36,48,62];
  for(let s=start;s<=end;s+=2){
    const row=cols.map(x=>{
      const depth=Math.abs(x);
      const color=mix(p.snow,p.shade,depth<9?.025+.15*Math.max(0,Math.cos(s/9+x/5)):.14+rng()*.62);
      return {v:[center(s,id)+x,ground(s,x),-s],color};
    });
    if(prev) for(let i=1;i<cols.length;i++){
      const a=prev[i-1],c=row[i],d=row[i-1],e=prev[i];
      b.quad(a.v,e.v,c.v,d.v,a.color,e.color,c.color,d.color);
      const u=cols[i-1],v=cols[i];offsets.push(u,v,v,u,v,u);
    }
    prev=row;
  }
  snowCover(root,b,offsets,p,q,board);
}

function rock(b,id,off,s,w,p,rng,obstacle=false){
  const x=center(s,id)+off,y=ground(s,off),z=-s;
  const st=obstacle?0x394866:mix(p.deep,0x1d3352,.53);
  const h=w*(obstacle?.92:.58+rng()*.65);
  const bottom=[],mid=[],ice=[];
  for(let i=0;i<8;i++){
    const dx=Math.cos(i*tau/8)*w,dz=Math.sin(i*tau/8)*w*.85;
    const f=.5+rng()*.36,dy=h*(.39+rng()*.45);
    bottom.push([x+dx*1.13,y-.35*w,z+dz*1.13]);
    mid.push([x+dx*f,y+dy,z+dz*f]);
    ice.push([x+dx*f*1.04,y+dy+.1*h,z+dz*f*1.04]);
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    b.tri(bottom[i],bottom[j],mid[j],shade(st,.5+rng()));b.tri(bottom[i],mid[i],mid[j],shade(st,.72+rng()));
    b.quad(mid[i],mid[j],ice[j],ice[i],p.shade);
    b.tri(ice[i],ice[j],[x,y+h,z],mix(p.shade,p.snow,rng()));
  }
}

function flag(b,id,off,s,side,p,start=false){
  const x=center(s,id)+off, y=ground(s,off),z=-s;
  const h=start?3.65:2.86,w=start?.86:.68;
  const orange=start?0xff461d:0xff421c;
  const pt=(u,v,depth=0)=>[x+side*(u*w+v*.08*h),y+v*h,z-u*.24+depth];
  b.pole(pt(0,-.04),pt(0,1.02),.045,0x182e4b);
  b.pole(pt(0,0),pt(0,.18),.079,orange);
  b.quad(pt(0,.22),pt(1,.31),pt(1,.95),pt(0,1),orange);
  b.quad(pt(0,.22,.01),pt(1,.31,.01),pt(1,.38,.01),pt(0,.29,.01),0x1a2943);
  b.quad(pt(0,.91,.01),pt(1,.86,.01),pt(1,.95,.01),pt(0,1,.01),0x192c45);
  for(const v of [.493,.718]) for(const dir of [-1,1]){
    b.quad(pt(.12,v,.025),pt(.45,v,.025),pt(.85,v+dir*.083,.025),pt(.51,v+dir*.083,.025),0xffffff);
  }
}

function ramp(b,id,o,p){
  const pt=(off,t,dy=0)=>{
    const s=o.s-rampLength+t*rampLength,x=o.x+off*rampWidth;
    return [center(s,id)+x,surface(s,x)+.018+t*rampHeight+dy,-s];
  };
  b.quad(pt(-1,0),pt(1,0),pt(1,1),pt(-1,1),0x0096ca,0x0096ca,0x20dcf4,0x20dcf4);
  for(const side of [-1,1]){
    b.tri(pt(side,0),pt(side,1),pt(side,1,-1.1),p.deep);
    b.quad(pt(side,0,.02),pt(side*.9,0,.02),pt(side*.9,1,.02),pt(side,1,.02),0x143651);
    for(const t of [.15,.41,.67])b.quad(pt(side*.65,t,.04),pt(0,t+.11,.04),pt(0,t+.22,.04),pt(side*.65,t+.11,.04),0xe8ff35);
  }
}

function finish(b,id,s,p){
  const x=center(s,id),y=surface(s,0);
  for(const i of [-1,1])b.box(x+9.75*i,y+3,-s,.42,7,.46,0xfc4e15);
  b.box(x,y+5.93,-s,20,1.4,.32,0x182739);
  for(let j=0;j<3;j++) for(let i=0;i<44;i++){
    if((i+j)%2===0)b.box(x-9.675+i*.45,y+5.48+j*.45,-s+.17,.45,.45,.02,p.snow);
  }
  for(let i=0;i<38;i++){
    const off=(i-18.5)*.5;
    b.box(x+off,surface(s,off)+.019,-s,.5,.02,.54,i%2===0?p.snow:p.fir);
  }
}

function fencing(b,id,s0,side){
  const pt=(s,h)=>[center(s,id)+side*9.32,ground(s,9.32)+h,-s];
  for(let i=0;i<=5;i++){
    const s=s0+i*2.7;
    b.pole(pt(s,0),pt(s,1.04),.055,0xb93820,4);
    if(!i)continue;
    for(let j=0;j<4;j++){
      const h=.24+j*.19;
      b.quad(pt(s-2.7,h),pt(s,h),pt(s,h+.09),pt(s-2.7,h+.09),0xff5221);
    }
    for(let j=1;j<9;j++){
      const t=s-j*.3;
      b.quad(pt(t,.24),pt(t+.08,.24),pt(t+.08,.88),pt(t,.88),0xff6534);
    }
  }
}

export class Piste {
  constructor(scene,id,objects,q){
    this.root=group(scene);this.id=id;this.objects=objects;this.parts=new Map();
    this.quality=q;this.board=new T.Vector4();
    this.forest=new Forest(this.root,light[id],q);
    this.elevator=lift(this.root,id);this.end=courses[id].length;
  }
  chunk(k){
    const start=k*48,end=start+48,id=this.id,rng=random(538+id+k*77),p=light[id];
    const root=group(this.root),b=new Batch();
    root.userData.pines=[];
    const pine=(off,s,h)=>{
      const width=h*(.081+.038*rng());
      const matrix=new T.Matrix4().makeRotationY(tau*rng()).scale(new T.Vector3(width,h*.1,width));
      matrix.setPosition(center(s,id)+off,ground(s,off)-.28,-s);
      root.userData.pines.push({matrix,s,side:Math.abs(off)});
    };
    snowfield(root,id,start,end,p,rng,this.quality,this.board);
    for(const side of [-1,1]){
      for(let i=0;i<46;i++){
        const off=side*(10.5+rng()**1.3*34),s=start+rng()*48;
        if(s<27 && s>-14 && Math.abs(off)<19)continue;
        if(side===-1 && k%3===0 && s-start>10 && s-start<26 && off>-24)continue;
        if(i%7===3)rock(b,id,off,s,1+rng()*3,p,rng);
        else pine(off,s,3+rng()*9);
      }
      if(k===0){
        const banner=new Batch();flag(banner,id,side*4.65,5.6,side,p,true);
        banner.mesh(root).userData.gate=5.6;
        fencing(b,id,6,side);
      }else if(k>0 && k%2===(side===1?1:0))fencing(b,id,start+12,side);
    }
    if(k===0){
      for(const [x,s,h] of [[-10.6,7.8,9.6],[-13.4,12.2,8],[-11,25,5.2],[-18,23,12.4],[10.5,8.6,7.5],[13.2,12,10],[11.4,17,5.8],[15.3,23,8.5],[11.4,25,7]]){
        pine(x,s,h*.87);
      }
      rock(b,id,10.7,9.3,1.58,p,rng);rock(b,id,-10.9,10,1.2,p,rng);
    }
    if(k%3===0)cottage(b,center(start+18,id)-15.5,ground(start+18,-13),-start-18,p);
    for(const o of this.objects){
      if(o.s<start || o.s>=end) continue;
      if(o.kind==='gate'){
        const banner=new Batch();
        for(const side of [-1,1])flag(banner,id,o.x+side*gateWidth,o.s,side,p);
        banner.mesh(root).userData.gate=o.s;
      }
      if(o.kind==='ramp')ramp(b,id,o,p);
      if(o.kind==='rock')rock(b,id,o.x,o.s,1.04,p,rng,true);
    }
    if(start<=this.end && this.end<end)finish(b,id,this.end,p);
    b.mesh(root);
    for(const m of root.children)if(!m.receiveShadow)m.castShadow=true;
    return root;
  }
  update(s,t){
    const k=Math.floor((s-12)/48);
    for(const [key,mesh] of this.parts){
      if(key<k || key>k+4){dispose(mesh);this.parts.delete(key);}
    }
    for(let i=k;i<=k+4;i++)if(!this.parts.has(i))this.parts.set(i,this.chunk(i));
    const zone=Math.floor(s/6);
    if(zone!==this.zone){this.forest.populate(this.parts.values(),s);this.zone=zone;}
    for(const part of this.parts.values())for(const m of part.children){
      if(m.userData.gate!=null)m.visible=m.userData.gate>s-1.9;
    }
    this.elevator(s,t);
  }
}
