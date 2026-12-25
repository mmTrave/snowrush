import {test} from 'node:test';
import assert from 'node:assert/strict';
import {courses, layout, Rider, dt, center} from './game.mjs';

const run = (player, seconds, input={})=>{
  const events=[];
  for(let i=0;i<Math.round(seconds/dt);i++) events.push(...player.step(input));
  return events;
};

test('three reproducible courses, unobstructed spawning and finish',()=>{
  assert.equal(courses.length,3);
  for(let id=0;id<3;id++){
    const obs=layout(id);
    assert.deepEqual(obs,layout(id));
    assert.ok(obs.filter(o=>o.kind==='gate').length>=10);
    assert.ok(obs.every(o=>o.s>4 && o.s<courses[id].length-20 && Math.abs(o.x)<9));
    assert.ok(Math.abs(center(0,id))<0.01);
    assert.ok(!obs.some(o=>o.kind==='rock' && o.s<55));
    for(const gate of obs.filter(o=>o.kind==='gate')) {
      assert.ok(!obs.some(o=>o.kind==='rock' && Math.abs(o.s-gate.s)<10 && Math.abs(o.x-gate.x)<3));
    }
  }
});

test('carving, braking and edge recovery',()=>{
  const p=new Rider(0,[]);
  run(p,4,{turn:1});
  assert.ok(p.x>=7 && p.x<=9);
  const v=p.speed;
  run(p,1,{turn:-1,brake:true});
  assert.ok(p.x<4 && p.speed<v);
  run(p,4,{turn:-1});
  assert.ok(p.x>=-9 && p.x<=-7);
});

test('passes award a streak just once; misses break it',()=>{
  const p=new Rider(0,[{kind:'gate',s:6,x:0},{kind:'gate',s:12,x:0},{kind:'gate',s:28,x:7}]);
  const events=run(p,1.5);
  assert.equal(p.gates,2);
  assert.equal(p.combo,2);
  assert.ok(events.some(e=>e.type==='gate'));
  run(p,2);
  assert.equal(p.gates,2);
  assert.equal(p.combo,0);
});

test('rocks slow grounded riders and reward timing a jump over them',()=>{
  const rock = {kind:'rock',s:5,x:0};
  const p=new Rider(0,[rock]),q=new Rider(0,[rock]);
  run(p,.7);
  run(q,.7,{jump:true});
  assert.equal(p.falls,1);
  assert.equal(q.falls,0);
  assert.ok(p.speed<q.speed);
  run(q,2,{jump:true});
  assert.equal(q.height,0);
});

test('ramp launch, airborne spin and landing bonus',()=>{
  const p=new Rider(0,[{kind:'ramp',s:9,x:0}]);
  const ev=run(p,3,{trick:true});
  assert.ok(ev.some(e=>e.type==='launch'));
  assert.ok(ev.some(e=>e.type==='trick' && e.points>0));
  assert.equal(p.height,0);
  assert.equal(p.tricks,1);
});

test('each course can finish, including after collisions, and score locks',()=>{
  for(let i=0;i<courses.length;i++){
    const p=new Rider(i);
    const events=run(p,180);
    assert.equal(events.filter(e=>e.type==='finish').length,1);
    assert.ok(p.done && p.score>0 && p.s===courses[i].length);
    const end=JSON.stringify(p);
    run(p,2,{jump:true,turn:1});
    assert.equal(JSON.stringify(p),end);
  }
});
