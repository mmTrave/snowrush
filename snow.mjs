import * as T from './three.module.js';
import {rgb} from './mesh.mjs';

// The surface stays in world space; only the combed lanes follow the piste centreline.
export function snowCover(root,b,offsets,p,q,board){
  const geo=b.geometry();
  geo.setAttribute('lane',new T.Float32BufferAttribute(offsets,1));
  geo.computeVertexNormals();
  const mat=new T.ShadowMaterial({transparent:false,vertexColors:true});
  mat.defines={DETAIL:q.level};
  mat.onBeforeCompile=shader=>{
    const vector=c=>new T.Vector3().fromArray(rgb(c).toArray());
    shader.uniforms.tint={value:vector(p.shade).divide(vector(p.snow))};
    shader.uniforms.board={value:board};
    shader.vertexShader=`attribute float lane;varying vec3 field,albedo;\n`+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      field=vec3(position.xz,lane);albedo=color;`);
    shader.fragmentShader=shader.fragmentShader.replace('void main() {',`
      varying vec3 field,albedo;
      uniform vec3 tint;
      uniform vec4 board;
      float grain(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float drift(vec2 xy){
        vec2 i=floor(xy),f=fract(xy);f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
      }
      void main(){`).replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',`
      vec2 uv=field.xy;
      float range=length(uv-cameraPosition.xz);
      float groomed=1.-smoothstep(7.,9.6,abs(field.z));
      float clouds=drift(uv*.25);
      float wind=drift(vec2(uv.x*1.6+uv.y*.8,uv.y*6.)+clouds*3.);
      float troughs=(.7-clouds)*.14+(.55-wind)*.12*(1.-.46*groomed);
      float shade=(1.-getShadowMask())*(1.-smoothstep(15.,25.,range));
      vec2 delta=uv-board.xy;
      float sn=sin(board.z),cs=cos(board.z);
      vec2 below=vec2(dot(delta,vec2(cs,-sn)),dot(delta,vec2(sn,cs)));
      float contact=exp(-dot(below*below,vec2(1.9,13.)))*exp(-board.w*2.);
      float ambient=.3*contact;
      #if DETAIL == 1
        ambient+=.31*exp(-dot(delta-.52,delta-.52)*1.75)*exp(-board.w);
      #endif
      float sparkle=0.;
      #if DETAIL >= 2
        float line=field.z*10.+clouds*.6;
        float fading=1.-smoothstep(.18,.47,fwidth(line));
        float groove=sin(line*6.28318);
        troughs+=(.022+groove*.035+groove*groove*.013)*fading*groomed*smoothstep(.15,.55,wind*.24+clouds);
        vec2 crystal=uv*44.;
        float aa=1.-smoothstep(.45,1.6,max(fwidth(crystal.x),fwidth(crystal.y)));
        float n=drift(crystal);
        troughs+=aa*(n-.5)*.21;
        #if DETAIL == 3
          vec2 cell=uv*13.;
          vec2 seed=floor(cell);
          float gem=grain(seed);
          vec2 pt=(fract(cell)-.2-.6*vec2(grain(seed+.3),grain(seed+.7)))/max(fwidth(cell),vec2(.015));
          float twinkle=.5+.5*cos(range*2.5+gem*1300.);
          sparkle=step(.968,gem)*exp(-dot(pt,pt)*.7)*twinkle*(1.-smoothstep(6.,12.,range));
        #endif
      #endif
      vec3 col=albedo*(1.-troughs)*mix(vec3(1.),tint,.86*shade)*(1.-ambient);
      col+=vec3(.78,.95,1.)*sparkle*(1.-.65*shade);
      gl_FragColor=vec4(col,1.);`);
  };
  const snow=new T.Mesh(geo,mat);snow.receiveShadow=true;root.add(snow);
}
