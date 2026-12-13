// One decoded recording at a time. Each play gets its own gain envelope so
// fading an old take never changes the first beat of the next one.
window.createMusicPlayer = function() {
  'use strict';
  let ctx, bus, noise, selected, buffer, playing, pending;
  let enabled=true, volume=.65, scene='lobby', hidden=false, fadeEnd=0;
  let timer, decoding, error=false;
  const refresh=()=>player.onchange?.();
  const allowed=()=>enabled && !hidden && volume>0 &&
    scene!=='countdown' && scene!=='finished';
  function fade(seconds) {
    if(!playing)return;
    const old=playing;
    playing=null;
    clearInterval(timer);
    const t=ctx.currentTime, end=t+seconds;
    const param=old.node.gain;
    const level=param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(level,t);
    // Leave several render quanta at true zero before stopping the source.
    param.linearRampToValueAtTime(0,end-.024);
    old.source.stop(end);
    fadeEnd=Math.max(fadeEnd,end);
    // The audio clock may be suspended by the OS before this timer runs.
    setTimeout(()=>old.node.disconnect(),(seconds+.12)*1000);
  }
  function play(restart=false) {
    if(!ctx||!selected)return;
    if(!allowed()){
      fade(.36);
      refresh();
      return;
    }
    if(!selected.create&&!buffer)return;
    if(playing?.song===selected&&!restart)return;
    fade(.42);
    const node=ctx.createGain(),t=ctx.currentTime;
    node.gain.setValueAtTime(0,t);
    node.gain.linearRampToValueAtTime(1,t+.62);
    node.connect(bus);
    let source;
    if(selected.create){
      source=selected.create(ctx,node,noise);
      source.update(t);
      timer=setInterval(()=>source.update(ctx.currentTime),65);
    }else{
      source=ctx.createBufferSource();
      source.buffer=buffer;
      source.loop=true;
      source.connect(node);
      source.start(t,0);
    }
    playing={song:selected,node,source};
    refresh();
  }
  async function load() {
    if(!ctx||!selected)return;
    pending?.abort();
    pending=null;
    buffer=null;error=false;
    if(selected.create){play(true);return;}
    const request=pending=new AbortController();
    refresh();
    try{
      let data;
      const embedded=window.RaceAudioData?.[selected.src];
      if(embedded){
        const bytes=atob(embedded);
        const raw=new Uint8Array(bytes.length);
        for(let i=0;i<bytes.length;i++)raw[i]=bytes.charCodeAt(i);
        data=raw.buffer;
      }else{
        // Local HTML pages cannot fetch sibling files in many browsers.
        const url=location.protocol==='file:'?'https://ltwza.github.io/rushline/'+selected.src:selected.src;
        const response=await fetch(url,{signal:request.signal});
        if(!response.ok)throw Error('Track unavailable');
        data=await response.arrayBuffer();
      }
      if(request!==pending)return;
      // Decoding itself cannot be cancelled. Avoid allocating a full PCM
      // buffer for every tap when somebody skips through the list quickly.
      if(decoding)await decoding.catch(()=>{});
      if(request!==pending)return;
      let decoded;
      try {
        decoding=ctx.decodeAudioData(data);
        decoded=await decoding;
      }finally{
        decoding=null;
      }
      if(request!==pending)return;
      buffer=decoded;pending=null;
      play(true);
    }catch(e){
      if(request!==pending)return;
      pending=null;error=true;
      fade(.38);
      refresh();
    }
  }
  function level(){
    if(bus)bus.gain.setTargetAtTime(volume*.61,ctx.currentTime,.075);
  }
  const player={
    connect(context,output,noiseBuffer){
      ctx=context;noise=noiseBuffer;
      bus=ctx.createGain();
      bus.gain.value=volume*.61;bus.connect(output);
      if(enabled)load();
    },
    select(song){
      if(selected===song && !error){play(true);return;}
      selected=song;
      load();
    },
    setEnabled(on){
      if(enabled===!!on)return;
      enabled=!!on;
      if(enabled&&!selected?.create&&!buffer&&!pending)load();
      else play();
    },
    volume(value){
      volume=Math.max(0,Math.min(1,value));
      level();play();
    },
    enter(next){
      const changed=scene!==next;
      scene=next;
      if(changed)play(next==='intro');
    },
    hide(value){
      hidden=value;
      play();
    },
    get fading(){return ctx?.state==='running' && ctx.currentTime<fadeEnd;},
    get state(){return error?'error':pending?'loading':playing?'playing':'idle';},
    get song(){return selected;},
    get context(){return ctx;}
  };
  return player;
};
