// Song files are requested only when selected. The portable build can inline them.
(function(){
  'use strict';
  const recordings=[
    ['butter-fly','Butter-Fly','和田光司'],
    ['miracle','奇迹再现','毛华锋'],
    ['one-last-kiss','One Last Kiss','瞳りょこ'],
    ['fractures','Fractures','ILLENIUM / Nevve'],
    ['empty-love','Empty Love','Lulleaux / Kid Princess'],
    ['galaxy','在银河中孤独摇摆','知更鸟 / HOYO-MiX / Chevy'],
    ['hope','希望有羽毛和翅膀','知更鸟 / HOYO-MiX / Chevy'],
    ['encore','使一颗心免于哀伤（安可）','知更鸟 / HOYO-MiX / Chevy']
  ].map(([id,title,artist])=>({id,title,artist,src:'music/'+id+'.mp3'}));
  window.createRadio=function(player,settings){
    const byId=id=>document.getElementById(id);
    const buttons=document.querySelectorAll('.musicPicker');
    const all=recordings.concat(RaceScores);
    let song=all.find(s=>s.id===settings.song)||recordings[0];
    let list;
    // Previous saves stored the race-only synthesizer switch, off by default.
    if(!settings.song)settings.music=!!settings.sound;
    settings.song=song.id;
    if(!Number.isFinite(settings.volume))settings.volume=65;
    function sync(){
      player.volume(settings.volume/100);
      player.setEnabled(settings.music);
    }
    function update(){
      const active=settings.music&&settings.volume>0;
      const status=player.state;
      const title=active?song.title:'已关闭';
      for(const button of buttons){
        button.querySelector('.musicTitle').textContent=title;
        button.title='选曲 · '+title;
        button.classList.toggle('on',active&&status==='playing');
      }
      if(!byId('songList'))return;
      byId('playingTitle').textContent=song.title;
      byId('playingArtist').textContent=song.artist;
      byId('musicVolume').value=settings.volume;
      byId('volumeText').textContent=settings.volume+'%';
      const toggle=byId('toggleSong');
      const play=active&&status!=='error';
      toggle.setAttribute('aria-label',play?'关闭音乐':'播放音乐');
      toggle.querySelector('use').setAttribute('href',play?'#i-pause':'#i-play');
      byId('songState').textContent=!active?'背景音乐已关闭':status==='error'?'加载失败，点击重试或切换配乐':status==='loading'?'正在加载…':'单曲循环';
      byId('content').classList.toggle('spinning',active&&status==='playing');
      for(const row of byId('songList').children){
        const selected=row.dataset.song===song.id;
        row.setAttribute('aria-pressed',String(selected));
        row.querySelector('use').setAttribute('href',selected&&play?'#i-music':'#i-play');
      }
    }
    function choose(s){
      audio.unlock();
      song=s;
      settings.song=song.id;
      if(!settings.volume)settings.volume=65;
      settings.music=true;
      player.select(song);
      sync();update();save();
    }
    function populate(tracks){
      list=tracks;
      byId('songs').setAttribute('aria-pressed',String(list===recordings));
      byId('scores').setAttribute('aria-pressed',String(list===RaceScores));
      const box=byId('songList');
      box.replaceChildren(...list.map((s,i)=>{
        const row=document.createElement('button');
        row.dataset.song=s.id;
        row.innerHTML='<em>'+pad2(i+1)+'</em><span><strong></strong><small></small></span><svg><use href="#i-play"/></svg>';
        row.querySelector('strong').textContent=s.title;
        row.querySelector('small').textContent=s.artist;
        row.onclick=()=>choose(s);
        return row;
      }));
      update();
      const selected=box.querySelector('[aria-pressed=true]');
      box.scrollTop=selected?selected.offsetTop-(box.clientHeight-selected.offsetHeight)/2:0;
    }
    function step(dir){
      const tracks=song.create?RaceScores:recordings;
      choose(tracks[(tracks.indexOf(song)+dir+tracks.length)%tracks.length]);
      populate(tracks);
    }
    function open(){
      tap();
      panel('music','背景音乐','');
      byId('content').append(byId('radioPanel').content.cloneNode(true));
      byId('prevSong').onclick=()=>step(-1);
      byId('nextSong').onclick=()=>step(1);
      byId('toggleSong').onclick=()=>{
        if(!settings.music||!settings.volume||player.state==='error')return choose(song);
        settings.music=false;
        sync();update();save();
      };
      byId('musicVolume').oninput=e=>{
        settings.volume=Number(e.target.value);
        settings.music=settings.volume>0;
        sync();update();save();
      };
      byId('songs').textContent='歌曲 · '+recordings.length;
      byId('songs').onclick=()=>populate(recordings);
      byId('scores').onclick=()=>populate(RaceScores);
      populate(song.create?RaceScores:recordings);
    }
    for(const button of buttons)button.onclick=open;
    player.onchange=update;
    sync();player.select(song);update();
    return {sync};
  };
})();
