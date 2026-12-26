// Run with node tests/turnaround.cjs.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('../vendor/three.min.js');
require('../tracks.js');
require('../race.js');

const dt=1/120;
function drive(track,s,speed=10){
  const g=new Race(track,true,()=>{});
  const yaw=track.at(s).yaw;
  Object.assign(g.p,{s,speed,yaw,velocity:yaw});
  g.time=4;
  return g;
}
for(const [id] of routes.entries()){
  const t=buildTrack(id);
  for(const right of [false,true])for(const assist of [false,true]){
    const g=drive(t,28),p=g.p;
    const alignment=()=>Math.cos(p.velocity-t.at(p.s,p.branch).yaw);
    for(const sign of [-1,1]){
      for(let i=0;i<220&&sign*alignment()<.995;i++){
        g.step(dt,{gas:true,right,left:!right},assist);
        assert.equal(p.hit,0,'turn should fit across a straight');
      }
      assert.ok(sign*alignment()>=.995,'steering through 180 degrees');
      const from=p.s;
      for(let i=0;i<12;i++)g.step(dt,{gas:true},assist);
      assert.ok(sign*(p.s-from)>0);
    }
  }

  // Drive back through the start and beyond the former 44 m limit.
  const g=drive(t,2,33),p=g.p;
  p.velocity=p.yaw+=Math.PI;
  for(let i=0;i<180;i++)g.step(dt,{gas:true},true);
  assert.ok(p.s < -44 && !g.finished && g.lap===1 && !g.splits.length);
  const saved=p.s;
  g.reset();
  assert.equal(p.s,saved);
  assert.equal(p.velocity,t.at(saved).yaw);
  for(let i=0;i<300;i++)g.step(dt,{gas:true},true);
  assert.ok(p.s>0 && g.lap===1 && !g.splits.length);

  // Reversing across the lap boundary and recrossing cannot grant a lap.
  const lap=drive(t,t.length-.05,20);
  lap.step(dt,{gas:true},true);
  assert.equal(lap.lap,2);
  for(let j=0;j<2;j++){
    lap.p.velocity+=Math.PI;
    for(let i=0;i<24;i++)lap.step(dt,{gas:true},true);
  }
  assert.ok(lap.p.s>t.length && !lap.finished && lap.splits.length===1);

  for(const f of t.forks)for(const branch of [0,f.side]){
    const reverse=drive(t,f.end-t.length+.05,20);
    const car=reverse.p;
    car.lane=(branch||-f.side)*t.width*.25;
    car.velocity+=Math.PI;
    reverse.step(dt,{gas:true},true);
    assert.equal(car.branch,branch);
    assert.ok(Math.abs(car.lane)<.01 && !car.hit);
    car.s=f.start-t.length+.05;
    car.velocity=f.at(f.start,branch).yaw+Math.PI;
    reverse.step(dt,{gas:true},true);
    assert.ok(!car.branch && !car.hit);
  }
  console.log(t.name,'turns, reverse travel and lap accounting OK');
}
