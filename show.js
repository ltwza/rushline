/* Pre-race lineup and awards share the race renderer. */
(function(T){
  'use strict';
  const duration=1.72;
  const tones=[0x10ccf9,0xff7bab,0xff802d,0x56cfff,0xc357ff,0x56efa4,0xff9659,0x31fbe5];
  const metals=[0,0xffbc27,0xaccce9,0xef8547];
  const element=id=>document.getElementById(id);
  const label=(id,value)=>element(id).textContent=value;
  const ease=x=>x*x*(3-2*x);
  const face=id=>{
    const icon=document.createElement('i');
    icon.className='miniature';
    icon.style.backgroundPosition=(id*25)+'% 100%';
    return icon;
  };
  function canvasMap(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  const flat=color=>new T.MeshBasicMaterial({color});
  const satin=color=>new T.MeshPhongMaterial({color,specular:0x47587c,shininess:42});
  const plane=(parent,w,h,map,x,y,z)=>mesh(parent,new T.PlaneGeometry(w,h),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
  function shade(parent,x,y,z,w,d){
    const map=canvasMap(128,128,c=>{
      const g=c.createRadialGradient(64,64,2,64,64,64);
      g.addColorStop(0,'#03102abb');g.addColorStop(.5,'#03102a6a');g.addColorStop(1,'#03102a00');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    });
    const contact=plane(parent,w,d,map,x,y+.009,z);
    contact.rotation.x=-Math.PI/2;
    return contact;
  }
  function band(parent,w,d,y,h,mat,cut=.2){
    const a=w*.5,b=d*.5,s=new T.Shape();
    s.moveTo(-a+cut,-b);s.lineTo(a-cut,-b);s.lineTo(a,-b+cut);
    s.lineTo(a,b-cut);s.lineTo(a-cut,b);s.lineTo(-a+cut,b);
    s.lineTo(-a,b-cut);s.lineTo(-a,-b+cut);s.closePath();
    const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});
    geo.rotateX(-Math.PI/2);
    return mesh(parent,geo,mat,0,y,0);
  }
  function platform(scene,rank,solo){
    const p=new T.Group(),height=[0,1.53,1.12,.82][rank],metal=metals[rank];
    p.position.set([0,0,-2.05,2.05][rank],0,rank===1?.34:0);
    p.rotation.y=[0,0,.1,-.1][rank];
    scene.add(p);
    const w=rank===1?2.12:1.97;
    shade(p,0,0,0,3.18,2.75);
    band(p,w,1.68,0,.18,satin(0x162643));
    band(p,w+.016,1.7,.115,.047,flat(metal));
    band(p,w-.12,1.58,.18,height-.35,satin(0x1d3461));
    band(p,w-.04,1.65,height-.22,.09,satin(metal));
    band(p,w,1.68,height-.14,.07,flat(0xfff9df));
    band(p,w,1.68,height-.07,.07,satin(metal));
    const palette=[null,['#fff4ae','#ffc21b','#df7712'],['#f1fbff','#aed2ed','#6186b2'],['#ffdfac','#fb9a54','#b84e21']][rank];
    const map=canvasMap(640,384,(c,W,H)=>{
      const g=c.createLinearGradient(0,0,0,H);
      for(let i=0;i<3;i++)g.addColorStop(i*.5,palette[i]);
      c.fillStyle=g;
      for(const dir of [1,-1]){
        c.save();c.translate(W*.5,H*.54);c.scale(dir,1);
        for(let i=0;i<4;i++){
          const x=115+i*44; c.globalAlpha=1-.17*i;
          c.beginPath();c.moveTo(x,-48);c.lineTo(x+28,-48);
          c.lineTo(x-10,44);c.lineTo(x-38,44);c.fill();
        }
        c.restore();
      }
      c.translate(W*.5,H*.54);c.textAlign='center';c.textBaseline='middle';
      c.font='italic 1000 316px Arial';
      c.shadowBlur=14;c.shadowColor='#02122c';
      if(solo){
        c.lineWidth=24;c.strokeStyle=g;c.lineCap='round';
        c.beginPath();c.arc(0,4,90,0,Math.PI*2);c.stroke();
        c.beginPath();c.moveTo(-24,-124);c.lineTo(24,-124);
        c.moveTo(0,-48);c.lineTo(0,4);c.lineTo(29,28);c.stroke();
      }else c.fillText(rank,-10,0,222);
    });
    const h=Math.min(.99,height-.3);
    plane(p,h*1.74,h,map,0,height*.47,.797);
    const cup=makeTrophy(T,rank);
    p.add(cup);
    shade(p,0,height,0,1.6,1);
    const tag=document.createElement('div');
    return {p,height,cup,rank,tag,anchor:new T.Vector3()};
  }
  function pennant(scene,x,id){
    const side=Math.sign(x);
    const group=new T.Group();scene.add(group);group.position.set(x,0,-1.94);
    group.rotation.z=-side*.13;
    const color='#'+tones[id].toString(16).padStart(6,'0');
    mesh(group,new T.CylinderGeometry(.036,.053,3.75,10),satin(0x193a6e),0,1.81);
    mesh(group,new T.CylinderGeometry(.033,.033,.87,8),satin(0xffe68a),-side*.358,3.6).rotation.z=Math.PI/2;
    const map=canvasMap(192,768,(c,w,h)=>{
      c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(w/2,h-63);c.lineTo(0,h);c.clip();
      const fill=c.createLinearGradient(0,0,0,h);
      fill.addColorStop(0,color);fill.addColorStop(.23,'#143670');fill.addColorStop(1,'#071638');
      c.fillStyle=fill;c.fillRect(0,0,w,h);c.fillStyle=color;c.fillRect(0,0,10,h);c.fillRect(w-10,0,10,h);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        c.fillStyle=(i+j)%2?'#ebffff':'#14284e';c.fillRect(i*48,j*48-48,48,48);
      }
      c.translate(94,404);c.rotate(-Math.PI/2);c.textAlign='center';c.fillStyle='#fff';
      c.font='italic 1000 94px Arial';c.fillText('RUSHLINE',0,34,470);
    });
    plane(group,.72,2.84,map,-side*.402,2.15,0);
  }
  function parkedCar(scene,entry){
    const car=makeKart(T,entry.paint,0,entry.car,-1);
    car.position.set(-2.11,.02,-.58);car.rotation.y=2.38;car.scale.setScalar(.63);scene.add(car);
    return car;
  }
  function* podium(scene,entries,id){
    const solo=entries.length===1;
    const deck=new T.Group();scene.add(deck);
    const pool=mesh(deck,new T.CylinderGeometry(9.5,10,.5,96),satin(0x273e68),0,-.25,0);
    pool.scale.z=.49;
    for(const [radius,width,color] of [[9.4,.08,0x142651],[9.23,.12,tones[id]],[9.08,.018,0xefffff],[8.68,.04,0x6887aa],[7.12,.05,tones[id]],[5,.04,0x708cc0]]){
      const ring=mesh(deck,new T.RingGeometry(radius-width,radius,112),flat(color),0,.006,0);
      ring.rotation.x=-Math.PI/2;ring.scale.y=.49;
    }
    for(const side of [-1,1]){
      pennant(scene,side*(solo?2.5:3.87),id);
      for(let j=0;j<3;j++){
        const strip=mesh(deck,new T.BoxGeometry(.12,.012,2.7),flat(j===0?tones[id]:0x6684aa),side*(1.51+j*.33),.01,2.35);
        strip.rotation.y=-side*.58;
      }
    }
    yield;
    const winners=[];
    for(let rank=1;rank<=(solo?1:3);rank++){
      winners.push(platform(scene,rank,solo));
      yield;
    }
    if(solo){
      const pet=makeCompanion(T,entries[0].pet);
      scene.add(pet);pet.position.set(1.47,.04,.88);pet.scale.setScalar(1.29);pet.rotation.y=-.28;
      winners[0].pet=pet;
      yield;
      winners[0].car=parkedCar(scene,entries[0]);
    }
    const pieces=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide}),155);
    const colors=[0xffe75a,0x48ffff,0xffffff,0xff5486,tones[id],0xffb323];
    let seed=67;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const confetti=Array.from({length:pieces.count},(_,i)=>{
      pieces.setColorAt(i,new T.Color(colors[i%colors.length]));
      const x=(random()-.5)*12;
      return {x,y:random()*6.5,z:random()*4.3-(Math.abs(x)<3.4?3.84:2.4),s:.75+random()*.92,a:random()*6.28};
    });
    pieces.frustumCulled=false;scene.add(pieces);
    const fragment=new T.Object3D();
    const animate=(time,camera)=>{
      for(const {driver,rank,pet,tag,anchor} of winners){
        driver.userData.present(time,rank);
        if(pet)pet.userData.present(time%2.5);
        anchor.set(0,2.6,0);
        driver.localToWorld(anchor).project(camera);
        tag.style.transform='translate('+((1+anchor.x)*innerWidth/2)+'px,'+
          ((1-anchor.y)*innerHeight/2)+'px) translate(-50%,-100%) skewX(-6deg)';
      }
      confetti.forEach(({x,y,z,s,a},i)=>{
        fragment.position.set(x+.38*Math.sin(time*s*2+a),6.44-(y+time*s)%6.5,z);
        fragment.rotation.set(a+time*3,a+time*2,a+time*s*1.6);
        fragment.scale.set(.044*s,.097*s,1);fragment.updateMatrix();
        pieces.setMatrixAt(i,fragment.matrix);
      });
      pieces.instanceMatrix.needsUpdate=true;
    };
    return {winners,animate};
  }

  class RaceShow {
    constructor(view){
      this.view=view;
      this.camera=new T.PerspectiveCamera(27,1,.1,80);
    }
    prepare(race,garage){
      this.entries=this.view.entrants(race,garage);
      this.time=0;
      this.scene=new T.Scene();
      this.pilots=[];
      this.introDone=false;
      this.loading=this.preload(race.track.id);
    }
    // Spread construction over the parade and countdown. Reuse each standing
    // pilot from the parade, even though we don't know the winners yet.
    *preload(id){
      const scene=this.scene,renderer=this.view.renderer;
      showroomLights(scene);
      const map=new T.CanvasTexture(awardSky(id));
      map.colorSpace=T.SRGBColorSpace;
      map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      scene.background=map;
      yield;
      renderer.initTexture(map);
      yield;
      this.stage=yield* podium(scene,this.entries,id);
      yield;
      this.camera.clearViewOffset();
      this.camera.position.set(0,2,13);
      this.camera.lookAt(0,2,0);
      renderer.compile(scene,this.camera);
      yield;
      while(!this.introDone)yield;
      for(const entry of this.entries){
        if(this.pilots[entry.i])continue;
        const pilot=makePilot(T,entry.pilot,entry.paint);
        pilot.userData.present(0,0);
        this.pilots[entry.i]=pilot;
        scene.add(pilot);
        yield;
      }
      // Use the same output format as the real ceremony. An empty scissor
      // uploads geometry and warms the display shaders without changing a pixel.
      const box=renderer.getScissor(new T.Vector4()),test=renderer.getScissorTest();
      try{
        renderer.setScissor(0,0,0,0);
        renderer.setScissorTest(true);
        renderer.render(scene,this.camera);
      }finally{
        renderer.setScissor(box);
        renderer.setScissorTest(test);
      }
    }
    warm(){
      if(this.loading?.next().done)this.loading=null;
    }
    parkPilot(){
      if(!this.group)return;
      const pilot=this.pilots[this.index]=this.driver;
      pilot.position.set(0,0,0);pilot.rotation.set(0,0,0);
      this.scene.add(pilot);
      releaseModel(this.group);
      this.group=this.kart=this.driver=this.pet=this.shadow=null;
    }
    repaint(){
      if(!this.scene||this.entries[0].paint===this.view.paint)return;
      const entry=this.entries[0];
      entry.paint=this.view.paint;
      if(this.pilots[0]){
        releaseModel(this.pilots[0]);
        const pilot=this.pilots[0]=makePilot(T,entry.pilot,entry.paint);
        pilot.userData.present(0,0);this.scene.add(pilot);
      }
      const slot=this.stage?.winners[0];
      if(slot?.car){
        releaseModel(slot.car);
        slot.car=parkedCar(this.scene,entry);
      }
    }
    open(){
      const v=this.view;
      v.models.forEach(m=>m.visible=false);
      label('paradeTrack',v.track.name);
      label('paradeTrackEn',v.track.en);
      element('parade').hidden=false;
      element('showOrder').replaceChildren(...this.entries.map(entry=>{
        const item=document.createElement('div');
        item.append(face(entry.pilot),document.createElement('b'));
        return item;
      }));
      this.index=-1;
      this.intro(0);
    }
    reveal(index){
      this.parkPilot();
      const entry=this.entries[index],catalog=Collection.catalog;
      const group=this.group=new T.Group(),v=this.view;
      this.index=index;
      const road=v.track.at(15+index*7);
      group.position.set(road.x,road.y+.058,road.z);
      group.rotation.y=[.25,-.58,.14,.75,-.32,.48][index];
      v.scene.add(group);
      const kart=this.kart=makeKart(T,entry.paint,0,entry.car,-1);
      const driver=this.driver=makePilot(T,entry.pilot,entry.paint);
      const pet=this.pet=makeCompanion(T,entry.pet);
      group.add(kart,driver,pet);
      kart.rotation.y=2.31;driver.rotation.y=-.08;pet.rotation.y=-.26;
      this.shadow=shade(group,1.39,0,.55,1.85,1.22);
      pet.scale.setScalar(1.18);
      label('paradeNumber',pad2(index+1));
      label('paradeName',entry.name);
      element('yourCar').hidden=!!entry.i;
      label('paradeCar',catalog.cars[entry.car].name);
      label('paradePilot',catalog.pilots[entry.pilot].name);
      label('paradePet',catalog.pets[entry.pet].name);
      const strip=element('showOrder');
      Array.from(strip.children).forEach((item,i)=>{
        item.classList.toggle('current',i===index);
        item.lastChild.style.transform='scaleX('+(i<index?1:0)+')';
      });
      audio.event('reveal');
    }
    intro(dt){
      this.time+=dt;
      const index=Math.floor(this.time/duration);
      if(index>=this.entries.length)return true;
      if(this.index!==index)this.reveal(index);
      const t=this.time-index*duration,x=t/duration;
      const v=this.view,cam=v.camera,group=this.group;
      this.driver.userData.present(t,0);
      this.pet.userData.present(t);
      this.kart.userData.update(dt,0,-.23,0,0,t);
      const side=index%2?1:-1, u=x*.4+.6*ease(x);
      const portrait=cam.aspect<.83;
      const aim=new T.Vector3(-.08,portrait?.95:.89,0);
      const yaw=side*(.24-.39*u)*(portrait?.42:1);
      const dist=(9.88-.86*u)*Math.max(1,(portrait?1.14:1.81)/cam.aspect);
      this.kart.position.set(portrait?-.16:-1.2,0,portrait?-1.42:-.12);
      this.driver.position.set(portrait?.21:1.39,0,portrait?1.58:.55);
      this.pet.position.set(portrait?1.55:2.64,0,portrait?1.76:.75);
      this.shadow.position.copy(this.driver.position);this.shadow.position.y=.009;
      cam.position.set(dist*Math.sin(yaw),(portrait?dist*.31:1.6)+.74*(index%3===1?1-u:u),dist*Math.cos(yaw));
      group.localToWorld(cam.position);
      cam.lookAt(group.localToWorld(aim));
      cam.fov=29;
      v.render(null);
      element('showOrder').children[index].lastChild.style.transform='scaleX('+x+')';
      const phase=x>.9?x-1:index===0?1:x;
      element('parade').querySelector('.curtain').style.transform='translateX('+Math.min(150,phase*1400)+'%) skewX(-23deg)';
      return false;
    }
    endIntro(){
      this.parkPilot();
      this.introDone=true;
      element('parade').hidden=true;
    }
    clear(){
      this.endIntro();
      if(this.scene){
        this.scene.background?.dispose();
        releaseModel(this.scene);
        this.stage?.winners.forEach(slot=>slot.tag.remove());
        this.scene=this.stage=this.loading=this.pilots=null;
      }
      element('ceremony').hidden=true;
    }
    finish(race,order,coins,best,pb){
      const track=race.track,solo=order.length===1;
      this.pilots.forEach(driver=>driver.visible=false);
      for(const slot of this.stage.winners){
        const {p,rank,cup,height,tag}=slot;
        const entry=this.entries[order[rank-1].i];
        const driver=slot.driver=this.pilots[entry.i];
        driver.visible=true;
        p.add(driver);driver.position.y=height;
        driver.userData.present(0,rank,cup);
        tag.className='medallist'+(entry.i?'':' personal');
        tag.textContent=entry.name;
        element('ceremony').append(tag);
      }
      this.time=0;
      label('awardTrack',track.name);
      label('awardTrackEn',track.en);
      const place=element('placeResult');
      if(solo)place.textContent='计时完成';
      else place.innerHTML='第 <strong>'+race.rank+'</strong> 名';
      label('totalTime',timeText(race.time));
      label('recordTime',timeText(pb));
      element('newBest').hidden=!best;
      const list=element('orderList');
      list.replaceChildren();
      for(const [i,car] of order.entries()){
        const entry=this.entries[car.i];
        const row=document.createElement('div');
        row.className='rankRow'+(car.i?'':' personal');
        row.innerHTML='<span class="position">'+(solo?'–':pad2(i+1))+'</span>';
        const name=document.createElement('strong');
        name.textContent=entry.name;
        row.append(face(entry.pilot),name);
        if(!car.i){
          const self=document.createElement('small');self.textContent='你';row.append(self);
        }
        const time=document.createElement('b');
        time.textContent=timeText(car.finishTime);row.append(time);
        list.append(row);
      }
      element('lapTimes').innerHTML=race.splits.map((t,i)=>
        '<span>第 '+(i+1)+' 圈<b>'+timeText(t-(race.splits[i-1]||0))+'</b></span>').join('');
      label('earnings','+'+coins);
      label('nextTrack',track.id===routes.length-1?'回到首关':'下一关');
      element('ceremony').hidden=false;
      this.awards(0);
    }
    awards(dt){
      this.time+=dt;
      const t=this.time,w=innerWidth,h=innerHeight,aspect=w/h,vertical=aspect<=1.1;
      const cx=vertical?.5:aspect<=1.4?.305:.322,cy=vertical?.25:.503;
      const span=Math.max(vertical?11.4:5.72,(vertical?7.74:11.99)/aspect);
      const z=11.9+.21*Math.cos(.79*t)+1.38*Math.exp(-3*t);
      const cam=this.camera;
      cam.fov=360/Math.PI*Math.atan(span/24);
      cam.setViewOffset(w,h,w*(.5-cx),h*(.5-cy),w,h);
      cam.position.set(.55*Math.sin(.52*t)-1.55*Math.exp(-2*t),3.56,z);
      cam.lookAt(0,1.98,0);
      cam.updateMatrixWorld();
      const bg=this.scene.background;
      const width=vertical?Math.min(.98,aspect*1.18):.982;
      bg.repeat.set(width,Math.min(vertical?2.36:1.22,width*2/aspect));
      bg.offset.set((1-width)*.27+.007*Math.sin(.52*t),1-bg.repeat.y);
      this.stage.animate(t,cam);
      this.view.renderer.render(this.scene,cam);
    }
  }
  window.RaceShow=RaceShow;
})(THREE);
