import * as T from './three.module.js';
import {Tailor,ink,blue,navy,white,gold,sun,amber,red} from './tailor.mjs';
import {tau,mix} from './mesh.mjs';
import {random} from './game.mjs';

function goggles(b,head){
  // Form the nose bridge and lens over the same curved template, with a raised gasket.
  const lens=new Tailor(b.level);
  const shield=(shell,size,depth,color)=>{
    const n=b.n*2;
    shell.grid(13,n+1,false,(i,j)=>{
      const u=i/n*2-1,v=j/6-1;
      const a=u*1.19*size,bridge=.064*Math.exp(-u*u*42);
      const half=.117*size*Math.pow(1-Math.pow(u,6)*.996,.36);
      const h=.022+v*half+bridge*(.5-.5*v);
      const r=.327+depth-.028*v*v;
      shell.vertex(r*Math.sin(a),h,-r*Math.cos(a),color);
    });
  };
  shield(b,1.1,-.023,ink);shield(b,1.055,-.009,0x182f44);
  shield(b,1.01,.002,gold);shield(lens,.954,.009,white);
  const mirror=new T.ShaderMaterial({side:T.DoubleSide,
    vertexShader:`varying vec3 reflection; varying vec2 local;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        vec3 ray=reflect(normalize(pos.xyz),normalize(normalMatrix*normal));
        reflection=(vec4(ray,0.)*viewMatrix).xyz;
        local=position.xy;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`varying vec3 reflection; varying vec2 local;
      void main(){
        vec3 d=normalize(reflection);float a=atan(d.x,d.z);
        float h=d.y*.66+local.y*1.4;
        float ridge=.08*sin(a*4.)+.036*sin(a*12.)+.022*cos(a*23.);
        vec3 c=mix(vec3(.05,.035,.3),vec3(.023,.32,.92),smoothstep(-.72,.08,h));
        c=mix(c,mix(vec3(.01,1.,1.),vec3(.006,.1,.41),smoothstep(.08,.91,h)),smoothstep(ridge-.018,ridge+.009,h));
        c+=vec3(.36,.7,.82)*exp(-abs(h-ridge)*28.);
        float sun=dot(d,normalize(vec3(-.62,.57,.45)));
        c+=vec3(1.,.95,.7)*pow(max(0.,sun),68.)*1.9;
        float strip=local.x-.54*local.y;
        c+=vec3(.56,.86,1.)*(1.-smoothstep(.018,.022,abs(strip+.112)))*.45;
        c+=vec3(.64,.95,1.)*(1.-smoothstep(.003,.006,abs(strip+.073)))*.55;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  lens.sew(head,mirror);
  for(const s of [-1,1]){
    b.place(.27*s,-.015,.009);
    b.cushion(0,-.035,0,.038,.127,.11,ink,.65,20);
    b.cushion(.02*s,.027,-.047,.034,.068,.109,blue,.44,16);
    b.cushion(.044*s,.032,-.076,.015,.053,.055,gold,.46);
    for(let i=0;i<3;i++)b.cushion(.059*s,.023*i+.007,-.078,.003,.005,.031,navy,.4,8);
  }
  b.place();
}

export function hat(head,level){
  const b=new Tailor(level),rand=random(1998);
  b.cushion(0,-.028,0,.256,.248,.269,0xc66e40,1,b.n);
  b.cushion(0,-.093,-.262,.039,.041,.033,0xe58a52);
  for(let i=-7;i<=7;i++){
    const a=i*.187;b.place(.226*Math.sin(a),-.103,.22*Math.cos(a),-.16*Math.sin(a),a);
    b.cushion(0,0,0,.052,.058+rand()*.038,.047,i%3?0x47262a:0x613525);
  }
  b.place();
  b.loft([[-.221,.148,.158],[-.184,.238,.242],[-.147,.25,.269],[-.12,.253,.278,red],[-.106,.234,.265,red]],0xb92421);
  b.loft([[-.067,.251,.251],[-.031,.273,.275],[.11,.278,.28],[.19,.264,.267],
    [.244,.23,.245,blue,.007],[.295,.182,.195,navy,.015],[.338,.118,.128,blue,.027],[.352,0,0,navy,.037]],navy);
  // Ribbed knit crown and a folded patterned welt.
  const ribs=level===1?24:42;
  for(let i=0;i<ribs;i++){
    const a=tau*i/ribs;
    const pt=(r,h,d)=>[Math.sin(a)*r,h,Math.cos(a)*r+d];
    b.cord([pt(.267,.198,0),pt(.245,.243,.008),pt(.197,.292,.014),pt(.121,.338,.028)],.007,i%2?0x41658a:0x355878,8,5);
  }
  b.loft([[.082,.269,.279],[.1,.288,.29],[.14,.293,.293,blue],[.156,.292,.29,navy],
    [.189,.28,.281,navy],[.203,.275,.273],[.213,.257,.255]],ink);
  for(const [y,r,c] of [[.111,.29,amber],[.123,.293,sun],[.196,.28,sun]]){
    b.loft([[y-.005,r,r],[y+.005,r,r]],c);
  }
  for(let i=0;i<22;i++){
    const a=i*tau/22;
    b.place(.288*Math.sin(a),.16,.288*Math.cos(a),Math.PI*.25,a,-.11);
    b.cushion(0,0,0,.015,.015,.004,i%2?white:gold,.26,8);
  }
  b.place();
  b.loft([[-.059,.26,.257],[-.048,.282,.278,blue],[-.038,.285,.284],[.061,.284,.287],[.072,.282,.285,blue],[.082,.269,.271]],ink);
  for(let h of [-.033,.05])b.loft([[h-.004,.286,.287],[h+.004,.286,.287]],0x5884a3);
  b.cushion(0,.008,.288,.087,.06,.019,blue,.35);
  b.cushion(0,.008,.304,.065,.037,.011,ink,.35);
  b.cushion(0,.008,.316,.013,.035,.005,0x5987a2,.4);
  b.cushion(0,.405,.049,.106,.103,.108,gold,1,20);
  const tufts=level===3?435:184;
  for(let i=0;i<tufts;i++){
    const y=1-2*i/tufts,a=i*2.39996,h=.103+.021*rand();
    b.place(0,.405,.049,Math.acos(y),a);
    b.loft([[.095,.014,.013,gold],[h,.006,.004,mix(gold,sun,rand())],[h+.005,0,0,sun]],gold,1,4);
  }
  b.place();
  goggles(b,head);b.sew(head);
}
