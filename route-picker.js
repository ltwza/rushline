// Keep group selection in sync with saved races, keyboard navigation and "next".
(function(){
  'use strict';
  const firstLong=5;
  const classic=document.getElementById('classicRoutes');
  const long=document.getElementById('longRoutes');
  const cards=document.getElementById('cards');
  const forks=document.getElementById('forkCount');

  classic.onclick=()=>{tap();select(0);};
  long.onclick=()=>{tap();select(firstLong);};
  window.updateRoutePicker=function(track){
    const isLong=track.id>=firstLong;
    classic.setAttribute('aria-pressed',String(!isLong));
    long.setAttribute('aria-pressed',String(isLong));
    cards.classList.toggle('long',isLong);
    Array.from(cards.children).forEach((card,i)=>{
      card.hidden=(i>=firstLong)!==isLong;
    });
    const count=track.forks?.length||0;
    forks.hidden=!count;
    forks.querySelector('b').textContent='每圈 '+count+' 处分岔';
    const km=(track.mainLength??track.length)*track.laps/1000;
    document.getElementById('distance').textContent=(count?'主线全程 ':'全程 ')+km.toFixed(2)+' km';
  };

  const hint=document.getElementById('forkHint');
  const [left,right]=hint.querySelectorAll('.forkOption');
  const distance=hint.querySelector('strong'),phase=hint.querySelector('small');
  let lastFork,lastReverse;
  window.updateForkHint=function(track,p){
    const s=((p.s%track.length)+track.length)%track.length;
    const reverse=Math.cos(p.velocity-track.at(s,p.branch).yaw)<0;
    const fork=track.forks.find(f=>reverse?s>=f.start&&s<f.end+185:s>=f.start-185&&s<f.end);
    if(!fork){
      if(!hint.hidden)hint.hidden=true;
      return;
    }
    if(lastFork!==fork||lastReverse!==reverse){
      const alt=fork.type==='boost'?'加速道':'近道';
      const onLeft=reverse?fork.side>0:fork.side<0;
      left.querySelector('b').textContent=onLeft?alt:'主路';
      right.querySelector('b').textContent=onLeft?'主路':alt;
      lastFork=fork;
      lastReverse=reverse;
    }
    // Once inside, the lane is relative to the chosen road's own centre.
    const inside=s>=fork.start&&s<fork.end;
    const alternate=inside?p.branch===fork.side:p.lane*fork.side>1e-6;
    const goLeft=reverse!==(alternate?fork.side<0:fork.side>0);
    left.classList.toggle('chosen',goLeft);
    right.classList.toggle('chosen',!goLeft);
    hint.classList.toggle('merging',inside);
    let remaining=reverse?s-fork.end:fork.start-s;
    if(inside){
      remaining=fork.at(s,p.branch).remaining;
      if(reverse)remaining=(alternate?fork.alt:fork.main)-remaining;
    }
    const meters=Math.ceil(remaining);
    const label=inside?'米后合流':'米后分岔';
    if(distance.textContent!==String(meters))distance.textContent=meters;
    if(phase.textContent!==label)phase.textContent=label;
    if(hint.hidden)hint.hidden=false;
  };
})();
