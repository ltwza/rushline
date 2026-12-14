// Run with node tests/forks.cjs. Use the browser's physics step at every gate.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.THREE=require('../vendor/three.min.js');
require('../tracks.js');
require('../race.js');
const dt=1/120;

function place(t,b,s,branch,lane,speed){
  const yaw=t.at(s,branch).yaw;
  Object.assign(b,{s,branch,lane,speed,yaw,velocity:yaw});
}
function position(t,b){
  const r=t.at(b.s,b.branch);
  return new THREE.Vector3(r.x+r.rx*b.lane,r.y+b.lift,r.z+r.rz*b.lane);
}

// Crossing changes the origin of lane. Its world position must stay continuous
// in both directions, even with the wheels straddling the painted divider.
function cross(t,f,lap,branch,reverse,{enter,center=false}){
  const g=new Race(t,true,()=>{}),p=g.p;
  const [entry,exit]=reverse?[f.end,f.start]:[f.start,f.end];
  const gate=(enter?entry:exit)+lap*t.length;
  const speed=reverse?-12:55;
  const lane=enter?(center?0:(branch||-f.side)*t.width/4+.3):.3;
  g.lap=lap+1;
  place(t,p,gate-speed*dt/2,enter?0:branch,lane,speed);
  const before=position(t,p);
  g.step(dt,reverse?{brake:true}:{gas:true},false);
  const label=`${t.name} fork ${f.index} lap ${g.lap} branch ${branch} lane ${lane} speed ${speed} entering ${enter}`;
  assert.ok((p.s-gate)*speed>0,label);
  assert.equal(t.forkAt(p.s),enter?f:undefined,label);
  assert.equal(p.branch,enter?branch:0,label);
  assert.equal(p.hit,0,label);
  const distance=position(t,p).distanceTo(before);
  // A car on the divider is nudged inwards and farther from the sampled tangent.
  const tolerance=center?.09:.04;
  assert.ok(Math.abs(distance-Math.abs(speed)*dt)<tolerance,`${label} moved ${distance} m`);
}

// Follow the centre of each road with a constant throttle. This includes
// slopes and boost strips, but excludes any benefit from spending nitro.
function routeTime(t,f,branch){
  const g=new Race(t,true,()=>{}),p=g.p;
  place(t,p,f.start+.01,branch,0,55);
  while(p.s<f.end&&g.time<20){
    p.velocity=t.at(p.s,branch).yaw;
    g.step(dt,{gas:true},true);
  }
  assert.ok(p.s>=f.end);
  return g.time;
}

function checkRoad(t,f,branch){
  const g=new Race(t,true,()=>{}),p=g.p;
  const s=f.start+.21*(f.end-f.start);
  place(t,p,s,branch,2,30);
  g.reset();
  assert.equal(p.s,s);
  assert.equal(p.branch,branch);
  assert.equal(p.lane,0);
  assert.equal(p.yaw,t.at(s,branch).yaw);
  assert.equal(p.velocity,p.yaw);
  // On a bend, progress along the shared axis costs more than one metre.
  const before=position(t,p);
  g.step(dt,{gas:true},false);
  assert.ok(Math.abs(position(t,p).distanceTo(before)-p.speed*dt)<.002,'road distance');

  for(const sameRoad of [false,true]){
    const race=new Race(t,false,()=>{});
    place(t,race.p,s,branch,0,30);
    const other=branch?0:f.side;
    place(t,race.cars[1],s,sameRoad?branch:other,0,30);
    race.step(dt,{gas:true},false);
    assert.equal(race.p.lane!==0,sameRoad,'collision on the same road only');
  }
}

function checkItems(t,items,assigned,pad){
  const tested=new Set();
  items.forEach((s,i)=>{
    const f=t.forkAt(s);
    if(!f)return;
    tested.add(f);
    assert.ok(assigned[i]===0||assigned[i]===f.side,'item must belong to a road');
    for(const branch of [0,f.side]){
      const g=new Race(t,true,()=>{});
      place(t,g.p,s+t.length,branch,pad?0:cellLane(i),35);
      g.lap=2;
      g.step(dt,{gas:true},false);
      const matches=assigned[i]===branch;
      assert.equal((pad?g.p.pad:g.charge)>0,matches,'item effect');
      assert.equal((pad?g.p.padUsed:g.cellUsed)[i],matches?1:-1,'item consumption');
    }
  });
  assert.equal(tested.size,t.forks.length,'items on every fork');
}

function checkRivals(t){
  const g=new Race(t,false,()=>{}),bots=g.cars.slice(1);
  const visits=Array.from({length:t.laps},()=>t.forks.map(()=>new Map()));
  while(bots.some(b=>!b.finishTime)&&g.time<t.length*t.laps/30){
    g.step(dt,{},true);
    for(const b of bots){
      if(b.finishTime)continue;
      const f=t.forkAt(b.s);
      if(!f){
        assert.equal(b.branch,0);
        continue;
      }
      const seen=visits[Math.floor(b.s/t.length)][f.index];
      if(!seen.has(b.i))seen.set(b.i,b.branch);
      assert.equal(b.branch,seen.get(b.i),'stay on the chosen road until the merge');
      assert.ok(Math.abs(b.lane)<t.at(b.s,b.branch).width/2,'rival outside the road');
    }
  }
  assert.ok(bots.every(b=>b.finishTime>0));
  visits.forEach((lap,i)=>lap.forEach((seen,j)=>{
    const label=`${t.name} lap ${i+1} fork ${j}`;
    assert.equal(seen.size,5,label);
    assert.deepEqual(new Set(seen.values()),new Set([0,t.forks[j].side]),label);
  }));
}

for(const id of [5,6,7]){
  const t=buildTrack(id);
  assert.ok(t.forks.length>=3);
  for(const f of t.forks){
    assert.ok(f.type==='cut'?f.alt<f.main:f.alt>f.main,'route length tradeoff');
    const saved=routeTime(t,f,0)-routeTime(t,f,f.side);
    assert.ok(saved>.15&&saved<1,'a clean alternate line should give a small lead');
    for(const lane of [-1,0,1]){
      const g=new Race(t,true,()=>{});
      place(t,g.p,f.start-2,0,lane,55);
      for(let i=0;i<96;i++){
        g.step(dt,{gas:true},true);
        assert.equal(g.p.hit,0,'entering near the divider must not trigger a crash');
      }
    }
    for(const branch of [0,f.side]){
      checkRoad(t,f,branch);
      for(let lap=0;lap<t.laps;lap++)for(const reverse of [false,true]){
        cross(t,f,lap,branch,reverse,{enter:true});
        cross(t,f,lap,branch,reverse,{enter:false});
        if(!branch)cross(t,f,lap,branch,reverse,{enter:true,center:true});
      }
    }
  }
  checkItems(t,t.pads,t.padRoutes,true);
  checkItems(t,t.cells,t.cellRoutes,false);
  checkRivals(t);
  console.log(t.name,t.forks.length,'forks, both roads and all rivals passed');
}
