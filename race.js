(function() {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // Finished cars always lead active ones. Distance breaks ties within
  // the same physics tick, including a simultaneous finish.
  function raceOrder(a,b) {
    if(a.finishTime===b.finishTime)return b.s-a.s;
    if(!a.finishTime)return 1;
    if(!b.finishTime)return -1;
    return a.finishTime-b.finishTime;
  }
  const damp=(a,b,k,t)=>a+(b-a)*(1-Math.exp(-k*t));
  const lanes=[-3.6,3.6,-3.6,3.6,-3.6,3.6];
  const names=['你','小满','星野','阿澈','Vivi','柠七'];
  // The race director selects a pace once, before the lights go out.
  // No speed adjustments based on the gap to the human during a race.
  function rivalPace(t,{mode,best,stats={}}) {
    const normal=45+t.id, expert=56+t.id*.5, master=65;
    if(mode==='normal')return normal;
    if(mode==='expert')return expert;
    if(mode==='master')return master;
    const count=Math.max(0,(stats.races||0)-(stats.solo||0));
    const success=clamp((stats.wins||0)/Math.max(3,count),0,1);
    const baseline=normal+success*(expert-normal);
    if(!Number.isFinite(best)||best<=0)return baseline;
    const average=(t.mainLength||t.length)*t.laps/best;
    // Approximate net gain over cruising speed on each circuit (m/s)
    // from pads, cornering and nitro, measured over full two-lap runs.
    const gain=[9.6,7.2,8.6,7.7,8.8,11.5,11.4,11.1][t.id]??8;
    return clamp(average*(.93+.06*success)-gain,normal,master);
  }
  // Drivers vary in racing line, pace and reaction time.
  const lines=[0,3.6,-3.5,.5,-1.8,1.75];
  const deficits=[0,6,8.5,1.45,3.6,0];
  const reactions=[0,.21,.18,.13,.12,.08];

  // Track coordinates describe position only. Steering and momentum use world angles.
  class Race {
    constructor(track, solo, emit, ratings=[80,80,80,80,80], challenge={}) {
      this.track=track;
      this.emit=emit;
      // The same budget of five ratings is traded between disciplines.
      const [speed,turn,accel,grip,tank]=ratings.map(n=>n-80);
      this.tune={speed:55+speed*.28,turn:1+turn*.008,accel:1+accel*.009,
        grip:1+grip*.012,boostTime:2.45+tank*.027};
      this.time=0;
      this.lap=1;
      this.splits=[];
      this.finished=false;
      this.finishLine=track.length*track.laps;
      this.pace=rivalPace(track,challenge);
      this.cars=Array.from({length:solo?1:6},(_,i)=>{
        const s=solo?-6:-6-Math.floor((5-i)/2)*8;
        const lane=solo?0:lanes[i], r=track.at(s);
        return {i,s,lane,branch:0,speed:0,velocity:r.yaw,yaw:r.yaw,steer:0,slip:0,boost:0,mini:0,pad:0,
          lift:0,vertical:0,pitch:0,flying:false,drift:0,think:2.6+i*.22,hit:0,name:names[i],finishTime:0,
          lateral:0,passing:-1,side:0,padUsed:track.pads.map(()=>-1)};
      });
      this.p=this.cars[0];
      this.nitro=0;
      this.charge=0;
      this.driftTime=0;
      this.sprays=0;
      this.sprayWindow=0;
      this.cooldown=0;
      this.buffer=0;
      this.airSpray=false;
      this.landing=0;
      this.readyShift=true;
      this.resetWait=0;
      this.cellUsed=track.cells.map(()=>-1);
      this.rank=solo?1:5;
    }
    chargeUp(amount) {
      if(this.nitro===2) return;
      this.charge+=amount;
      if(this.charge>=1) {
        this.nitro++;
        this.charge=this.nitro===2?0:this.charge-1;
        this.emit('ready','氮气就绪');
      }
    }
    reset() {
      if(this.resetWait>0) return;
      this.resetWait=1.2;
      const p=this.p;
      p.lane=0;p.tight=false;
      p.velocity=p.yaw=this.track.at(p.s,p.branch).yaw;
      p.speed=clamp(p.speed*.58,0,22);
      p.slip=p.steer=p.drift=p.boost=p.mini=p.pad=this.sprays=this.driftTime=this.buffer=0;
      p.hit=.7;
      this.emit('click','已复位');
    }
    boost() {
      if(!this.nitro || this.p.boost>.25 || this.p.speed<0) return;
      this.nitro--;
      this.p.boost=this.tune.boostTime;
      this.p.speed=Math.min(88,Math.max(18,this.p.speed+3));
      this.emit('boost',this.p.mini>0?'WC 喷':'氮气加速');
    }
    tapGas() {
      const p=this.p;
      if(this.time<.22 && p.speed<12) {
        this.launch();
      } else if(this.airSpray || this.landing>0) {
        this.emit('spark',this.airSpray?'空喷':'落地喷');
        this.airSpray=false;this.landing=0;
        p.mini=.52;
        p.speed=Math.min(87,p.speed+6);
      } else if(p.drift || (this.sprays>0 && this.cooldown>0)){
        this.buffer=.12;
      } else if(this.sprays>0 && this.sprayWindow>0 && this.cooldown<=0 && !p.drift) {
        this.sprays--;
        p.mini=.54;
        p.speed=Math.min(87,p.speed+6);
        this.cooldown=.14;
        this.sprayWindow=.82;
        this.emit('spark', p.boost>0 ? (this.sprays?'CW 喷':this.double?'CWW 喷':'CW 喷') : (this.double&&!this.sprays?'双喷':'小喷'));
      }
    }
    launch() {
      this.p.mini=.85;
      this.p.speed=15;
      this.emit('spark','完美起步');
    }
    endDrift(cancel=false) {
      const p=this.p;
      if(!cancel && this.driftTime>=.2) {
        this.double=this.driftTime>=.50;
        this.sprays=this.double?2:1;
        this.sprayWindow=1.05;
        this.cooldown=0;
      }
      p.drift=0;
      this.driftTime=0;
    }
    jump(b,from,dt) {
      const loop=this.track.length, s=((b.s%loop)+loop)%loop;
      const edge=this.track.jumps.find(x=>s>=x-10 && s<x);
      if(b.flying){
        b.vertical-=25*dt;
        b.lift+=b.vertical*dt;
        b.pitch=clamp(b.vertical*.014,-.14,.17);
        if(b.lift<=0){
          b.flying=false;
          b.lift=b.vertical=0;
          if(!b.i){this.airSpray=false;this.landing=.65;}
        }
      } else if(edge!=null){
        b.lift=(s-edge+10)*.088;
        b.pitch=.088*Math.cos(b.yaw-this.track.at(b.s,b.branch).yaw);
      } else if(b.s>from && this.track.jumps.some(x=>s>=x && s-(b.s-from)<x)){
        b.flying=true;
        b.lift=.88;
        b.vertical=clamp(b.speed*.17,2,10.9);
        if(!b.i){
          if(b.drift)this.endDrift();
          this.airSpray=b.speed>16;
        }
      } else{
        b.lift=0;
        b.pitch=damp(b.pitch,0,22,dt);
      }
    }
    // The two half-width lanes share one cross section at each end.
    // Change lateral origin there, including when backing out of a fork.
    route(b,from) {
      const t=this.track;
      if(!t.forks?.length)return;
      const prev=t.forkAt(from),next=t.forkAt(b.s);
      if(prev===next)return;
      if(prev){
        b.lane+=(b.branch||-prev.side)*t.width*.25;
        b.branch=0;
      }
      if(next){
        b.branch=b.lane*next.side>1e-6?next.side:0;
        b.lane-=(b.branch||-next.side)*t.width*.25;
      }
      b.passing=-1;
    }
    player(dt,k,assist,sensitivity) {
      const p=this.p, t=this.track, r=t.at(p.s,p.branch);
      const dir=Number(!!k.right)-Number(!!k.left);
      const counter=p.drift && dir===-p.drift;
      this.resetWait-=dt;
      this.cooldown-=dt;
      this.landing-=dt;
      this.buffer-=dt;
      this.sprayWindow-=dt;
      if(this.sprayWindow<=0) this.sprays=0;
      if(!k.drift) this.readyShift=true;
      // At low speed full steering lock gives a compact turning circle.
      // Keep ordinary racing and drift steering at speed.
      p.tight=!!(dir && !p.flying && !p.drift && !p.boost && !p.pad &&
        p.speed>=0 && p.speed<=15 && (p.tight || (dir*p.steer>.65 && (!k.drift||p.speed<=13))));
      if(!p.tight && !p.drift && !p.flying && k.drift && dir && this.readyShift && p.speed>13) {
        this.readyShift=false;
        p.drift=dir;
        this.driftTime=0;
        this.sprays=0;
        p.steer=dir*.85;
        p.speed*=.965;
      }
      if(p.drift) {
        this.driftTime+=dt;
        // A short Shift tap initiates a slide. Steering out can cut it short.
        if(counter || p.speed<9 || (!k.drift && (!dir || this.driftTime>.34))) {
          this.endDrift();
          p.steer=0;
        } else {
          this.chargeUp(dt*(dir?1.16:.73)*clamp(p.speed/48,.32,1.3));
        }
      }
      if(!p.drift && this.buffer>0 && this.cooldown<=0){
        this.buffer=0;
        this.tapGas();
      }
      const active=p.boost>0, mini=p.mini>0, pad=p.pad>0;
      let maxSpeed=this.tune.speed+Number(active)*20+Number(mini)*11+Number(pad)*9;
      maxSpeed=Math.min(maxSpeed,88);
      const powered=active||mini||pad;
      if(p.drift) maxSpeed-=(dir?12:8)/this.tune.grip;
      if(p.tight)maxSpeed=8.5;
      if(k.brake) p.speed=Math.max(-12,p.speed-(p.speed>0?46:12)*dt);
      else if(k.gas || powered) {
        if(p.speed<maxSpeed) {
          const a=(powered?39:21)-Math.min(12,Math.max(0,p.speed)*.21);
          const slope=r.slope*(Math.cos(p.velocity-r.yaw)<0?-1:1);
          p.speed=Math.min(maxSpeed,p.speed+dt*(a*this.tune.accel-slope*24));
        } else p.speed=damp(p.speed,maxSpeed,p.tight?8:p.drift?2.8:2.1,dt);
      } else {
        const drag=(p.drift?11:9)*dt;
        p.speed=Math.sign(p.speed)*Math.max(0,Math.abs(p.speed)-drag);
      }
      p.steer=damp(p.steer,dir,dir?10.5:14*this.tune.grip,dt);
      const grip=clamp(Math.abs(p.speed)/11,0,1);
      const tighten=clamp(this.driftTime/.72,0,1);
      const rate=p.drift ? p.drift*(dir?1.19+1.21*tighten:.73+.27*tighten) :
          p.steer*(1.66-.008*Math.min(Math.abs(p.speed),59))*Math.sign(p.speed)*(p.flying?.63:1);
      const axis=r.yaw+(Math.cos(p.velocity-r.yaw)<0?Math.PI:0);
      const diff=wrap(axis-p.velocity);
      const correction=assist && !p.drift && !p.tight && p.speed>4
        ? clamp(diff*(dir?.65:2.65),-.48,.48) : 0;
      const turn=p.tight?p.steer*Math.min(3.15,p.speed/3):rate*grip;
      p.velocity+=dt*(turn*sensitivity*this.tune.turn+correction);
      if(counter)p.velocity-=p.slip*.16;
      p.velocity=r.yaw+wrap(p.velocity-r.yaw);
      p.slip=damp(p.slip,p.drift*(dir?.65:.4)/this.tune.grip,counter?24:p.drift?8.5:10.5*this.tune.grip,dt);
      p.yaw=p.velocity+p.slip+.038*p.steer*grip;

      // Project the free displacement onto the local tangent and normal.
      const start=p.s;
      const yawDiff=p.velocity-r.yaw;
      const ds=Math.cos(yawDiff)*p.speed*dt/(r.metric||1)/Math.max(.58,1-p.lane*t.curve(p.s,2,p.branch));
      p.s+=ds;
      p.lane+=Math.sin(yawDiff)*p.speed*dt;
      this.route(p,start);
      const fork=t.forks?.length&&t.forkAt(p.s);
      const road=fork?t.at(p.s,p.branch):null;
      const half=(road?.width||t.width)*.5;
      let edge=half-1.22;
      // Ease off the pointed divider as the road opens. Avoid treating
      // a centre-line entry as a head-on impact with a guardrail.
      const side=fork&&(p.branch||-fork.side);
      if(fork && p.lane*side<0){
        const d=((p.s%t.length)+t.length)%t.length;
        const into=ds<0?fork.end-d:d-fork.start;
        if(into<46){
          edge=half-1.22*clamp(into/16,0,1);
          if(Math.abs(p.lane)>edge){
            p.lane=-side*edge;
            if(!p.tight && side*Math.sin(p.velocity-road.yaw)*p.speed<0){
              const facing=Math.cos(p.velocity-road.yaw)<0?-1:1;
              p.velocity=road.yaw+(facing<0?Math.PI:0)+side*.09*Math.sign(p.speed)*facing;
            }
          }
        }
      }
      if(Math.abs(p.lane)>edge) {
        const side=Math.sign(p.lane), impact=Math.abs(Math.sin(yawDiff));
        p.lane=side*(edge-.06);
        if(p.hit<=0){
          p.speed*=.85-.53*impact;
          if(Math.abs(p.speed)>7) this.emit('hit',impact>.35?'擦碰护栏':'');
          p.hit=.48;
        }
        if(!p.tight){
          const facing=Math.cos(yawDiff)<0?-1:1;
          p.velocity=r.yaw+(facing<0?Math.PI:0)-side*.12*Math.sign(p.speed)*facing;
          p.steer*=.22;
        }
        this.endDrift(true);
      }
      if(p.s>start && p.s>=0) {
        const lap=Math.floor(p.s/t.length);
        this.checkPads(p);
        t.cells.forEach((s,i)=>{
          if((t.cellRoutes?.[i]||0)!==p.branch || this.cellUsed[i]>=lap || Math.abs(p.s-lap*t.length-s)>1.9) return;
          if(Math.abs(p.lane-cellLane(i))<2.45) {
            this.cellUsed[i]=lap;
            this.emit('pickup','拾取能量');
            this.chargeUp(.36);
          }
        });
      }
    }
    checkPads(b) {
      if(b.flying || b.s<0 || Math.abs(b.lane)>=5.5)return;
      const t=this.track, lap=Math.floor(b.s/t.length);
      t.pads.forEach((s,i)=>{
        if((t.padRoutes?.[i]||0)===b.branch && b.padUsed[i]<lap && Math.abs(b.s-lap*t.length-s)<4){
          b.padUsed[i]=lap;
          b.pad=b.branch?1.35:1.05;
          if(!b.i)this.emit('spark','加速带');
        }
      });
    }
    racingLine(b,k,width) {
      // Hold the grid lane until clear of the start, then blend into the line.
      if(b.s<=30)return b.lane;
      const open=clamp((b.s-30)/55,0,1);
      const edge=width*.5-1.6;
      let aim=lines[b.i]+clamp(k*178,-4,4);
      // Only the trailing car initiates a pass. Commit to the same side
      // until clear, including when the two cars are alongside each other.
      let other=this.cars[b.passing];
      if(other && (other.finishTime || other.branch!==b.branch || other.s-b.s < -6 || other.s-b.s > 26))other=undefined;
      let nearest=other?other.s-b.s-4:18;
      for(const c of this.cars){
        const gap=c.s-b.s;
        if(c.finishTime || c.branch!==b.branch || c.passing===b.i || gap<=0 || gap>=nearest || Math.abs(c.lane-b.lane)>3.4)continue;
        other=c;nearest=gap;
      }
      if(other!==this.cars[b.passing]){
        if(other){
          b.side=Math.sign(b.lane-other.lane)||Math.sign(lanes[b.i]);
          if(Math.abs(other.lane+3.3*b.side)>edge)b.side*=-1;
        }
        b.passing=other?other.i:-1;
      }
      if(other){
        const clear=other.lane+other.lateral*.33+3.3*b.side;
        aim=b.side>0?Math.max(aim,clear):Math.min(aim,clear);
      }
      const t=this.track;
      if(t.forks?.length){
        const s=b.s%t.length;
        const gate=t.forks.find(f=>f.start>s && f.start-s<165);
        if(gate){
          // Commit early, alternating preferences between drivers and laps.
          const side=(b.i+gate.index+Math.floor(b.s/t.length))%2?-gate.side:gate.side;
          const line=side*t.width*.25+lines[b.i]*.5;
          aim+=(line-aim)*clamp((165+s-gate.start)/108,0,1);
        }
      }
      return lanes[b.i]+(clamp(aim,-edge,edge)-lanes[b.i])*open;
    }
    rival(b,dt) {
      if(this.time<reactions[b.i])return;
      const t=this.track, r=t.at(b.s,b.branch);
      const k=t.curve(b.s+10,13,b.branch), ahead=t.curve(b.s+34,15,b.branch);
      const turn=Math.max(Math.abs(k),Math.abs(ahead));
      const pace=this.pace-deficits[b.i];
      this.checkPads(b);
      // Save nitro for open road or a corner exit.
      if(this.time>b.think && b.pad<.3 && Math.abs(ahead)<.015 && turn<.023){
        b.boost=2.35;
        b.think=this.time+4.15+deficits[b.i]*.12+.4*Math.cos(b.s*.06+b.i);
      }
      const burst=(b.boost>0?18:0)+(b.pad>0?9:0);
      const target=Math.min(88,pace+burst-clamp((turn-.012)*430,0,14));
      const acceleration=(burst?39:24)-Math.min(12,b.speed*.2);
      b.speed+=clamp(target-b.speed,-29*dt,acceleration*dt);

      const aim=this.racingLine(b,k,r.width||t.width);
      const limit=Math.min(7,b.speed*.14);
      const lateral=clamp((aim-b.lane)*2.6,-limit,limit);
      b.lateral+=clamp(lateral-b.lateral,-18*dt,18*dt);
      const edge=(r.width||t.width)*.5-1.25;
      b.lane=clamp(b.lane+b.lateral*dt,-edge,edge);
      const forward=Math.sqrt(Math.max(0,b.speed*b.speed-b.lateral*b.lateral));
      const start=b.s;
      b.s+=forward*dt/(r.metric||1)/Math.max(.8,1-b.lane*k);
      this.route(b,start);
      const heading=Math.atan2(b.lateral,forward);
      b.steer=damp(b.steer,clamp(k*44+heading*2,-1,1),9,dt);
      b.slip=damp(b.slip,clamp(k*13,-.55,.55)*clamp((turn-.009)*130,0,1),5,dt);
      b.velocity=t.at(b.s,b.branch).yaw+heading;
      b.yaw=b.velocity+b.slip;
    }
    // Use the same 120 Hz simulation after the line. A private copy can
    // finish the field over several frames without altering the live race.
    finishField() {
      const run=Object.create(this);
      run.cars=this.cars.map(b=>({...b,padUsed:b.padUsed.slice()}));
      run.p=run.cars[0];
      return (budget=Infinity)=>{
        const deadline=budget===Infinity?Infinity:performance.now()+budget;
        let steps=0;
        while(run.cars.some(b=>!b.finishTime)){
          run.advance(1/120);
          if(++steps%24===0 && performance.now()>=deadline)return null;
        }
        return run.cars.sort(raceOrder);
      };
    }
    standings() {
      return this.finished?this.finishField()():[];
    }
    advance(dt,keys,assist,sensitivity) {
      this.time+=dt;
      for(const b of this.cars) {
        if(b.finishTime)continue;
        const from=b.s;
        b.boost=Math.max(0,b.boost-dt);
        b.mini=Math.max(0,b.mini-dt);
        b.pad=Math.max(0,b.pad-dt);
        b.hit=Math.max(0,b.hit-dt);
        if(!b.i) this.player(dt,keys,assist,sensitivity);
        else {
          this.rival(b,dt);
          for(let i=0;i<b.i && b.s<this.finishLine;i++){
            const c=this.cars[i];
            if(c.finishTime || b.branch!==c.branch || Math.abs(b.s-c.s)>=3.85 || Math.abs(b.lane-c.lane)>=2.22 || Math.abs(b.lift-c.lift)>=1.35)continue;
            const t=this.track;
            if(t.forks?.length && t.forkAt(b.s)!==t.forkAt(c.s))continue;
            const edge=(t.at(b.s,b.branch).width||t.width)*.5-1.25, share=i ? .5 : .72;
            const push=(b.lane>=c.lane?1:-1)*(2.22-Math.abs(b.lane-c.lane));
            b.lane=clamp(b.lane+push*share,-edge,edge);
            c.lane=clamp(c.lane-push*(1-share),-edge,edge);
          }
        }
        this.jump(b,from,dt);
        if(b.s>=this.finishLine){
          b.finishTime=this.time;
          if(b.i)b.speed=b.lateral=b.boost=b.pad=0;
        }
      }
    }
    step(dt,keys,assist,sensitivity=1) {
      if(this.finished) return;
      this.advance(dt,keys,assist,sensitivity);
      this.rank=1+this.cars.filter(b=>raceOrder(b,this.p)<0).length;
      if(this.p.s>=this.track.length*this.lap) {
        this.splits.push(this.time);
        if(this.lap===this.track.laps) {
          this.finished=true;
          this.emit('finish','');
        } else {
          this.lap++;
          this.emit('lap','最后一圈');
        }
      }
    }
  }
  function cellLane(i){return [0,-3.9,3.9,0,3.9,-3.9][i%6];}
  Object.assign(window,{Race,cellLane});
})();
