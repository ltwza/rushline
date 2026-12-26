// Run with node tests/rivals.cjs. All records here are synthetic.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('../vendor/three.min.js');
require('../tracks.js');
require('../race.js');
const dt=1/120;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const create=(track,challenge,solo=false)=>new Race(track,solo,()=>{},undefined,challenge);

function simulate(track,challenge) {
  const g=create(track,challenge);
  const bots=g.cars.slice(1);
  const initial=bots.map(b=>b.lane);
  const previous=bots.map(b=>b.yaw);
  const finished=new Map();
  let usedPad=false,usedNitro=false;
  // A stationary player lets us measure all five opponents to the finish.
  while(bots.some(b=>!b.finishTime) && g.time<track.mainLength*track.laps/35+12){
    g.step(dt,{},true);
    for(const [i,b] of bots.entries()){
      if(b.finishTime && !finished.has(b.i)){
        assert.ok(b.s>=g.finishLine && b.s<g.finishLine+1);
        assert.equal(b.speed,0);
        finished.set(b.i,{...b,padUsed:b.padUsed.slice()});
      }
      assert.ok(Number.isFinite(b.yaw+b.s+b.lane));
      assert.ok(Math.abs(b.lane)<track.width/2 && b.speed<=88);
      if(b.s<=30){
        assert.equal(b.lane,initial[i]);
        assert.equal(b.yaw,track.at(b.s).yaw);
      }
      if(b.s<110)assert.ok(Math.abs(wrap(b.yaw-previous[i]))<.01,'sudden steering at start');
      previous[i]=b.yaw;
      usedPad ||= b.pad>0;
      usedNitro ||= b.boost>0;
    }
  }
  assert.ok(usedPad && usedNitro && bots.every(b=>b.finishTime>0));
  // Wait longer than another lap, then cross with a bigger overshoot
  // than the first arrivals. No rival should move or lose its position.
  for(let j=0;j<track.mainLength/35/dt;j++)g.step(dt,{},true);
  assert.ok(!g.finished && g.rank===6 && g.lap===1);
  for(const b of bots)assert.deepEqual(b,finished.get(b.i));
  g.lap=track.laps;
  g.p.s=g.finishLine-.001;
  g.p.speed=88;
  g.p.velocity=track.at(g.p.s).yaw;
  g.step(dt,{gas:true},true);
  assert.ok(g.finished);
  assert.equal(g.rank,6);
  const order=g.standings();
  assert.equal(order[5].i,0);
  for(const b of order.slice(0,5))assert.deepEqual(b,finished.get(b.i));
  return Math.min(...bots.map(b=>b.finishTime));
}

for(const t of routes.map((_,i)=>buildTrack(i))){
  const best=t.mainLength*t.laps/69;
  const unbeaten={mode:'auto',best,stats:{races:10,solo:4,wins:6}};
  const normal=simulate(t,{mode:'normal'});
  const expert=simulate(t,{mode:'expert'});
  const master=simulate(t,{mode:'master'});
  const auto=simulate(t,unbeaten);
  assert.ok(master<expert && expert<normal);
  assert.ok(Math.abs(auto/best-1)<.04,'auto should challenge a fast driver');
  assert.ok(create(t,unbeaten).pace>create(t,{best,stats:{races:6,wins:0}}).pace);
  assert.equal(create(t,unbeaten).pace,create(t,{best,stats:{races:6,wins:6}}).pace);
  assert.equal(create(t,{...unbeaten,mode:'normal'}).pace,create(t,{}).pace);
  assert.equal(create(t,{best:0}).pace,create(t,{}).pace);
  const solo=create(t,unbeaten,true);
  assert.equal(solo.cars.length,1);
  // Perfect launches can bring the player alongside opponents on the grid.
  const g=create(t,unbeaten);
  g.launch();
  for(let j=0;j<240;j++){
    g.step(dt,{gas:true},true);
    for(const b of g.cars.slice(1)){
      if(b.s<=30)assert.equal(b.yaw,t.at(b.s).yaw);
    }
  }
  console.log(t.name,'normal/expert/master/auto',...[normal,expert,master,auto].map(x=>x.toFixed(2)));
}
