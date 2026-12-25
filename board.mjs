import * as T from './three.module.js';
import {Tailor,white,ink,navy,blue,cyan,gold,red} from './tailor.mjs';

function boot(b,s){
  b.place(.38*s,0,0,0,-s*.18);
  b.loft([[.081,0,0],[.083,.129,.215],[.094,.154,.231],[.132,.159,.236,blue],
    [.143,.15,.224],[.144,0,0]],ink,.58);
  b.loft([[.126,.129,.209],[.145,.139,.224,white,-.014],[.167,.14,.22,white,-.014],
    [.182,.138,.227,ink,-.014],[.221,.135,.21,navy,-.019],[.252,.132,.188,navy,-.008],
    [.289,.128,.152,ink,.018],[.36,.131,.14,navy,.032],[.408,.128,.13,ink,.035],[.41,0,0]],navy,.7);
  // Heel cup, adjustable ratchet and contrasting edge tape.
  b.cushion(0,.275,.168,.144,.155,.056,ink,.52,20);
  b.cushion(0,.325,.203,.114,.088,.026,blue,.6,18);
  b.cushion(0,.344,.229,.085,.045,.012,ink,.5);
  b.cushion(0,.331,.242,.047,.012,.006,white,.42);
  b.cushion(0,.256,.224,.151,.024,.018,red,.46);
  b.cushion(0,.198,.208,.148,.024,.021,0x1da8b7,.43);
  for(const a of [-1,1]){
    b.cushion(.14*a,.211,.065,.023,.078,.133,navy,.6);
    b.cushion(.161*a,.214,.075,.011,.028,.028,white);
    b.cushion(.169*a,.214,.075,.008,.015,.015,ink);
    b.cord([[.142*a,.16,-.168],[.116*a,.22,-.144],[.06*a,.269,-.128],[0,.28,-.13]],.025,ink);
    b.cord([[.133*a,.174,-.119],[.084*a,.253,-.083],[0,.299,-.084]],.014,0x42708a);
  }
  b.cushion(.147*s,.222,-.135,.039,.032,.053,gold,.44);
  b.cushion(0,.302,-.101,.073,.028,.027,ink,.6);
}

export function board(parent,level){
  const b=new Tailor(level),count=level===1?48:92;
  // A continuous sidecut and curved tips; graphics sit directly in the deck surface.
  const deck=[[-1,-.033,ink],[-1,-.011,red],[-.993,0,ink],[-.944,.003,cyan],[-.89,.003,0x087887],
    [.89,.003,0x25dbdf],[.944,.003,cyan],[.993,0,ink],[1,-.011,red],[1,-.033,red],[.982,-.046,red],[-.982,-.046,red]];
  b.grid(count+1,deck.length,true,(j,i)=>{
    const x=1.125*Math.sin(Math.PI*(i/count-.5)),r=Math.abs(x);
    const width=(.224+.042*x*x)*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(r-.882)/.243),2)));
    const [u,h,c]=deck[j],y=.078+Math.max(0,r-.73)**2*1.42;
    const stripe=r>.996?red:(r>.908&&r<.945 || r>.74&&r<.81 || r>.85&&r<.87)?ink:r>.68?cyan:c;
    b.vertex(x,y+h,width*u,j===4||j===5?stripe:c);
  });
  for(const s of [-1,1])boot(b,s);
  b.sew(parent,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:55,specular:0x50545b}));
}
