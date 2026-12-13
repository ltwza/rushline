(function() {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const damp=(a,b,k,t)=>a+(b-a)*(1-Math.exp(-k*t));
  const lanes=[-3.6,3.6,-3.6,3.6,-3.6,3.6];
  const names=['你','小满','星野','阿澈','Vivi','柠七'];

  // Track coordinates describe position only. Steering and momentum use world angles.
  class Race {
    constructor(track, solo, emit, ratings=[80,80,80,80,80]) {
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
      this.cars=Array.from({length:solo?1:6},(_,i)=>{
        const s=solo?-6:-6-Math.floor((5-i)/2)*8;
        const lane=solo?0:lanes[i], r=track.at(s);
        return {i,s,lane,speed:0,velocity:r.yaw,yaw:r.yaw,steer:0,slip:0,boost:0,mini:0,pad:0,
          lift:0,vertical:0,pitch:0,flying:false,drift:0,think:i*.4,hit:0,name:names[i],finishTime:0};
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
      this.padUsed=track.pads.map(()=>-1);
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
      p.lane=0;
      p.velocity=p.yaw=this.track.at(p.s).yaw;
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
      const loop=this.track.length, s=(b.s+loop)%loop;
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
        b.pitch=.088;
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
    player(dt,k,assist,sensitivity) {
      const p=this.p, t=this.track, r=t.at(p.s);
      const dir=Number(!!k.right)-Number(!!k.left);
      const counter=p.drift && dir===-p.drift;
      this.resetWait-=dt;
      this.cooldown-=dt;
      this.landing-=dt;
      this.buffer-=dt;
      this.sprayWindow-=dt;
      if(this.sprayWindow<=0) this.sprays=0;
      if(!k.drift) this.readyShift=true;
      if(!p.drift && !p.flying && k.drift && dir && this.readyShift && p.speed>13) {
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
      if(k.brake) p.speed=Math.max(-12,p.speed-(p.speed>0?46:12)*dt);
      else if(k.gas || powered) {
        if(p.speed<maxSpeed) {
          const a=(powered?39:21)-Math.min(12,Math.max(0,p.speed)*.21);
          p.speed=Math.min(maxSpeed,p.speed+dt*(a*this.tune.accel-r.slope*24));
        } else p.speed=damp(p.speed,maxSpeed,p.drift?2.8:2.1,dt);
      } else {
        const drag=(p.drift?11:9)*dt;
        p.speed=Math.sign(p.speed)*Math.max(0,Math.abs(p.speed)-drag);
      }
      p.steer=damp(p.steer,dir,dir?10.5:14*this.tune.grip,dt);
      const grip=clamp(Math.abs(p.speed)/11,0,1);
      const tighten=clamp(this.driftTime/.72,0,1);
      const rate=p.drift ? p.drift*(dir?1.19+1.21*tighten:.73+.27*tighten) :
          p.steer*(1.66-.008*Math.min(Math.abs(p.speed),59))*Math.sign(p.speed)*(p.flying?.63:1);
      const diff=wrap(r.yaw-p.velocity);
      const correction=assist && !p.drift && p.speed>4
        ? clamp(diff*(dir?.65:2.65),-.48,.48) : 0;
      p.velocity+=dt*(rate*grip*sensitivity*this.tune.turn+correction);
      if(counter)p.velocity-=p.slip*.16;
      p.velocity=r.yaw+clamp(wrap(p.velocity-r.yaw),-1.32,1.32);
      p.slip=damp(p.slip,p.drift*(dir?.65:.4)/this.tune.grip,counter?24:p.drift?8.5:10.5*this.tune.grip,dt);
      p.yaw=p.velocity+p.slip+.038*p.steer*grip;

      // Project the free displacement onto the local tangent and normal.
      const start=p.s;
      const yawDiff=p.velocity-r.yaw;
      const ds=Math.cos(yawDiff)*p.speed*dt/Math.max(.58,1-p.lane*t.curve(p.s,2));
      p.s=Math.max(-44,p.s+ds);
      p.lane+=Math.sin(yawDiff)*p.speed*dt;
      const edge=t.width/2-1.22;
      if(Math.abs(p.lane)>edge) {
        const side=Math.sign(p.lane), impact=Math.abs(Math.sin(yawDiff));
        p.lane=side*(edge-.06);
        if(p.hit<=0){
          p.speed*=.85-.53*impact;
          if(Math.abs(p.speed)>7) this.emit('hit',impact>.35?'擦碰护栏':'');
          p.hit=.48;
        }
        p.velocity=r.yaw-side*.12*Math.sign(p.speed);
        p.steer*=.22;
        this.endDrift(true);
      }
      if(p.s>start) {
        const lap=Math.floor(p.s/t.length);
        t.pads.forEach((s,i)=>{
          if(!p.flying && this.padUsed[i]!==lap && Math.abs(p.s-lap*t.length-s)<4 && Math.abs(p.lane)<5.5) {
            this.padUsed[i]=lap;
            p.pad=1.05;
            this.emit('spark','加速带');
          }
        });
        t.cells.forEach((s,i)=>{
          if(this.cellUsed[i]===lap || Math.abs(p.s-lap*t.length-s)>1.9) return;
          if(Math.abs(p.lane-cellLane(i))<2.45) {
            this.cellUsed[i]=lap;
            this.emit('pickup','拾取能量');
            this.chargeUp(.36);
          }
        });
      }
    }
    rival(b,dt) {
      const t=this.track;
      const k=t.curve(b.s+10,13);
      const gap=clamp((this.p.s-b.s)/85,-1,1);
      const pace=44.6+t.id*1.68+Math.sin(b.i*5.4)*3.25+gap*3.5;
      const turn=Math.max(Math.abs(k),Math.abs(t.curve(b.s+32,12)));
      if(this.time>b.think) {
        b.think=this.time+5.5+Math.cos(b.s*3.23)*1.9;
        if(this.time>3 && turn<.014) b.boost=1.7;
      }
      const target=pace+(b.boost>0?16:0)-clamp((turn-.012)*540,0,16);
      if(this.time>.14+.065*b.i) b.speed+=clamp(target-b.speed,-22*dt,(18.5-.19*b.speed)*dt);
      const old=b.lane;
      let aim=Math.sin(b.s*.019+b.i*3.5)*3+clamp(k*136,-3,3);
      if(b.s<28) aim=lanes[b.i];
      for(const c of this.cars) {
        if(c!==b && Math.abs(c.s-b.s)<9 && Math.abs(c.lane-b.lane)<3.2) {
          aim+=(c.lane>b.lane?-4:4);
        }
      }
      b.lane=damp(b.lane,clamp(aim,-t.width*.38,t.width*.38),1.7,dt);
      b.s+=b.speed*dt/Math.max(.8,1-b.lane*k);
      b.steer=clamp(k*44,-1,1);
      b.slip=damp(b.slip,Math.abs(k)>.013?k*13:0,5,dt);
      b.velocity=t.at(b.s).yaw+Math.atan2(b.lane-old,Math.max(.01,b.speed*dt));
      b.yaw=b.velocity+b.slip;
    }
    step(dt,keys,assist,sensitivity=1) {
      if(this.finished) return;
      this.time+=dt;
      for(const b of this.cars) {
        const from=b.s;
        b.boost=Math.max(0,b.boost-dt);
        b.mini=Math.max(0,b.mini-dt);
        b.pad=Math.max(0,b.pad-dt);
        b.hit=Math.max(0,b.hit-dt);
        if(!b.i) this.player(dt,keys,assist,sensitivity);
        else {
          this.rival(b,dt);
          if(Math.abs(b.s-this.p.s)<3.85 && Math.abs(b.lane-this.p.lane)<2.22 && Math.abs(b.lift-this.p.lift)<1.35 && !b.finishTime) {
            const away=b.lane>=this.p.lane?1:-1, edge=this.track.width*.5-1.25;
            const push=(2.22-Math.abs(b.lane-this.p.lane));
            b.lane=clamp(b.lane+away*push*.72,-edge,edge);
            this.p.lane=clamp(this.p.lane-away*push*.28,-edge,edge);
          }
        }
        this.jump(b,from,dt);
        if(b.s>=this.finishLine && !b.finishTime) b.finishTime=this.time;
      }
      this.rank=1+this.cars.filter(b=>b.s>this.p.s).length;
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
