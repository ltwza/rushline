'use strict';
const $=id=>document.getElementById(id);
const touchScreen=matchMedia('(pointer:coarse),(any-pointer:coarse)');
const pad2=n=>String(n).padStart(2,'0');
function timeText(n) {
  if(n==null)return '--:--.---';
  const ms=Math.round(n*1000);
  return pad2(Math.floor(ms/60000))+':'+pad2(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0');
}
const difficulties={auto:'自动',normal:'标准',expert:'高手',master:'大师'};
const prefs={track:0,solo:false,difficulty:'auto',sound:true,music:true,volume:65,assist:true,far:false,steer:100,paint:0x00d8ec,records:{}};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('rushline.1')));}catch(e){}
if(!Object.keys(difficulties).includes(prefs.difficulty))prefs.difficulty='auto';
const garage=Collection.garage(prefs.garage);
if(!prefs.garage)garage.paints[0]=prefs.paint;
prefs.garage=garage;
const carPaint=()=>garage.paints[garage.gear.cars]??Collection.catalog.cars[garage.gear.cars].paint;
const save=()=>{
  try{localStorage.setItem('rushline.1',JSON.stringify(prefs));}
  catch(e){$('noSave').hidden=false;}
};
const audio=createRaceAudio();
audio.setEnabled(prefs.sound);
const radio=createRadio(audio.music,prefs);
const view=initView();
const show=new RaceShow(view);
function initView(){
  try{return new RaceView($('scene'),$('fx'),carPaint(),garage.gear.cars,garage.gear.pilots);}
  catch(e){
    $('loading').innerHTML='<b>RUSHLINE</b><small>无法启动 3D 画面。请用手机自带浏览器或启用硬件加速的 Chrome、Edge 打开。</small>';
    throw e;
  }
}
const tracks=routes.map((_,i)=>buildTrack(i));
let track,race,mode='lobby',dialog='',beforePause;
let countdown=0,startAt=-1,toast=0,accumulator=0;
const keyState=new Set(),controls={};
const recordKey=()=>track.id+(prefs.solo?'-solo':'-race');
const tap=()=>{audio.unlock();audio.event('click');};
// Keep the countdown silent, including when returning from pause.
let whenQuiet;
function silenceThen(scene,callback){
  audio.music.enter(scene);
  if(!audio.music.fading)return callback();
  mode='fade';
  whenQuiet=callback;
}

function makeMap(canvas,t,racing){
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  const base=document.createElement('canvas');base.width=W;base.height=H;
  const b=base.getContext('2d');
  const long=t.forks.length>0;
  const main=[];
  for(let s=0;s<t.length;s+=3)main.push(t.at(s));
  const paths=[main,...t.forks.map(f=>{
    const split=[t.baseAt(f.start)];
    for(let s=f.start;s<f.end;s+=3)split.push(f.at(s,f.side));
    split.push(t.baseAt(f.end));
    return split;
  })];
  const points=paths.flat();
  const xx=points.map(p=>p.x),yy=points.map(p=>p.z);
  const l=Math.min(...xx),r=Math.max(...xx),u=Math.min(...yy),d=Math.max(...yy);
  const sc=Math.min((W-70)/(r-l),(H-57)/(d-u));
  const map=(p)=>[W*.5+sc*(p.x-(l+r)*.5),H*.5+sc*(p.z-(u+d)*.5)];
  b.lineJoin=b.lineCap='round';
  const ink=racing?'#f2fbffdf':'#efffff';
  for(const outline of [true,false]){
    b.lineWidth=long?(outline?11:6):outline?(racing?25:22):(racing?14:12);
    paths.forEach((path,i)=>{
      b.beginPath();path.forEach(p=>b.lineTo(...map(p)));
      if(!i)b.closePath();
      b.strokeStyle=outline?'#081635bf':i?'#ffda49':ink;
      b.stroke();
    });
  }
  const [x,y]=map(t.at(0));
  b.fillStyle='#28ffff';b.fillRect(x-14,y-4,28,8);
  if(!racing){
    b.lineWidth=4;b.strokeStyle='#07264a';b.fillStyle='#ffe443';
    b.beginPath();b.arc(x,y,14,0,Math.PI*2);b.fill();b.stroke();
    b.fillStyle='#11284a';b.fillRect(x-4,y-7,3,14);b.fillRect(x-2,y-7,8,7);
  }
  return function(cars) {
    c.clearRect(0,0,W,H);
    c.drawImage(base,0,0);
    if(!cars)return;
    for(let i=cars.length-1;i>=0;i--){
      const v=cars[i];
      if(i && v.finishTime)continue;
      const pos=t.at(v.s,v.branch);
      c.save();c.translate(...map(pos));
      if(long)c.scale(.76,.76);
      c.lineWidth=4;c.strokeStyle='#081e40';c.fillStyle=i?'#ff6486':'#ffeb22';
      c.beginPath();
      if(i)c.arc(0,0,9,0,Math.PI*2);
      else{
        c.rotate(v.velocity);
        c.moveTo(0,-22);c.lineTo(16,18);c.lineTo(0,11);c.lineTo(-16,18);c.closePath();
      }
      c.fill();c.stroke();c.restore();
    }
  };
}
let hudMap;
routes.forEach((r,i)=>{
  const b=document.createElement('button');b.className='card';
  b.innerHTML='<b>'+pad2(i+1)+'</b><span>'+r.name+'</span>';
  b.style.setProperty('--picture','url("art/track-'+i+'.webp")');
  b.style.backgroundColor='#'+r.palette.sky.toString(16).padStart(6,'0');
  b.onclick=()=>{tap();select(i);};
  $('cards').append(b);
});
function select(index){
  prefs.track=(index+tracks.length)%tracks.length;
  const t=tracks[prefs.track];
  if(t!==track){
    track=t;
    hudMap=makeMap($('minimap').firstElementChild,track,true);
    makeMap($('previewMap').firstElementChild,track,false)();
  }
  $('trackNo').textContent=pad2(track.id+1)+'  /  '+track.en;
  $('trackName').textContent=track.name;
  window.updateRoutePicker(track);
  $('laps').textContent=track.laps+' 圈';
  $('stars').ariaLabel='难度 '+track.stars+' 星';
  $('stars').innerHTML=Array.from({length:5},(_,i)=>'<svg viewBox="0 0 24 24"><path fill="'+(i<track.stars?'currentColor':'none')+'" d="m12 2 3 6.6 7.2.9-5.3 5 .9 7L12 18l-6.2 3.5 1.1-7-5.2-5 7-.9Z"/></svg>').join('');
  [...$('cards').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===track.id)));
  setSolo(prefs.solo);
  if(mode!=='lobby'){
    if(view.track!==t)view.setTrack(t);
    view.menu(0);
  }
}
function setSolo(solo){
  prefs.solo=solo;
  $('record').textContent=timeText(prefs.records[recordKey()]);
  $('solo').setAttribute('aria-pressed',String(solo));
  $('versus').setAttribute('aria-pressed',String(!solo));
  save();
}
function emit(name,text){
  audio.event(name);
  if(name==='hit')view.shake=.85;
  if(text){toast=.9;$('notice').textContent=text;}
}
function clearInput(){
  keyState.clear();
  for(const k of Object.keys(controls))controls[k]=false;
  document.querySelectorAll('#touch .down').forEach(b=>b.classList.remove('down'));
}
function hidePanel(){
  dialog='';$('overlay').hidden=true;
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function menu(){
  mode='menu';race=null;clearInput();hidePanel();view.reset();
  audio.music.enter(mode);
  if(view.track!==track)view.setTrack(track);
  $('lobby').hidden=$('terrace').hidden=true;
  $('hud').hidden=true;$('menu').hidden=false;
  setSolo(prefs.solo);view.menu(0);
}
function start(replay=false){
  tap();clearInput();hidePanel();
  show.clear();
  race=new Race(track,prefs.solo,emit,Collection.catalog.cars[garage.gear.cars].stats,{
    mode:prefs.difficulty,best:prefs.records[track.id+'-race'],stats:garage.stats
  });
  view.reset();
  $('hud').hidden=$('menu').hidden=true;
  show.prepare(race,garage);
  if(replay)return startCountdown();
  mode='intro';
  audio.music.enter(mode);
  show.open();
  last=performance.now();
}
function raceSignal(value,kind='count'){
  const signal=document.createElement('span');
  signal.className=kind;
  const text=document.createElement('b');
  text.textContent=value;
  signal.append(text);
  $('centerText').replaceChildren(signal);
}
function startCountdown(){
  show.endIntro();
  clearInput();
  countdown=3;startAt=-1;accumulator=0;toast=0;
  $('notice').textContent='';$('spray').textContent='';
  $('menu').hidden=true;$('hud').hidden=false;$('hints').hidden=false;
  $('rankLabel').textContent=prefs.solo?'单人计时':'排名';
  $('place').hidden=prefs.solo;
  $('outOf').textContent=prefs.solo?'':'/ 6';
  $('centerText').replaceChildren();
  $('centerText').classList.remove('held');
  $('hud').classList.remove('coasting');
  view.race(0,race,prefs.far,countdown);
  updateHUD(0);
  silenceThen('countdown',()=>{
    mode='countdown';last=performance.now();
    raceSignal(3);audio.event('tick');
    if(document.hidden)pause();
  });
}
function panel(kind,title,html,closable=true){
  dialog=kind;
  $('overlay').dataset.dialog=kind;
  $('panelTitle').textContent=title;
  $('content').innerHTML=html;
  $('close').hidden=!closable;
  $('overlay').hidden=false;
  $('overlay').querySelector('.panel').scrollTop=0;
}
const primary=(id,name)=>'<button class="primary" id="'+id+'">'+name+'</button>';
const secondary=(id,name)=>'<button class="second" id="'+id+'">'+name+'</button>';
const row=(a,b)=>'<div class="row"><span>'+a+'</span><span>'+b+'</span></div>';
function pause(){
  if(!['drive','countdown'].includes(mode))return;
  clearInput();beforePause=mode;mode='paused';
  $('centerText').classList.add('held');
  audio.music.enter(mode);
  audio.update(.01,0,0,0,false);
  pausePanel();
}
function pausePanel(){
  panel('pause','比赛暂停',row(track.name,'第 '+race.lap+' 圈 · '+timeText(race.time))+primary('resume','继续比赛')+secondary('retry','重新开始')+secondary('guide','操作指南')+secondary('options','游戏设置')+secondary('toMenu','返回选关')+secondary('pauseHome','返回大厅'));
  $('pauseHome').onclick=()=>{tap();show.clear();hall.home();};
  $('resume').onclick=resume;
  $('retry').onclick=()=>start(true);
  $('toMenu').onclick=()=>{tap();show.clear();menu();};
  $('guide').onclick=help;
  $('options').onclick=settings;
}
function resume(){
  tap();hidePanel();
  function restore(){
    mode=beforePause;
    $('centerText').classList.remove('held');
    audio.music.enter(mode);
    last=performance.now();accumulator=0;
    if(document.hidden)pause();
  }
  if(beforePause==='countdown')silenceThen('countdown',restore);
  else restore();
}
let rollout;
function finish(){
  clearInput();
  audio.update(.01,0,0,0,false);
  const key=recordKey(),pb=prefs.records[key],best=pb==null||race.time<pb;
  if(best)prefs.records[key]=race.time;
  const coins=Collection.reward(garage,race,best);
  save();
  // Play out the fade over a moving shot. Never advance the recorded cars,
  // clock, pickup state or rewards after the finish line.
  mode='coast';
  audio.music.enter('finished');
  $('hud').classList.add('coasting');
  raceSignal('完赛','finish');
  const cars=race.cars.map(car=>({...car}));
  rollout={cars,p:cars[0],cellUsed:race.cellUsed,elapsed:0,
    resolve:race.finishField(),coins,best,pb:prefs.records[key]};
}
function coast(dt){
  const shot=rollout;
  shot.elapsed+=dt;
  if(!shot.order)shot.order=shot.resolve(3);
  if(shot.order && !show.loading && !audio.music.fading && shot.elapsed>=.26){
    mode='finished';
    $('hud').hidden=true;
    show.finish(race,shot.order,shot.coins,shot.best,shot.pb);
    rollout=null;
    last=performance.now();
    return;
  }
  const damp=Math.exp(-dt*5);
  for(const car of shot.cars){
    if(car.i && car.finishTime)continue;
    const from=car.s;
    car.s+=dt*car.speed*.82;
    if(car.i && car.s>=race.finishLine)car.finishTime=race.time+shot.elapsed;
    race.route(car,from);
    car.speed*=Math.exp(-dt*1.15);
    car.slip*=damp;car.steer*=damp;
    const road=track.at(car.s,car.branch);
    const angle=car.velocity-road.yaw;
    car.velocity=road.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*damp;
    car.yaw=car.velocity+car.slip;
    car.mini=car.pad=car.boost=0;
  }
  view.time+=dt;
  view.race(dt,shot,prefs.far);
}
$('skipShow').onclick=()=>{if(mode==='intro')startCountdown();};
$('finishHome').onclick=()=>{tap();show.clear();hall.home();};
$('next').onclick=()=>{show.clear();select(track.id+1);start();};
$('again').onclick=()=>start(true);
$('chooseTrack').onclick=()=>{tap();show.clear();menu();};
function help(){
  tap();
  const turnHelp='<p><b>掉头</b>　减速到 40 km/h 以下，松开刹车，按住油门和左或右方向。车头转过半圈后松开方向。复位可直接回到正向。</p>';
  const forkHelp='<p><b>岔路选线</b>　长途赛道有分岔。按路牌靠左或靠右，顶部高亮表示当前选择。主路有集气晶体，近道更窄，加速道要连踩四块加速带。</p>';
  if(touchScreen.matches){
    panel('help','触屏驾驶',
      '<p><b>建议横屏</b>　左手控制方向，右手按住油门。倒计时结束，看到 GO 时按下油门可加速起步。</p>'+
      '<p><b>漂移过弯</b>　车速超过 47 km/h 后，左手按住转向，右手松开油门改按漂移。松开漂移或反打方向就能回正。</p>'+
      '<p><b>双喷</b>　漂移半秒，看到“双喷就绪”后回正，连点两次小喷。有氮气时可以先点氮气再双喷。</p>'+
      '<p><b>加速</b>　漂移和拾取青色晶体都能集气。蓝色加速带能提速。冲上橙色跳台时，腾空和落地各点一次小喷。</p>'+
      turnHelp+forkHelp+'<p><b>复位</b>　点复位回到路中间。按住刹车可倒车。点右上角暂停可以重来或返回选关。</p>');
    return;
  }
  panel('help','操作指南',
    row('加速 / 刹车与倒车','↑ / ↓　或　W / S')+
    row('转向','← →　或　A D')+
    row('漂移','Shift + 方向')+
    row('小喷','轻点 W 或重新按 ↑')+
    row('释放氮气','Ctrl、C 或 空格')+
    row('复位 / 暂停','R / Esc')+turnHelp+
    '<p><b>起步</b>　GO 出现前后 0.2 秒内按下油门，获得起步加速。</p>'+
    '<p><b>漂移双喷</b>　车速超过 47 km/h 后，按住方向和 Shift 入弯。松开 Shift 或反打回正。漂移满半秒，保持 ↑ 并连点两次 W 可双喷。触屏请点小喷键。</p>'+
    '<p><b>空喷与落地喷</b>　冲过橙色跳台，腾空和落地时各轻点一次 W。蓝色加速带可直接加速。</p>'+
    forkHelp+'<p><b>集气与 CWW</b>　漂移和拾取青色晶体可集气，最多储存两瓶。出弯先按 C 放氮气，再连点两次 W。使用 Ctrl 时请先松开再按 W，以免关闭网页。</p>');
}
function soundIcon(){
  $('soundBtn').querySelector('use').setAttribute('href',prefs.sound?'#i-sound':'#i-mute');
  $('soundBtn').setAttribute('aria-pressed',String(prefs.sound));
}
function settings(){
  tap();
  const list=[['sound','游戏音效'],['music','背景音乐'],['assist','辅助回正'],['far','远距追车镜头']];
  const paints=[...new Set([Collection.catalog.cars[garage.gear.cars].paint,0x00d8ec,0xfe4f56,0xffae12,0x956aff,0x6ff749])];
  panel('settings','游戏设置',
    '<div class="difficultyRow"><span id="difficultyLabel">对手难度</span>'+
    '<div class="modes" id="difficulty" role="group" aria-labelledby="difficultyLabel" aria-describedby="difficultyHint">'+
    Object.entries(difficulties).map(([id,label])=>'<button data-difficulty="'+id+'" aria-pressed="'+(id===prefs.difficulty)+'">'+label+'</button>').join('')+
    '</div></div><p id="difficultyHint">自动档根据本赛道竞速纪录和生涯胜率匹配对手。难度从下一局生效，不影响单人计时。</p>'+
    list.map(([k,label])=>row(label,'<button class="switch" data-toggle="'+k+'" aria-pressed="'+prefs[k]+'">'+(prefs[k]?'开启':'关闭')+'</button>')).join('')+
    row('<label for="steer">转向灵敏度</label>','<input id="steer" type="range" min="80" max="120" step="5" value="'+prefs.steer+'"><output id="steerValue">'+prefs.steer+'%</output>')+
    row('车身配色','<span class="paints">'+paints.map((p,i)=>'<button data-paint="'+p+'" aria-label="'+(i?'车漆 '+i:'原厂色')+'" aria-pressed="'+(carPaint()===p)+'" style="--paint:#'+p.toString(16).padStart(6,'0')+'"></button>').join('')+'</span>')+
    '<p>辅助回正在松开方向键后帮助车头沿赛道摆正。关闭后可完全手动控制走线。</p>');
  const choices=$('difficulty').querySelectorAll('button');
  choices.forEach(b=>b.onclick=()=>{
    tap();prefs.difficulty=b.dataset.difficulty;save();
    choices.forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
  });
  $('steer').oninput=()=>{
    prefs.steer=Number($('steer').value);
    $('steerValue').value=prefs.steer+'%';
    save();
  };
  document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.toggle;
    prefs[k]=!prefs[k];
    if(k==='music'&&prefs.music&&!prefs.volume)prefs.volume=65;
    audio.setEnabled(prefs.sound);radio.sync();tap();soundIcon();save();
    b.setAttribute('aria-pressed',String(prefs[k]));b.textContent=prefs[k]?'开启':'关闭';
  });
  document.querySelectorAll('[data-paint]').forEach(b=>b.onclick=()=>{
    tap();garage.paints[garage.gear.cars]=Number(b.dataset.paint);hall.sync();
    document.querySelectorAll('[data-paint]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    if(mode==='paused'){show.repaint();view.race(0,race,prefs.far,countdown);}
  });
}
function closePanel(){
  if(dialog==='pause')return resume();
  tap();
  if(mode==='paused')pausePanel();else hidePanel();
}
const bindings={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ShiftLeft:'drift',ShiftRight:'drift',ControlLeft:'nitro',ControlRight:'nitro',KeyC:'nitro',Space:'nitro',KeyR:'reset'};
function input(code,down,action=bindings[code]){
  if(!down){
    keyState.delete(code);
    controls[action]=[...keyState].some(c=>(bindings[c]||c)===action);
    return;
  }
  if(keyState.has(code))return;
  keyState.add(code);controls[action]=true;
  if(mode==='countdown'&&action==='gas')startAt=countdown;
  if(mode!=='drive')return;
  if(action==='gas'||action==='spray')race.tapGas();
  if(action==='nitro')race.boost();
  if(action==='reset'){race.reset();view.chaseYaw=null;}
}
document.addEventListener('keydown',e=>{
  const code=e.code;
  if(e.altKey||e.metaKey)return;
  if(mode==='intro'){
    if(['Escape','Space','Enter'].includes(code)){
      e.preventDefault();
      if(!e.repeat)startCountdown();
    }
    return;
  }
  if(mode==='finished'||mode==='fade'||mode==='coast')return;
  if(code==='Escape'||code==='KeyP'){
    if(code==='KeyP'&&e.target.tagName==='INPUT')return;
    if(!e.repeat){
      if(dialog)closePanel();
      else if(mode==='menu'||mode==='lobby')hall.home();
      else pause();
    }
    return;
  }
  if(dialog)return;
  if(mode==='lobby'){hall.key(e);return;}
  if(mode==='menu'){
    if(e.repeat||e.ctrlKey)return;
    if(code==='ArrowLeft'||code==='ArrowRight'){
      e.preventDefault();tap();select(track.id+(code==='ArrowLeft'?-1:1));
    } else if(code==='Enter' && document.activeElement.tagName!=='BUTTON'){e.preventDefault();start();}
    return;
  }
  if(!bindings[code])return;
  e.preventDefault();
  if(!e.repeat)input(code,true);
});
document.addEventListener('keyup',e=>{if(bindings[e.code])input(e.code,false);});
window.addEventListener('blur',()=>{clearInput();pause();});
document.addEventListener('visibilitychange',()=>{
  audio.music.hide(document.hidden);
  if(document.hidden)pause();
});
document.querySelectorAll('[data-key]').forEach(b=>{
  const k=b.dataset.key;
  b.addEventListener('pointerdown',e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');input(k,true,k);
  });
  b.addEventListener('lostpointercapture',()=>{b.classList.remove('down');input(k,false,k);});
  b.oncontextmenu=e=>e.preventDefault();
});
$('solo').onclick=()=>{tap();setSolo(true);};
$('versus').onclick=()=>{tap();setSolo(false);};
$('start').onclick=()=>start();
$('helpBtn').onclick=help;
$('soundBtn').onclick=()=>{prefs.sound=!prefs.sound;audio.setEnabled(prefs.sound);tap();soundIcon();save();};
$('settingsBtn').onclick=settings;
$('close').onclick=closePanel;
$('overlay').onclick=e=>{if(e.target===$('overlay'))closePanel();};
$('pauseBtn').onclick=pause;
$('toLobby').onclick=()=>{tap();hall.home();};
window.addEventListener('resize',()=>{
  view.resize();
  if(mode==='paused')view.race(0,race,prefs.far,countdown);
});
function updateHUD(dt){
  const p=race.p,speed=Math.round(Math.abs(p.speed)*3.6);
  $('place').textContent=race.rank;
  $('time').textContent=timeText(race.time);
  $('lapText').textContent=race.lap+' / '+track.laps;
  $('speed').querySelector('strong').textContent=speed;
  $('speed').querySelector('span').style.transform='scaleX('+Math.min(speed/315,1)+')';
  $('charge').style.transform='scaleX('+(race.nitro===2?1:race.charge)+')';
  document.querySelectorAll('.slots span').forEach((el,i)=>el.classList.toggle('active',race.nitro>i));
  $('hints').hidden=race.time>6;
  toast-=dt;
  if(toast<=0){
    const reverse=Math.cos(p.velocity-track.at(p.s,p.branch).yaw)<-.4;
    const message=reverse?(touchScreen.matches?'逆向行驶 · 点复位回正':'逆向行驶 · R 复位'):'';
    if($('notice').textContent!==message)$('notice').textContent=message;
  }
  const skill=race.airSpray?'空喷':race.landing>0?'落地喷':race.sprays?(race.sprays===2?'双喷':'小喷'):'';
  $('spray').textContent=skill?skill+'  '+(touchScreen.matches?'点击小喷':'[ W ]'):p.drift?(race.driftTime>=.5?'双喷就绪':'漂移集气'):'';
  window.updateForkHint(track,p);
  hudMap(race.cars);
}
function tick(dt){
  if(mode==='countdown'){
    const prev=Math.ceil(countdown);
    countdown-=dt;
    if(countdown<=0){
      mode='drive';raceSignal('GO!','go');
      audio.music.enter(mode);
      audio.event('go');
      if(startAt>=0&&startAt<=.2&&controls.gas)race.launch();
    }else if(prev!==Math.ceil(countdown)){
      raceSignal(Math.ceil(countdown));audio.event('tick');
    }
  } else if(mode==='drive'){
    race.step(dt,controls,prefs.assist,prefs.steer/100);
    if(race.time>.68&&$('centerText').firstChild)$('centerText').replaceChildren();
    if(race.finished)finish();
  }
}
let last=performance.now();
function frame(now){
  let dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(mode==='fade'){
    if(!audio.music.fading){
      const done=whenQuiet;whenQuiet=null;done();
    }
  }else if(mode==='lobby'){
    view.time+=dt;hall.draw(view.time,dt);
  }else if(mode==='menu'){
    view.time+=dt;view.menu(dt);
  }else if(mode==='intro'){
    if(!document.hidden){
      view.time+=dt;
      if(show.intro(dt))startCountdown();
    }
  }else if(mode==='coast'){
    coast(dt);
  }else if(mode==='finished'){
    show.awards(dt);
  }else if(mode==='drive'||mode==='countdown'){
    view.time+=dt;accumulator+=dt;
    while(accumulator>=1/120){
      accumulator-=1/120;tick(1/120);
    }
    if(mode==='coast')coast(dt);
    else{
      view.race(dt,race,prefs.far,countdown);
      updateHUD(dt);
      const p=race.p;
      audio.update(dt,p.speed,Math.abs(p.slip)/.65,p.boost>0?1:(p.mini||p.pad?.65:0),mode==='drive');
    }
  }
  if(show.loading && !document.hidden && mode!=='paused')show.warm();
  requestAnimationFrame(frame);
}
soundIcon();
const hall=createHall(view,garage);
select(prefs.track);
hall.home();
// Browsers may leave the context suspended until a real tap or key press.
audio.unlock(false);
for(const event of ['pointerdown','touchend','keydown']){
  document.addEventListener(event,()=>audio.unlock(),{once:true,capture:true,passive:true});
}
$('loading').hidden=true;
requestAnimationFrame(frame);
