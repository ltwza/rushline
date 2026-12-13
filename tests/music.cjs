// Exercise the transport against a controllable audio clock.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../music.js');
const sources=[];
function node(){
  const changes=[];
  return {connect(){},disconnect(){},changes,gain:{
    setValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){},
    linearRampToValueAtTime(value,time){changes.push({value,time});}
  }};
}
const clock={
  state:'running',currentTime:0,createGain:node,
  createBufferSource(){
    const source={
      connect(output){this.output=output;},
      start(at,offset){this.at=at;this.offset=offset;},
      stop(time){this.end=time;}
    };
    sources.push(source);
    return source;
  },
  async decodeAudioData(data){return new Uint8Array(data);}
};
const player=createMusicPlayer();
window.RaceAudioData={a:'YQ==',b:'Yg=='};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  player.select({src:'a'});
  player.connect(clock,node());
  await flush();
  assert.equal(sources.length,1);
  for(const mode of ['lobby','menu'])player.enter(mode);
  assert.equal(sources.length,1);
  clock.currentTime=2;
  player.enter('intro');
  assert.equal(sources.length,2);
  assert.ok(sources[0].end>2 && sources[0].end<3);
  clock.currentTime=5;
  player.enter('countdown');
  assert.ok(player.fading);
  assert.equal(player.state,'idle');
  assert.ok(sources[1].output.changes.at(-1).time<sources[1].end);
  assert.equal(sources[1].output.changes.at(-1).value,0);
  clock.currentTime=6;
  assert.ok(!player.fading);
  player.enter('drive');
  player.enter('paused');
  player.enter('drive');
  assert.equal(sources.length,3);
  assert.equal(sources[2].at,6);
  assert.ok(sources.every(s=>s.offset===0&&s.loop));
  assert.ok(sources[2].output.changes[0].time>6);
  clock.currentTime=12;
  player.enter('finished');
  player.select({src:'b'});
  await flush();
  assert.equal(player.state,'idle');
  assert.equal(sources.length,3);
  clock.currentTime=16;
  player.enter('lobby');
  assert.equal(sources.length,4);
  assert.equal(sources[3].buffer[0],98);
  player.setEnabled(false);
  player.enter('intro');
  player.enter('countdown');
  player.enter('drive');
  assert.equal(player.state,'idle');
  assert.equal(sources.length,4);
  console.log('Music selection, fades, restarts, pause and quiet scenes OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
