import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graphics, pixelRatio} from './graphics.mjs';
import * as T from './three.module.js';
import {Boarder} from './character.mjs';
import {Rider} from './game.mjs';

test('quality defaults to high for new games and invalid stored values',()=>{
  for(const saved of [undefined,0,-1,1.5,4,NaN])assert.equal(graphics(saved).level,3);
  for(const n of [1,2,3])assert.equal(graphics(n).level,n);
});

test('preview turntable rotates only in the menu, with continuous lit rider surfaces',()=>{
  const scene=new T.Scene(),p=new Rider(0),rider=new Boarder(scene,graphics(3));
  rider.update(p,1,true,{},0);
  const yaw=rider.pose.rotation.y;
  rider.update(p,1,true,{},Math.PI);
  assert.ok(Math.abs(rider.pose.rotation.y-yaw-Math.PI)<.001);
  rider.update(p,1,false,{},Math.PI);
  assert.equal(rider.pose.rotation.y,1.09);
  let draws=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    draws++;
    for(const name of ['position','normal']){
      const attr=o.geometry.getAttribute(name);
      assert.ok(attr && attr.array.every(Number.isFinite),name);
    }
  });
  assert.ok(draws>0 && draws<20);
  assert.equal(p.s,0);
});

test('quality scales shadows, flurries and render resolution independently of the course',()=>{
  const [low,medium,high]=[1,2,3].map(graphics);
  assert.equal(low.shadow,0);
  assert.ok(medium.shadow>0 && high.shadow>medium.shadow);
  assert.ok(low.flakes<medium.flakes && medium.flakes<high.flakes);
  for(const [w,h,dpr] of [[390,844,3],[1366,768,1],[3840,2160,2]]){
    const ratios=[low,medium,high].map(q=>pixelRatio(q,w,h,dpr));
    assert.ok(ratios[2]>ratios[1] && ratios[1]>ratios[0] && ratios[0]>0);
    assert.ok(w*h*ratios[2]**2<=6e6);
  }
  assert.ok(pixelRatio(high,1920,1080,1)>=1);
});
