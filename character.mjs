import {group,tau} from './mesh.mjs';
import {clamp} from './game.mjs';
import {board} from './board.mjs';
import {hat} from './head.mjs';
import {arm,jacket,pants} from './outfit.mjs';
import {scarf} from './scarf.mjs';

export class Boarder {
  constructor(scene,{level}){
    this.root=group(scene);this.turn=group(this.root);this.pose=group(this.turn);
    board(this.pose,level);
    this.body=group(this.pose,0,.801,0);jacket(this.body,level);
    this.head=group(this.body,0,.873,-.05);hat(this.head,level);
    this.legs=[];this.arms=[];
    for(const s of [-1,1]){
      const leg=group(this.pose,s*.38,.35,0);
      pants(leg,s,level);this.legs.push(leg);
      const shoulder=group(this.body,s*.325,.468,-.022);
      arm(shoulder,s,level);this.arms.push(shoulder);
    }
    this.scarf=scarf(this.body,level);
  }
  update(p,t,menu,input,preview=0){
    const wave=Math.sin(t*2.1),lean=p.lean,air=clamp(p.height,0,1),shock=p.cool;
    this.pose.rotation.y=(menu?Math.PI+.41+preview:1.09)-lean*.5;
    this.turn.rotation.y=p.spin*tau;
    this.turn.rotation.x=-air*.16+shock*.32;
    this.turn.rotation.z=-lean*.049+air*.167*Math.sin(p.air*5.3)+shock*.26*Math.sin(t*20);
    const tuck=!menu && (input.brake||input.tuck);
    const crouch=1-.19*air-.4*p.bounce-.22*shock-(tuck?.19:0)+(menu?.024*wave:.014*Math.sin(t*11));
    this.legs.forEach(leg=>leg.scale.y=crouch);
    this.body.position.y=.345+.456*crouch;
    this.body.rotation.set(-.12-air*.19-(tuck?.31:0)-shock*.32,menu?.21:-.58,-.15*lean-.04*wave);
    this.body.position.x=.057*lean;
    this.head.rotation.set(.064+wave*.025,menu?-1.11+.16*Math.sin(t*.91):-.42-lean*.22,.042*wave);
    this.arms.forEach((arm,i)=>{
      const s=i*2-1;
      arm.rotation.z=s*(menu?.086+.046*wave+.13*s:.24+.43*air)+lean*.38;
      arm.rotation.x=.16+s*.27+Math.sin(t*2+i)*.065-(tuck?.55:0);
    });
    this.scarf(menu,t,lean);
  }
}
