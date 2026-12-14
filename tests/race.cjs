// Run with node tests/race.cjs. All time steps match the browser simulation.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('../vendor/three.min.js');
require('../tracks.js');
require('../race.js');
const dt=1/120;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const tracks=routes.map((_,i)=>buildTrack(i));

// Reproduce a keyboard sequence at the first right turn.
{
  const events=[];
  const g=new Race(tracks[0],true,(name,text)=>events.push(text));
  function drive(n,keys={}){
    for(let j=0;j<n;j++)g.step(dt,{gas:true,...keys},true);
  }
  g.tapGas();
  assert.ok(g.p.mini>0);
  for(let j=0;g.p.s<152&&j<400;j++)drive(2);
  drive(68,{drift:true,right:true});
  assert.ok(g.p.slip>.5);
  assert.equal(g.nitro,1);
  drive(2,{left:true});
  assert.equal(g.sprays,2);
  g.boost();
  g.tapGas();
  drive(14,{left:true});
  g.tapGas();
  drive(6);
  assert.ok(events.includes('CWW 喷'));
  assert.equal(g.sprays,0);
  assert.equal(g.nitro,0);
  assert.ok(g.p.boost>2 && g.p.mini>0 && g.p.speed>60 && g.p.hit===0);
  g.reset();
  assert.equal(g.p.lane,0);
  assert.equal(g.p.boost,0);
}

for(const t of tracks) {
  const start=t.at(0),end=t.at(t.length);
  assert.ok(Math.hypot(start.x-end.x,start.z-end.z)<1e-5);
  for(const assist of [false,true]){
    const events=[];
    const g=new Race(t,false,(name,text)=>events.push(text||name));
    const car=g.p;
    let keys={gas:true};
    // Steer with discrete left/right taps toward a point on the road ahead.
    for(let j=0;j<120*(t.mainLength*t.laps/35+12)&&!g.finished;j++){
      if(j%10===0){
        const r=t.at(car.s,car.branch),f=t.at(car.s+Math.max(.46*car.speed,9),car.branch);
        const err=wrap(Math.atan2(f.x-r.x-car.lane*r.rx,r.z+car.lane*r.rz-f.z)-car.velocity);
        const curve=Math.abs(t.curve(car.s+10,14,car.branch));
        const drift=car.drift ? err*car.drift>-.02 && g.driftTime<1.25 : curve>.012 && Math.abs(err)>.20;
        keys={gas:true,left:err<-.068,right:err>.068,drift};
        if(g.nitro && curve<.008 && !car.drift)g.boost();
        if((g.sprays||g.airSpray||g.landing>0)&&g.cooldown<=0)g.tapGas();
      }
      g.step(dt,keys,assist);
      assert.ok(Math.abs(car.lane)<t.width/2 && car.speed<=88 && car.lift>=0);
      assert.ok(g.nitro>=0&&g.nitro<=2&&g.charge>=0&&g.charge<1);
      assert.ok(g.cars.every(b=>Number.isFinite(b.s+b.lane+b.yaw+b.speed+b.lift)));
    }
    assert.ok(g.finished);
    assert.equal(g.splits.length,2);
    assert.ok(g.rank>=1 && g.rank<=6);
    const snapshot=JSON.stringify(g);
    const order=g.standings();
    const finishField=g.finishField();
    let budgeted;
    for(let i=0;i<3000&&!budgeted;i++)budgeted=finishField(0);
    assert.deepEqual(budgeted,order,'sliced finish simulation must preserve results');
    assert.equal(new Set(order.map(car=>car.i)).size,6);
    assert.equal(order[g.rank-1].i,0);
    assert.equal(order[g.rank-1].finishTime,g.time);
    assert.ok(order.every((car,i)=>car.finishTime>0 && (!i||car.finishTime>=order[i-1].finishTime)));
    assert.equal(JSON.stringify(g),snapshot,'background finish must leave live race unchanged');
    const count=key=>events.filter(e=>e===key).length;
    assert.equal(count('finish'),1);
    assert.equal(count('空喷'),t.jumps.length*t.laps);
    assert.equal(count('落地喷'),t.jumps.length*t.laps);
    assert.ok(count('加速带')>0 && count('加速带')<=t.pads.length*t.laps);
    assert.ok(count('拾取能量')<=t.cells.length*t.laps);
    if(t.id>0)assert.ok(count('CWW 喷')>0);
    console.log(t.name,'assist='+assist,g.time.toFixed(2)+'s',g.splits.length+' laps');
  }
}
