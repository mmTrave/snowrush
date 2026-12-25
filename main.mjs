import {Rider,courses,dt} from './game.mjs';
import {World} from './world.mjs';
import {Sound} from './audio.mjs';
import {icons} from './icons.mjs';

const $=s=>document.querySelector(s),text=(s,t)=>{const el=$(s);if(el.textContent!==String(t))el.textContent=t;};
const icon=(el,name)=>el.innerHTML=`<svg viewBox="0 0 24 24" class="icon" aria-hidden="true">${icons[name]}</svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
const scores=n=>String(n).padStart(6,'0');
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}.${Math.floor(t*10)%10}`;
const read=key=>{try{return Number(localStorage.getItem('snowrush.'+key))||0;}catch{return 0;}};
const write=(key,value)=>{try{localStorage.setItem('snowrush.'+key,String(value));}catch{}};
const audio=new Sound(!read('muted')),records=courses.map((_,i)=>read('best'+i));
let world;
try {world=new World($('#world'),read('quality'));}catch(e){$('#error').hidden=false;throw e;}
let p,state='menu',index=0,acc=0,last=0,toast=0,clickJump=false;
const quality=$('#quality'),options=$('#qualityOptions');
$('#pausedQuality').append(...Array.from(options.children,child=>child.cloneNode(true)));
function showQuality(open){
  options.hidden=!open;quality.setAttribute('aria-expanded',String(open));
}
function markQuality(){
  quality.title=`画质：${['低','中','高'][world.quality.level-1]}`;
  for(const b of document.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(+b.dataset.level===world.quality.level));
}
markQuality();
quality.onclick=()=>showQuality(options.hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#quality,#qualityOptions'))showQuality(false);});
document.addEventListener('focusin',e=>{if(!e.target.closest('#quality,#qualityOptions'))showQuality(false);});
for(const b of document.querySelectorAll('[data-level]'))b.onclick=()=>{
  const level=+b.dataset.level;
  if(world.quality.level!==level){
    world.setQuality(level,p);write('quality',level);markQuality();
    if(state==='paused')world.draw(p,state,{},0);
  }
  if(state==='menu'){showQuality(false);quality.focus({preventScroll:true});}
};
const keys=new Set(),touch=new Map();
const canvas=$('#world');
let drag=null;
canvas.addEventListener('touchmove',e=>{
  if(state==='menu' && drag && e.cancelable)e.preventDefault();
},{passive:false});
canvas.onpointerdown=e=>{
  if(state!=='menu'||!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,angle:world.preview,id:e.pointerId};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(state==='menu'&&drag?.id===e.pointerId){
    world.preview=drag.angle+(e.clientX-drag.x)*Math.PI/Math.min(290,innerWidth*.53);
  }
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.ondblclick=()=>{world.preview=world.zoom=0;};
canvas.onwheel=e=>{
  if(state!=='menu' || e.ctrlKey)return;
  e.preventDefault();
  world.zoom=Math.max(0,Math.min(1,world.zoom-Math.sign(e.deltaY)*.2));
};
const press=k=>keys.has(k)||[...touch.values()].includes(k);
function resetInput(){keys.clear();touch.clear();clickJump=false;document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));}
function setState(next){
  drag=null;if(next!=='menu')world.preview=world.zoom=0;
  state=next;document.body.dataset.state=next;
  showQuality(false);quality.hidden=next!=='menu';$('#pausedQuality').hidden=next!=='paused';
  const overlay=state==='paused'||state==='finish';
  $('.homeScreen').hidden=next!=='menu';$('#hud').hidden=next==='menu'||next==='finish';
  $('#pause').hidden=next!=='run';$('#overlay').hidden=!overlay;$('.tools').hidden=overlay;
  $('#result').hidden=next!=='finish';
  if(overlay){
    text('#heading',state==='paused'?'暂停滑行':'完成滑行');
    text('#map',`${p.course.name} · ${p.course.length.toLocaleString('en-US')} M`);
    text('#continue span',state==='paused'?'继续滑行':'下一赛道');
    icon($('#continue i'),state==='paused'?'play':'chevrons-right');
  }
  resetInput();document.activeElement?.blur();acc=0;
  audio.update(p,false);
}
function select(id){
  index=(id+courses.length)%courses.length;
  p=new Rider(index);world.prepare(p);const c=p.course;
  text('#courseName',c.name);text('#grade',c.difficulty);text('#meters',c.length.toLocaleString('en-US')+' M');
  $('#grade').style.background=['#058663','#1262b5','#b73a32'][index];text('#record',scores(records[index]));
  setState('menu');
}
function start(){
  audio.unlock();p=new Rider(index);world.prepare(p);setState('run');
  toast=0;$('#toast').style.opacity=0;audio.play('start');hud();
}
function pause(){if(state==='run')setState('paused');else if(state==='paused')setState('run');}
function advance(){if(state==='paused')pause();else{select(index+1);start();}}
function finish(){
  const best=records[index];
  if(p.score>best){records[index]=p.score;write('best'+index,p.score);}
  setState('finish');
  text('#total',scores(p.score));text('#elapsed',clock(p.time));text('#passed',`${p.gates}/${p.gateCount}`);
  text('#streak',p.maxCombo);text('#tricks',p.tricks);
  text('#status',`${p.score>best?'刷新个人最佳':'个人最佳 '+scores(best)} · ${p.score>=p.course.goal?'金牌':p.score>=p.course.goal*.58?'银牌':'铜牌'}`);
}
function hud(){
  text('#score',scores(p.score));text('#flags',p.gates+' / '+p.gateCount);text('#timer',clock(p.time));
  text('#speed',Math.round(p.speed*3.6));$('.meter i').style.width=Math.min(100,p.speed/34*100)+'%';
  text('#distText',`${Math.floor(p.s)} / ${p.course.length} M`);$('#fill').style.width=(p.s/p.course.length*100)+'%';
  $('#flash').style.opacity=p.cool*.75;$('#toast').style.opacity=toast>p.time?1:0;
}
function react(e){
  audio.play(e.type);
  if(e.type==='finish'){finish();return;}
  const label={gate:p.combo>1?`${p.combo} 连击`:'穿越旗门',miss:'错过旗门',trick:e.big?'飞跃转体 360°':'转体 360°',crash:'撞击减速',launch:'腾空'}[e.type];
  if(label){
    toast=p.time+(e.type==='launch'?.54:1.05);
    $('#toast').innerHTML=label+(e.points?`<b>+${e.points}</b>`:'');
  }
}
function bind(s,listener){$(s).addEventListener('click',listener);}
function change(dir){audio.unlock();audio.play('menu');select(index+dir);}
bind('#prev',()=>change(-1));bind('#next',()=>change(1));bind('#start',start);bind('#retry',start);
bind('#pause',pause);bind('#continue',advance);bind('#exit',()=>select(index));
function tool(s,name,label){icon($(s),name);$(s).title=label;$(s).setAttribute('aria-label',label);}
function soundIcon(){tool('#sound',audio.on?'volume-2':'volume-x',audio.on?'关闭声音':'开启声音');}
soundIcon();
bind('#sound',()=>{audio.toggle();audio.play('menu');soundIcon();write('muted',Number(!audio.on));});
$('#full').hidden=!document.fullscreenEnabled;
bind('#full',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{$('#full').hidden=true;}
});
document.addEventListener('fullscreenchange',()=>tool('#full',document.fullscreenElement?'minimize':'maximize',document.fullscreenElement?'退出全屏':'全屏'));
const controls={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'tuck',KeyW:'tuck',ArrowDown:'brake',KeyS:'brake',Space:'jump',KeyX:'trick',ShiftLeft:'trick',ShiftRight:'trick'};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.code;
  if(!options.hidden && k==='Escape'){showQuality(false);quality.focus();return;}
  if((k==='Enter'||k==='Space') && document.activeElement?.tagName==='BUTTON' && document.activeElement.matches(':focus-visible'))return;
  if(controls[k]||k==='Enter')e.preventDefault();
  if(e.repeat)return;
  if(k==='KeyM')$('#sound').click();
  if(k==='KeyF')$('#full').click();
  if(k==='KeyR'&&state!=='menu'){start();return;}
  if(k==='Escape'||k==='KeyP'){pause();return;}
  if(state==='menu'){
    if(k==='Space'||k==='Enter')start();
    if(controls[k]==='left')change(-1);
    if(controls[k]==='right')change(1);
  }else if(state==='run'){
    if(controls[k])keys.add(controls[k]);
    if(k==='Space')clickJump=true;
  }else if(k==='Enter'||k==='Space')advance();
});
window.addEventListener('keyup',e=>keys.delete(controls[e.code]));
for(const el of document.querySelectorAll('[data-action]')){
  el.onpointerdown=e=>{
    e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('pressed');touch.set(e.pointerId,el.dataset.action);
    if(el.dataset.action==='jump')clickJump=true;
  };
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{el.classList.remove('pressed');touch.delete(e.pointerId);};
}
const loseFocus=()=>{if(state==='run')pause();resetInput();};
window.addEventListener('blur',loseFocus);document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});
window.addEventListener('resize',()=>{if(state==='paused'||state==='finish')world.draw(p,state,{},0);});
function frame(now){
  const elapsed=Math.min(.12,(now-last)/1000);last=now;
  const input={turn:Number(press('right'))-Number(press('left')),jump:press('jump')||clickJump,trick:press('trick')||press('jump'),brake:press('brake'),tuck:press('tuck')};
  if(state==='run'){
    acc+=elapsed;
    while(acc>=dt && state==='run'){
      acc-=dt;
      for(const ev of p.step(input))react(ev);
      clickJump=false;
    }
    hud();audio.update(p,state==='run');
  }
  if(state!=='paused' && state!=='finish')world.draw(p,state,input,elapsed);
  requestAnimationFrame(frame);
}
select(0);requestAnimationFrame(frame);
