export const dt = 1/120;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const courses=[
  {name:'云杉山谷', difficulty:'初级', length:1200, speed:20, goal:6000},
  {name:'落日山脊', difficulty:'中级', length:1650, speed:23, goal:9200},
  {name:'极光冰川', difficulty:'高级', length:2100, speed:26, goal:13500},
];

export function random(seed){
  let n=seed|0;
  return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
}

export function center(s,id){
  return (1+.28*id)*(8*Math.sin(s/51)+4*Math.sin(s/28))*(1-Math.exp(-Math.max(s,0)/44));
}
export const surface=(s,x)=>.36*Math.cos(s/16)+.75*Math.cos(s/35)+x*x*.0016;
export const gateWidth=2.9, rampWidth=2.15, rampLength=6, rampHeight=1.05;

export function layout(id){
  const rng=random(id+921), out=[];
  let last=0, lastS=0;
  for(let i=0,s=24; s<courses[id].length-24; i++,s+=Math.round(62-id*8+rng()*14)){
    const x=i===0?0:(i%2?-1:1)*(2.6+id*.45+rng()*2.5);
    out.push({kind:'gate',s,x});
    if(i>0 && (i%3===1 || (id===2 && i%3===2))){
      out.push({kind:'ramp',s:lastS+Math.round((s-lastS)*.42),x:(last+x)*.5});
    }
    if(i>1){
      const pos=lastS+Math.floor((s-lastS)*.55);
      out.push({kind:'rock',s:pos,x:(i%3===1?5.6:1.8+rng()*4)*Math.sign(last)});
      if(id>0 && i%2===0) out.push({kind:'rock',s:pos-5,x:Math.sign(x)*6.6});
      if(i%4===3) out.push({kind:'rock',s:pos+7,x:0});
    }
    last=x; lastS=s;
  }
  return out.sort((a,b)=>a.s-b.s);
}

export class Rider {
  constructor(id,objects=layout(id)){
    this.id=id; this.course=courses[id]; this.objects=objects;
    this.gateCount=objects.filter(o=>o.kind==='gate').length;
    this.s=0; this.x=0; this.speed=7; this.vx=0; this.lean=0;
    this.height=0; this.vy=0; this.air=0; this.spin=0; this.spinning=false;
    this.next=0; this.cool=0; this.bounce=0; this.boost=0; this.jumpHeld=false;
    this.time=0; this.falls=0; this.combo=0; this.maxCombo=0;
    this.gates=0; this.tricks=0; this.points=0; this.done=false;
  }
  get score(){return Math.round(this.s)+this.points;}
  get ramp(){
    const ob=this.objects[this.next];
    return ob?.kind==='ramp' && Math.abs(ob.x-this.x)<rampWidth ?
      clamp(1-(ob.s-this.s)/rampLength,0,1)*rampHeight:0;
  }
  get y(){return this.height || this.ramp;}
  step({turn=0,brake=false,jump=false,trick=false,tuck=false}){
    if(this.done)return [];
    const events=[];
    this.time+=dt;
    this.cool=Math.max(0,this.cool-dt);
    this.bounce=Math.max(0,this.bounce-dt);
    this.boost=Math.max(0,this.boost-dt);
    const target=brake ? 8 : this.course.speed+(this.boost>0?6:0)+(tuck?4:0)-Math.abs(this.lean)*2;
    this.speed+=(target-this.speed)*dt*(brake?2:.68);
    const dir=this.cool>.45 ? 0 : turn;
    this.lean+=(dir-this.lean)*dt*8;
    this.vx+=(dir*(this.speed*.21+6)-this.vx)*dt*(this.height>0?4:9);
    this.x=clamp(this.x+this.vx*dt,-8.7,8.7);
    if(Math.abs(this.x)>=8.7) this.vx=0;
    if(jump && !this.jumpHeld && this.height===0 && !this.cool){
      this.height=this.ramp; this.vy=7.8;
      events.push({type:'jump'});
    }
    this.jumpHeld=jump;
    this.s=Math.min(this.course.length,this.s+this.speed*dt);
    if(this.height>0 || this.vy>0){
      this.vy-=18*dt;
      this.height=Math.max(0,this.height+this.vy*dt);
      this.air+=dt;
      if(trick && !this.spinning && this.vy>-2.5) this.spinning=true;
      if(this.spinning) this.spin=Math.min(1,this.spin+dt*2.45);
      if(!this.height){
        this.vy=0; this.bounce=.27;
        if(this.spin>.95){
          this.tricks++;
          const big=this.air>1;
          const points=big?650:240;
          this.points+=points; this.boost=1.8;
          events.push({type:'trick',points,big});
        } else events.push({type:'land'});
        this.air=this.spin=0; this.spinning=false;
      }
    }
    while(this.next<this.objects.length && this.objects[this.next].s<=this.s){
      const o=this.objects[this.next++], dx=Math.abs(o.x-this.x);
      if(o.kind==='gate'){
        if(dx<gateWidth){
          this.gates++; this.combo++; this.maxCombo=Math.max(this.maxCombo,this.combo);
          const points=150+50*Math.min(this.combo-1,7);
          this.points+=points;
          this.boost=.95;
          events.push({type:'gate',points});
        } else { this.combo=0; events.push({type:'miss'}); }
      } else if(o.kind==='ramp' && dx<rampWidth && this.height<=rampHeight){
        this.height=rampHeight;this.vy=10.6;this.air=0;
        events.push({type:'launch'});
      } else if(o.kind==='rock' && dx<1.22 && this.height<.85 && !this.cool){
        this.speed*=.37; this.cool=.98; this.falls++;
        this.combo=0;this.boost=0;this.vx=Math.sign(this.x-o.x || 1)*6;
        events.push({type:'crash'});
      }
    }
    if(this.s>=this.course.length){
      this.done=true;
      const points=Math.max(0,Math.round(70*(this.course.length/(this.course.speed*.87)-this.time)));
      this.points+=points; events.push({type:'finish',points});
    }
    return events;
  }
}
