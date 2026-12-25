import * as T from './three.module.js';
import {clamp,center,surface,random} from './game.mjs';
import {Batch,dispose,mix} from './mesh.mjs';
import {graphics,pixelRatio,sunlight} from './graphics.mjs';
import {Piste} from './landscape.mjs';
import {Boarder} from './character.mjs';
import {skyline,light} from './sky.mjs';

class Powder{
  constructor(scene,id,q){
    this.flakes=q.flakes;
    const r=random(799),total=q.flakes+q.spray;
    this.geom=new T.BufferGeometry();
    this.coords=new Float32Array(total*3);
    this.style=new Float32Array(total*2);
    this.geom.setAttribute('position',new T.BufferAttribute(this.coords,3).setUsage(T.DynamicDrawUsage));
    this.geom.setAttribute('style',new T.BufferAttribute(this.style,2).setUsage(T.DynamicDrawUsage));
    this.seed=Array.from({length:total},()=>[r(),r(),r(),r()]);
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{color:{value:mix(light[id].snow,0xffffff,.52)},scale:{value:1}},
      vertexShader:`attribute vec2 style;uniform float scale;varying vec2 particle;
        void main(){
          vec4 pos=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*pos;
          gl_PointSize=clamp(style.x*scale/max(-pos.z,.1),1.,108.);
          particle=style;
        }`,
      fragmentShader:`uniform vec3 color;varying vec2 particle;
        void main(){
          vec2 uv=gl_PointCoord*2.-1.;float radius=dot(uv,uv);
          float alpha=particle.y*(1.-smoothstep(particle.x>.1?0.:.15,1.,radius));
          gl_FragColor=vec4(color,alpha);
          #include <colorspace_fragment>
        }`});
    this.dots=new T.Points(this.geom,material);
    this.dots.frustumCulled=false;scene.add(this.dots);
  }
  update(cam,pos,t,p,menu,scale){
    this.dots.material.uniforms.scale.value=scale;
    const count=menu||p.y>.15?this.flakes:this.seed.length;
    const kick=Math.abs(p.lean)+p.bounce*4.2+p.cool*.5,spread=1.28+kick*1.65;
    for(let i=0;i<count;i++){
      const [a,b,c,d]=this.seed[i];
      let x,y,z,size,alpha;
      if(i<this.flakes){
        x=cam.position.x+((a*32+t*.36)%32)-16+.23*Math.sin(t+17*b);
        y=((b*12+t*(.34+d*.41))%12)*-1+10;
        z=cam.position.z-.75-((c*31+p.s+t*.14)%31);
        size=.016+.039*d;alpha=.26+.51*c;
      }else{
        const f=(t*(1.8+.75*d)+a)%1,mist=i%5===0;
        x=pos.x+(b-.5)*(.5+f*spread)-p.lean*f*1.45;
        y=pos.y+.086+f*(1-f)*(.45+c*(1.12+kick*3.1))*(mist?.61:1);
        z=pos.z+.29+f*(2.65+d*.9);
        size=mist?.18+f*.48+.22*kick:.015+.041*d;
        alpha=(1.-f)*(mist?.099+.063*kick:.88);
      }
      this.coords[i*3]=x;this.coords[i*3+1]=y;this.coords[i*3+2]=z;
      this.style[i*2]=size;this.style[i*2+1]=alpha;
    }
    this.geom.setDrawRange(0,count);
    this.geom.attributes.position.needsUpdate=this.geom.attributes.style.needsUpdate=true;
  }
}

function tracks(root,id,palette){
  const b=new Batch();
  const pt=(s,x)=>[x+center(s,id),surface(s,x)+.018,-s];
  const edgeColors=[palette.snow,palette.deep,palette.shade,palette.snow,0xffffff];
  for(const side of [-1,1])for(let i=0;i<100;i++){
    const s=-8+i*.53;
    const x=t=>side*(2.55+.46*Math.sin(t/6+side))-.09*t;
    for(let j=0;j<4;j++){
      const d=j*.029;
      b.quad(pt(s,x(s)+d),pt(s,x(s)+d+.029),pt(s+.53,x(s+.53)+d+.029),pt(s+.53,x(s+.53)+d),
        edgeColors[j],edgeColors[j+1],edgeColors[j+1],edgeColors[j]);
    }
  }
  b.mesh(root,{transparent:true,opacity:.4,depthWrite:false});
  const count=76, buffer=new Float32Array(count*18*4),colors=new Float32Array(buffer.length);
  for(let i=0;i<count*4;i++){
    const c=new T.Color(edgeColors[i%4]),d=new T.Color(edgeColors[i%4+1]);
    for(const [j,tint] of [c,d,c,c,d,d].entries())tint.toArray(colors,i*18+j*3);
  }
  const geo=new T.BufferGeometry(),positions=new T.BufferAttribute(buffer,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',positions);geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.setDrawRange(0,0);
  const ribbon=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.7,depthWrite:false}));
  ribbon.frustumCulled=false;root.add(ribbon);
  let prev=null,head=0,last=0,filled=0;
  return p=>{
    if(!p.s || p.s<last){prev=null;head=filled=last=0;geo.setDrawRange(0,0);}
    if(p.y>.01){prev=null;return;}
    if(p.s-last<.17)return;
    const w=.1+.07*Math.abs(p.lean);
    const edge=dx=>[center(p.s,id)+p.x+dx,surface(p.s,p.x+dx)+.023,-p.s];
    const next=[edge(-w),edge(-w*.66),edge(.32*w),edge(.81*w),edge(w)];
    if(prev){
      for(let i=0;i<4;i++)buffer.set([...prev[i],...prev[i+1],...next[i],...next[i],...prev[i+1],...next[i+1]],(head*4+i)*18);
      head=(head+1)%count;filled=Math.min(count,filled+1);
      positions.needsUpdate=true;geo.setDrawRange(0,filled*24);
    }
    prev=next;last=p.s;
  };
}

export class World {
  constructor(canvas,quality){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.quality=graphics(quality);this.renderer.shadowMap.type=T.PCFShadowMap;
    this.cam=new T.PerspectiveCamera(50,1,.055,750);
    this.t=0;this.preview=0;this.zoom=0;this.resize();
    window.addEventListener('resize',()=>this.resize());
  }
  resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    this.renderer.setPixelRatio(pixelRatio(this.quality,w,h,window.devicePixelRatio));
    this.renderer.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
  }
  setQuality(level,p){
    this.quality=graphics(level);this.resize();this.prepare(p,true);
  }
  prepare(p,rebuild=false){
    if(!rebuild && this.scene && p.id===this.id)return;
    if(this.scene)dispose(this.scene);
    const scene=this.scene=new T.Scene(),id=this.id=p.id,palette=light[id];
    scene.fog=new T.FogExp2(palette.fog,.014);
    this.renderer.shadowMap.enabled=!!this.quality.shadow;
    this.sun=sunlight(scene,id,this.quality);
    this.sky=skyline(scene,id);this.track=new Piste(scene,id,p.objects,this.quality);
    this.boarder=new Boarder(scene,this.quality);
    this.powder=new Powder(scene,id,this.quality);this.trail=tracks(scene,id,palette);
  }
  draw(p,state,input,dt){
    const menu=state==='menu',cam=this.cam;
    if(state!=='paused')this.t+=dt;
    const t=this.t,s=p.s,x=center(s,p.id)+p.x,y=surface(s,p.x);
    const root=this.boarder.root;
    root.position.set(x,y+p.y+.012,-s);this.boarder.update(p,t,menu,input,this.preview);
    this.sun(x,-s);this.trail(p);
    this.track.board.set(x,-s,this.boarder.pose.rotation.y+this.boarder.turn.rotation.y,p.y);
    this.track.update(s,t);
    const portrait=clamp((1.04-cam.aspect)*1.7,0,1);
    const moving=menu?0:Math.min(1,p.time*.85);
    const compact=innerHeight<540?1:0;
    const inspect=menu?this.zoom:0;
    const pitch=.103+.11*moving+.066*portrait+.06*inspect;
    const d=5.95+1.39*moving+.19*portrait+compact*(1-moving)*.55-(2.77-.38*portrait)*inspect;
    const h=2.265+.14*portrait+moving*1.05-.25*inspect;
    const swing=menu?.085*Math.sin(t*.4):0;
    const shake=p.cool*p.cool;
    const slope=(center(s+9,p.id)-center(s-4,p.id))/13;
    const follow=slope*.8-p.x*.021+p.lean*.115;
    cam.position.set(x-follow*d+swing+Math.sin(t*65)*shake*.13,y+h+p.y*.55,-s+d);
    cam.rotation.order='YXZ';cam.rotation.set(-pitch+.019*p.y+shake*.028*Math.cos(t*75),-Math.atan(follow)+swing/d,-p.lean*.042+shake*.039*Math.sin(t*32));
    cam.fov=50+portrait*8+moving*(4+p.speed*.27+Math.min(1,p.boost)*3);
    cam.updateProjectionMatrix();
    this.sky.update(cam,t);this.powder.update(cam,root.position,t,p,menu,this.renderer.domElement.height*.78);
    this.renderer.render(this.scene,cam);
  }
}
