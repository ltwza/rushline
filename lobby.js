/* The lobby and garage share a preview scene. Previews never change race gear. */
window.createHall=function(view,g){
  'use strict';
  const stage=new Showroom(view.renderer);
  const items=Collection.catalog;
  const titles={cars:'车库',pets:'宠物',pilots:'车手皮肤'};
  const names={cars:'赛车',pets:'宠物',pilots:'车手'};
  const ratings=['极速','转向','加速度','抓地力','氮气量'];
  const format=n=>n.toLocaleString('zh-CN');
  const sprite=(type,id)=>({cars:0,pets:6,pilots:10,face:15}[type]+id);
  const icon=(type,id)=>{
    const n=sprite(type,id);
    return '<i class="miniature" style="background-position:'+(n%5)*25+'% '+Math.floor(n/5)*100/3+'%"></i>';
  };
  const coin='<i class="coin"></i>';
  let backPack=false,kind=null,which=0,timer;
  function notify(message){
    clearTimeout(timer);
    $('hallToast').hidden=false;$('hallToast').textContent=message;
    timer=setTimeout(()=>$('hallToast').hidden=true,2200);
  }
  function summary(){
    const exp=g.stats.races;
    $('level').textContent='LV.'+pad2(1+Math.floor(exp/5));
    $('xp').style.width=(exp%5)*20+'%';
    $('nickname').textContent=g.name;
    const face=g.owned.pilots.includes(prefs.portrait)?prefs.portrait:g.gear.pilots;
    $('face').innerHTML=icon('face',face);
    $('coins').textContent=format(g.coins);
    $('carThumb').innerHTML=icon('cars',g.gear.cars);
    $('petThumb').innerHTML=icon('pets',g.gear.pets);
    $('skinThumb').innerHTML=icon('face',g.gear.pilots||2);
  }
  function sync(){
    view.setEquipment(carPaint(),g.gear.cars,g.gear.pilots);
    save();summary();
    if(mode==='lobby')stage.display(kind,which,g);
  }
  function home(){
    mode='lobby';race=null;clearInput();hidePanel();view.reset();
    audio.music.enter(mode);
    $('lobby').hidden=$('terrace').hidden=$('hallHome').hidden=$('profile').hidden=false;
    $('menu').hidden=$('hud').hidden=$('shop').hidden=$('shopBack').hidden=true;
    $('lobby').classList.remove('shopping');
    $('terrace').classList.remove('dimmed');
    $('hallToast').hidden=true;
    kind=null;backPack=false;summary();
    stage.display(null,0,g);
    stage.draw(view.time,0);
  }
  function openMode(solo){
    tap();setSolo(solo);menu();
  }
  $('openRace').onclick=()=>openMode(false);
  $('openSolo').onclick=()=>openMode(true);
  $('lobbySettings').onclick=settings;$('hallHelp').onclick=help;
  $('shopBack').onclick=()=>{tap();home();};
  $('balance').onclick=()=>{
    tap();
    panel('coins','我的金币',
      '<div class="prize">'+coin+format(g.coins)+' 金币</div>'+
      row('每场完赛','300 金币')+row('赛道加成','最高 +'+(routes.length-1)*35)+
      row('竞速名次加成','最高 +190')+row('计时完赛加成','+80')+
      row('刷新个人最佳','+80')+
      '<p>初始赠送 1,200 金币。完赛后自动结算，可用来解锁赛车、宠物和车手。金币、装备与成绩保存在当前浏览器中。</p>');
  };
  $('career').onclick=()=>{
    tap();
    const s=g.stats;
    panel('career','个人生涯',
      '<div class="careerGrid">'+[[s.races,'完赛'],[s.wins,'竞速冠军'],[s.podiums,'竞速前三'],[s.solo,'计时挑战']]
        .map(([n,title])=>'<div><b>'+n+'</b>'+title+'</div>').join('')+'</div>'+
      row('累计完赛奖励',format(s.earnings)+' 金币')+
      '<p>每完赛 5 次升一级，距离下一级还差 '+(5-s.races%5)+' 场。</p>'+
      '<table class="records"><thead><tr><th>最快成绩</th><th>六人竞速</th><th>计时挑战</th></tr></thead><tbody>'+
      tracks.map(t=>'<tr><td>'+t.name+'</td><td>'+timeText(prefs.records[t.id+'-race'])+'</td><td>'+timeText(prefs.records[t.id+'-solo'])+'</td></tr>').join('')+'</tbody></table>');
  };
  $('profile').onclick=()=>{
    tap();
    let face=g.owned.pilots.includes(prefs.portrait)?prefs.portrait:-1;
    panel('profile','车手资料',
      '<label for="editName">昵称</label><input id="editName" autocomplete="off" maxlength="10" placeholder="请输入昵称">'+
      '<label>头像</label><div class="avatarChoices">'+[-1,...g.owned.pilots].map(i=>
        '<button data-avatar="'+i+'" aria-pressed="'+(i===face)+'" aria-label="'+(i===-1?'跟随皮肤':items.pilots[i].name)+'">'+
        (i===-1?'跟随<br>皮肤':icon('face',i))+'</button>').join('')+'</div>'+
      '<p>最多 10 个字符。解锁车手皮肤后可使用对应头像。</p><p id="nameError" role="alert"></p>'+
      primary('confirmName','保存资料'));
    $('editName').value=g.name;
    const choices=document.querySelectorAll('[data-avatar]');
    choices.forEach(b=>b.onclick=()=>{
      face=Number(b.dataset.avatar);
      choices.forEach(el=>el.setAttribute('aria-pressed',String(b===el)));
    });
    $('confirmName').onclick=()=>{
      const value=$('editName').value.trim();
      if(!value){$('nameError').textContent='请填写昵称';$('editName').focus();return;}
      g.name=Array.from(value).slice(0,10).join('');
      prefs.portrait=face;
      tap();save();summary();hidePanel();notify('车手资料已保存');
    };
    $('editName').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('confirmName').click();};
  };
  const available=()=>items[kind].map((_,i)=>i).filter(i=>!backPack||g.owned[kind].includes(i));
  function openShelf(type,bag=false){
    kind=type;backPack=bag;
    $('hallHome').hidden=$('profile').hidden=true;
    $('shop').hidden=$('shopBack').hidden=false;
    $('lobby').classList.add('shopping');
    $('terrace').classList.add('dimmed');
    $('shopTitle').textContent=bag?'我的背包':titles[type];
    choose(g.gear[kind]);
  }
  function choose(i){
    which=i;
    const item=items[kind][i],owned=g.owned[kind].includes(i),wearing=g.gear[kind]===i;
    stage.display(kind,i,g);
    $('shelfTitle').innerHTML=backPack?Object.keys(items).map(k=>
      '<button class="bagTab" data-type="'+k+'" aria-pressed="'+(kind===k)+'">'+names[k]+' '+g.owned[k].length+'</button>').join(''):
      '<strong>已拥有 '+g.owned[kind].length+' / '+items[kind].length+'</strong><span>拖动模型旋转查看</span>';
    document.querySelectorAll('.bagTab').forEach(b=>b.onclick=()=>{tap();openShelf(b.dataset.type,true);});
    $('choices').innerHTML=available().map(j=>{
      const owned=g.owned[kind].includes(j);
      return '<button class="itemSlot '+kind+'" data-slot="'+j+'" aria-label="'+items[kind][j].name+'" aria-pressed="'+(j===i)+'">'+
        icon(kind,j)+(g.gear[kind]===j?'<b>已装备</b>':owned?'<b>已拥有</b>':'<em>'+coin+format(items[kind][j].price)+'</em>')+'</button>';
    }).join('');
    document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{tap();choose(Number(b.dataset.slot));});
    const desc=kind==='cars'?'<div class="attributes">'+item.stats.map((value,j)=>{
      const diff=value-items.cars[g.gear.cars].stats[j];
      return '<div><span>'+ratings[j]+'</span><div class="meter"><i style="width:'+value+'%"></i></div><b>'+value+'</b><small class="'+(diff>0?'better':'worse')+'">'+(diff?(diff>0?'+':'')+diff:'')+'</small></div>';
    }).join('')+'</div><p>'+(wearing?'已装备这辆车，可在设置中更改车漆。':'数值变化与当前装备的赛车对比。')+'</p>':
      '<p class="story">'+item.description+'</p><p>'+(kind==='pilots'?'装备后在大厅和比赛中展示，解锁对应头像。':'装备后在大厅陪伴车手。')+'</p>';
    const action=wearing?'已装备':owned?'立即装备':coin+format(item.price)+'　解锁并装备';
    $('itemInfo').innerHTML='<span class="tag">'+item.tag+'</span><h2>'+item.name+'</h2>'+desc+
      '<button id="equip" class="primary" '+(wearing?'disabled':'')+'>'+action+'</button>'+
      (!owned&&g.coins<item.price?'<small class="deficit">还差 '+format(item.price-g.coins)+' 金币</small>':'');
    $('equip').onclick=()=>{
      tap();
      if(owned)return wear(false);
      if(item.price>g.coins){
        panel('short','金币不足','<p>解锁「'+item.name+'」还差 '+format(item.price-g.coins)+' 金币。参加竞速或计时，每次完赛至少获得 300 金币。</p>'+primary('earnCoins','去比赛'));
        $('earnCoins').onclick=()=>openMode(false);
        return;
      }
      panel('purchase','确认解锁','<div class="confirmItem">'+icon(kind,i)+'<strong>'+item.name+'</strong></div>'+
        row('花费',format(item.price)+' 金币')+row('购买后余额',format(g.coins-item.price)+' 金币')+
        primary('buyItem','确认购买并装备')+secondary('cancelBuy','取消'));
      $('buyItem').onclick=()=>wear(true);
      $('cancelBuy').onclick=closePanel;
    };
    function wear(buy){
      if(!Collection.equip(g,kind,i,buy))return;
      hidePanel();sync();choose(i);audio.event('ready');notify('已装备 · '+item.name);
    }
  }
  document.querySelectorAll('[data-hall]').forEach(btn=>btn.onclick=()=>{
    tap();const t=btn.dataset.hall;
    openShelf(t==='bag'?'cars':t,t==='bag');
  });
  for(const id of ['turnPad','shopSpin']){
    const pad=$(id);let prev;
    pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);prev=e.clientX;};
    pad.onpointermove=e=>{
      if(!pad.hasPointerCapture(e.pointerId))return;
      stage.turn+=(e.clientX-prev)*.012;prev=e.clientX;
    };
  }
  function key(e){
    if(kind&&['ArrowLeft','ArrowRight'].includes(e.code)){
      const list=available(),index=list.indexOf(which);
      tap();choose(list[(index+(e.code==='ArrowLeft'?-1:1)+list.length)%list.length]);
    }else if(!kind&&e.code==='Enter'&&e.target.tagName!=='BUTTON'&&!e.repeat)openMode(false);
  }
  return {home,sync,key,draw:(time,dt)=>stage.draw(time,dt)};
};
