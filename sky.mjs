import * as T from './three.module.js';
import {random,clamp} from './game.mjs';
import {Batch,group,shade,rgb,mix,tau} from './mesh.mjs';

export const light=[
  {sky:0x0452ad,mid:0x47b3fa,horizon:0xe3f9ff,sun:0xfffbd9,fog:0xc0e4ff,
    snow:0xf2fbff,shade:0x98bde8,deep:0x607fb1,rock:0x335b91,ice:0xa2cdf7,fir:0x06475a},
  {sky:0x313677,mid:0xf48281,horizon:0xffde91,sun:0xfff2aa,fog:0xffbcad,
    snow:0xffdfbe,shade:0xb5a4d2,deep:0x6264a0,rock:0x574b8a,ice:0xe8aac4,fir:0x292954},
  {sky:0x06132f,mid:0x163869,horizon:0x70dddc,sun:0xc4ffff,fog:0x5596b2,
    snow:0x84b6e2,shade:0x4a75b2,deep:0x25386a,rock:0x142957,ice:0x468fbb,fir:0x0a1c38},
];

function skyDome(root,id,p){
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    uniforms:{high:{value:rgb(p.sky)},mid:{value:rgb(p.mid)},low:{value:rgb(p.horizon)},sun:{value:rgb(p.sun)},hour:{value:id},t:{value:0},sunLevel:{value:.266}},
    vertexShader:`varying vec3 dir;
      void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 dir;uniform vec3 high,mid,low,sun;uniform float hour,t,sunLevel;
      float hash(vec2 p){return fract(sin(dot(p,vec2(57.7,137.1)))*43758.5453);}
      float noise(vec2 p){
        vec2 k=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(k),hash(k+vec2(1,0)),u.x),mix(hash(k+vec2(0,1)),hash(k+1.),u.x),u.y);
      }
      void main(){
        vec3 d=normalize(dir);float y=d.y;
        vec3 c=mix(low,mid,smoothstep(-.03,.19,y));
        c=mix(c,high,smoothstep(.1,.39,y));
        vec2 uv=d.xy/max(.18,-d.z);
        float r=length(uv-vec2(-.121,hour==1.?.207:sunLevel));
        if(hour==2.){
          for(int i=0;i<3;i++){
            float k=float(i);
            float x=uv.x+uv.y*.17+k*.38+.017*sin(uv.x*18.+.4*t);
            float a=.197+.056*k+.033*sin(11.*x+t*.1)+.056*sin(4.*x-t*.2)+.014*sin(x*17.);
            float v=uv.y-a;
            float threads=noise(vec2(x*182.+t*.88,uv.y*3.));
            float w=exp(-max(v,0.)*16.)*smoothstep(-.013,.008,v)*(.44+.55*threads);
            c+=mix(vec3(.01,.96,.59),vec3(.34,.055,.94),smoothstep(.0,.098,v+.019*k))*w/(k+1.);
          }
          vec2 cell=uv*145.;float star=hash(floor(cell));
          c+=smoothstep(.992,1.,star)*(1.-smoothstep(.015,.19,length(fract(cell)-.5)))*.9;
        } else {
          vec2 st=vec2(uv.x+.002*t,uv.y+.055*uv.x)*vec2(4.,28.);
          st.y+=noise(st*.68)*.35;
          float n=noise(st)*.5+noise(st*2.1)*.27+noise(st*5.)*.15+noise(st*11.)*.08;
          float clouds=smoothstep(.535,.695,n)*.78+smoothstep(.38,.8,n)*.16;
          vec3 mist=hour==1.?mix(vec3(.8,.16,.18),vec3(1.23,.73,.3),smoothstep(.5,.71,n)):mix(vec3(.55,.76,.99),vec3(1.),smoothstep(.48,.69,n));
          c=mix(c,mist,clouds*(1.-smoothstep(.17,.46,y)));
        }
        c+=sun*exp(-r*(hour==2.?19.:12.))*(hour==2.?.26:.48);
        c+=sun*.54*exp(-abs(r-.023)*71.);
        c=mix(c,sun*1.86,1.-smoothstep(.024,.026,r));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  const sky=new T.Mesh(new T.SphereGeometry(600,36,22),material);
  sky.renderOrder=-100;root.add(sky);return material;
}

// Offset ridge lines keep snow ledges and exposed cliff faces continuous down each peak.
function peak(b,rng,p,x,z,height,width,haze){
  const sides=haze<.2?61:28, layers=haze<.2?22:12;
  const ridges=Array.from({length:sides},(_,i)=>.81+rng()*.25+Math.sin(5*tau*i/sides)*.13);
  const drift=(rng()-.5)*width*.7;
  const col=(a,c,d,j,i)=>{
    const u=new T.Vector3(...c).sub(new T.Vector3(...a));
    const v=new T.Vector3(...d).sub(new T.Vector3(...a));
    const n=u.cross(v).normalize();if(n.y<0)n.negate();
    const sun=-n.x*.85+n.y*.48+n.z*.13;
    const snow=n.y>.51+(.19-rng()*.25)+(j-6)*.009 || j<=2;
    let color=snow ? mix(p.ice,p.snow,clamp(sun*2+.15,0,1)):mix(p.rock,p.ice,clamp(sun*.76+.12,0,1));
    if(sun<.08)color=shade(color,.68+sun*.26);
    color=shade(color,.93+rng()*.14);
    const fog=mix(color,p.fog,haze+(1-haze)*Math.pow(j/layers,1.45)*.86);
    b.tri(a,c,d,fog);
  };
  let previous;
  for(let j=0;j<=layers;j++){
    const points=[];
    for(let i=0;i<sides;i++){
      const angle=tau*i/sides+.12*Math.sin(j*.39);
      const f=j===0?0:(j+(rng()-.5)*.75)/layers;
      const r=width*(ridges[i]+(rng()-.5)*.11)*Math.pow(f,.94);
      const crag=Math.min(.33,f)*height*(.26*Math.sin(angle*3.+x)+.08*Math.sin(angle*8.+j*.3));
      points.push([x+r*Math.cos(angle)+f*drift+width*.064*Math.sin(f*9),height-(height+16)*f+crag,z+r*Math.sin(angle)*.72]);
    }
    if(j) for(let i=0;i<sides;i++){
      const k=(i+1)%sides;
      if(j>1)col(previous[i],previous[k],points[i],j,i);
      col(points[i],points[k],previous[k],j,i);
    }
    previous=points;
  }
}

export function skyline(scene,id){
  const root=group(scene),p=light[id],b=new Batch(),rng=random(211+id);
  const sky=skyDome(root,id,p);
  for(let i=-8;i<=8;i++) peak(b,rng,p,i*41,-298,26+rng()*36,61+rng()*20,.42);
  for(const args of [[-244,-160,43,89],[-153,-205,48,76],[-107,-210,32,60],[-45,-215,43,66],[-25,-190,31,45],[9,-182,22,47],[38,-226,56,72],[78,-210,36,54],[126,-195,47,72],[177,-180,41,82],[258,-170,65,103]]){
    peak(b,rng,p,...args,.16);
  }
  for(let side of [-1,1])for(let i=0;i<6;i++){
    peak(b,rng,p,side*(50+i*31),-130+5*i,6+i*4+rng()*7,42,.3);
  }
  b.mesh(root,{fog:false});
  return {root,update(cam,t){
    root.position.copy(cam.position);sky.uniforms.t.value=t;
    sky.uniforms.sunLevel.value=.266-.053*clamp((1.14-cam.aspect)*2,0,1);
  }};
}
