export class Sound {
  constructor(on){this.on=on;}
  unlock(){
    if(!this.on)return;
    if(this.ctx){this.ctx.resume().catch(()=>{});return;}
    if(!window.AudioContext)return;
    const c=this.ctx=new AudioContext();
    this.master=c.createGain();this.master.gain.value=.42;this.master.connect(c.destination);
    const data=c.createBuffer(1,c.sampleRate*2,c.sampleRate),ch=data.getChannelData(0);
    for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
    const wind=c.createBufferSource();wind.buffer=data;wind.loop=true;
    this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=360;
    this.hiss=c.createGain();this.hiss.gain.value=0;
    wind.connect(this.filter);this.filter.connect(this.hiss);this.hiss.connect(this.master);wind.start();
    this.beat=0;this.next=0;
  }
  toggle(){this.on=!this.on;this.unlock();if(this.ctx)this.master.gain.setTargetAtTime(this.on?.42:0,this.ctx.currentTime,.016);}
  note(hz,volume,duration,delay=0,type='sine',end=hz){
    if(!this.ctx || !this.on)return;
    const c=this.ctx,t=c.currentTime+delay,osc=c.createOscillator(),g=c.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(g);g.connect(this.master);osc.start(t);osc.stop(t+duration+.01);
  }
  play(event){
    const chords={start:[392,523,784],gate:[880,1318],finish:[523,659,784,1047,1568],trick:[659,988,1318],menu:[554,830],launch:[330,494,740]};
    if(chords[event])chords[event].forEach((n,i)=>this.note(n,.27,.38,i*.083));
    if(event==='jump')this.note(215,.18,.28,0,'sine',675);
    if(event==='land')this.note(105,.38,.23,0,'triangle',35);
    if(event==='crash')this.note(166,.46,.47,0,'sawtooth',32);
    if(event==='miss')this.note(314,.14,.27,0,'sine',165);
  }
  update(p,active){
    if(!this.ctx)return;
    const c=this.ctx,t=c.currentTime;
    const strength=active?p.speed/26:0;
    this.hiss.gain.setTargetAtTime(strength*(p.height?.18:.56)+p.bounce*.55*strength,t,.085);
    this.filter.frequency.setTargetAtTime(290+Math.abs(p.lean)*720+(p.cool>0?2050:0),t,.086);
    if(!active||!this.on)return;
    if(this.next<t)this.next=t+.03;
    while(this.next<t+.14){
      const i=this.beat++%64,d=this.next-t;
      const chord=[[146.83,220,293.66,369.99,440],[110,164.81,220,277.18,329.63],[123.47,185,246.94,293.66,369.99],[98,146.83,196,246.94,293.66]][i>>4];
      if(i%4===0)this.note(135,.31,.22,d,'sine',44);
      if(i%4===2)this.note(chord[0],.15,.32,d,'triangle');
      if(i%8===0||i%8===3||i%8===6)this.note(chord[[2,3,4,1,4,3,2,3][i%8]]*2,.073,.5,d);
      if(i%8===4)this.note(246,.054,.12,d,'triangle',160);
      this.next+=.126-p.id*.008;
    }
  }
}
