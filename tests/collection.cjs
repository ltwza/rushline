// Run with node tests/collection.cjs.
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
global.window=global;
require('../collection.js');
require('../race.js');
const {catalog,garage,equip,reward}=Collection;
const kinds=['cars','pilots','pets'];

test('Existing users start with the original car, helmet and pet. Invalid saved IDs are removed.',()=>{
  const fresh=garage();
  assert.equal(fresh.coins,1200);
  for(const kind of kinds){
    assert.deepEqual(fresh.owned[kind],[0]);
    assert.equal(fresh.gear[kind],0);
    assert.equal(catalog[kind][0].price,0);
  }
  assert.equal(catalog.cars[0].paint,0x00d8ec);
  assert.deepEqual(garage({records:{},paint:0xff493d}),fresh);
  const repaired=garage({
    name:'   ',coins:-10,stats:{races:7,earnings:2.5,wins:-1},
    owned:{cars:[1,1,999,-1,'2'],pilots:'all'},gear:{cars:1,pets:2,pilots:99},
    paints:{0:0,1:0x1000000,2:0xff99ee}
  });
  assert.equal(repaired.name,fresh.name);
  assert.equal(repaired.coins,fresh.coins);
  assert.deepEqual(repaired.stats,{...fresh.stats,races:7});
  assert.deepEqual(repaired.owned,{...fresh.owned,cars:[0,1]});
  assert.deepEqual(repaired.gear,{...fresh.gear,cars:1});
  assert.deepEqual(repaired.paints,{0:0});
});

test('Buying requires confirmation and sufficient coins. Re-equipping is free, including after a reload.',()=>{
  for(const kind of kinds){
    const price=catalog[kind][1].price;
    const g=garage({coins:price-1,name:'小小车手'});
    const snapshot=JSON.stringify(g);
    assert.equal(equip(g,kind,1,true),false);
    assert.equal(JSON.stringify(g),snapshot);
    g.coins=price;
    assert.equal(equip(g,kind,1),false);
    for(const invalid of [-1,0.5,'1',catalog[kind].length])assert.equal(equip(g,kind,invalid,true),false);
    assert.equal(equip(g,'unknown',1,true),false);
    assert.equal(g.coins,price);
    assert.deepEqual(g.owned[kind],[0]);
    assert.equal(g.gear[kind],0);
    assert.equal(equip(g,kind,1,true),true);
    assert.equal(g.coins,0);
    assert.equal(g.gear[kind],1);
    if(kind==='cars')g.paints[1]=0x3158ff;
    const saved=garage(JSON.parse(JSON.stringify(g)));
    assert.deepEqual(saved,g);
    assert.ok(equip(saved,kind,0));
    assert.ok(equip(saved,kind,1));
    assert.ok(equip(saved,kind,1,true));
    assert.deepEqual(saved,g);
  }
});

// Remove corners, pickups and ramps so the same key sequence isolates each rating.
const straight={
  id:0,length:10000,width:24,laps:2,cells:[],pads:[],jumps:[],
  at:()=>({yaw:0,slope:0}),curve:()=>0
};
function step(race,count,keys={}) {
  for(let i=0;i<count;i++)race.step(1/120,{gas:true,...keys},false);
  return race.p;
}

test('Only the first settlement pays. Time trials never count as podiums.',()=>{
  const g=garage({coins:0});
  let total=0;
  for(const [solo,id,rank,record] of [[true,0,1,false],[false,0,1,true],[false,2,3,false],[false,4,6,true]]){
    const race=new Race({...straight,id},solo,()=>{});
    assert.equal(reward(g,race,true),0);
    race.p.s=race.finishLine-.05;
    race.p.speed=40;
    race.lap=2;
    for(let i=1;i<rank;i++)race.cars[i].s=race.finishLine+i*7;
    step(race,1);
    assert.ok(race.finished);
    assert.equal(race.rank,rank);
    const order=race.standings();
    assert.equal(order.length,solo?1:6);
    assert.equal(order[rank-1].i,0);
    const amount=300+id*35+(solo?80:(6-rank)*38)+(record?80:0);
    assert.equal(reward(g,race,record),amount);
    assert.equal(reward(g,race,!record),0);
    total+=amount;
    assert.equal(g.coins,total);
  }
  assert.deepEqual(g.stats,{races:4,wins:1,podiums:2,solo:1,earnings:total});
  assert.deepEqual(garage(JSON.parse(JSON.stringify(g))),g);
});

test('All five ratings change the measured driving response while the total rating stays balanced.',()=>{
  const measurements=catalog.cars.map(({stats,price},i)=>{
    assert.equal(stats.length,5);
    const sum=stats.reduce((a,b)=>a+b,0);
    assert.ok(sum>=400&&sum<=405);
    if(i)assert.ok(price>catalog.cars[i-1].price);
    const run=()=>new Race(straight,true,()=>{},stats);
    const topSpeed=step(run(),900).speed;
    const accel=step(run(),60).speed;
    const steering=run(),drift=run(),boost=run();
    steering.p.speed=drift.p.speed=40;
    // Coast through both tests so different acceleration cannot affect turn rate.
    const turn=step(steering,24,{gas:false,right:true}).velocity;
    const slip=step(drift,24,{gas:false,right:true,drift:true}).slip;
    assert.ok(slip>0);
    boost.chargeUp(1);
    boost.boost();
    let frames=0;
    while(boost.p.boost>0&&frames<480){step(boost,1);frames++;}
    assert.ok(frames>0&&frames<480);
    return [topSpeed,turn,accel,-slip,frames];
  });
  assert.equal(measurements[0][0],55);
  for(let stat=0;stat<5;stat++){
    const ratings=catalog.cars.map(car=>car.stats[stat]);
    assert.ok(new Set(ratings).size>1);
    for(let i=0;i<ratings.length;i++)for(let j=0;j<i;j++){
      assert.equal(Math.sign(measurements[i][stat]-measurements[j][stat]),
        Math.sign(ratings[i]-ratings[j]),'rating '+stat+', cars '+i+' / '+j);
    }
  }
});
