(function(T) {
  'use strict';
  const tau=Math.PI*2;
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const lerp=(a,b,t)=>a+(b-a)*t;
  function disposeTree(root) {
    const materials=new Set();
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      o.geometry?.dispose();
      if(o.material)materials.add(o.material);
    });
    materials.forEach(m=>{m.map?.dispose();m.dispose();});
    root.removeFromParent();
  }
  const offset=(obj,r,lane,h)=>obj.position.set(r.x+r.rx*lane,r.y+h,r.z+r.rz*lane);
  const burst=b=>b.boost>0?1:b.pad>0?.77:b.mini>0?.62:0;
  const colors=[0x00d8ec,0xff3f5a,0xffb620,0xb45cff,0x57ec77,0x3367ff];
  const drivers=[0,0,4,3,1,2];

  function raceKart(color,i,variant,driver){
    const kart=makeKart(T,color,i,variant,driver);
    if(driver>0){
      const head=makePilotHead(T,driver);
      head.rotation.y=Math.PI;
      kart.userData.driverMount.add(head);
      kart.userData.pilotHead=head;
    }
    return kart;
  }

  class TyreFx {
    constructor(scene) {
      this.index=0;
      this.last=null;
      const geo=new T.BufferGeometry();
      this.verts=new T.BufferAttribute(new Float32Array(6*3*2*90),3);
      geo.setAttribute('position',this.verts);
      this.skid=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x11182b,transparent:true,opacity:.56,side:T.DoubleSide,depthWrite:false}));
      this.skid.frustumCulled=false;
      scene.add(this.skid);
      const sparks=new T.BufferGeometry();
      this.coords=new T.BufferAttribute(new Float32Array(180*3),3);
      this.parts=Array.from({length:180},()=>({life:0}));
      sparks.setAttribute('position',this.coords);
      this.spark=new T.Points(sparks,new T.PointsMaterial({size:.105,color:0xffcb51,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
      this.spark.frustumCulled=false;
      scene.add(this.spark);
      this.next=0;
    }
    clear(){
      this.last=null;
      this.verts.array.fill(0);this.verts.needsUpdate=true;
      this.parts.forEach(p=>p.life=0);
      this.spark.visible=false;
    }
    update(dt,b,model) {
      const drift=!b.flying&&Math.abs(b.slip)>.22&&b.speed>8;
      if(drift) {
        const pair=[];
        for(const side of [-1,1]){
          const pts=[-.11,.11].map(x=>new T.Vector3(side*.95+x,.06,1.29).applyQuaternion(model.quaternion).add(model.position));
          pair.push(...pts);
          for(let i=0;i<2;i++){
            const p=this.parts[this.next++%this.parts.length];
            p.pos=pts[0].clone();
            p.life=.12+.19*Math.random();
            p.dir=new T.Vector3(Math.random()*5-2.5,Math.random()*4+1,Math.random()*5-2.5);
          }
        }
        if(this.last){
          let j=this.index*12;
          for(const k of [0,2]){
            const a=this.last[k],c=this.last[k+1],d=pair[k],e=pair[k+1];
            for(const pt of [a,c,d,d,c,e])this.verts.setXYZ(j++,pt.x,pt.y,pt.z);
          }
          this.index=(this.index+1)%90;
          this.verts.needsUpdate=true;
        }
        this.last=pair;
      } else this.last=null;
      let j=0;
      for(const p of this.parts)if(p.life>0) {
        p.life-=dt;
        p.dir.y-=dt*14;
        p.pos.addScaledVector(p.dir,dt);
        this.coords.setXYZ(j++,p.pos.x,p.pos.y,p.pos.z);
      }
      this.spark.visible=j>0;this.coords.needsUpdate=true;
      this.spark.geometry.setDrawRange(0,j);
    }
  }

  class RaceView {
    constructor(canvas,fx,paint,variant=0,driver=0) {
      this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
      this.renderer.outputColorSpace=T.SRGBColorSpace;
      this.camera=new T.PerspectiveCamera(46,1,.12,1000);
      this.fx=fx;
      this.ctx=fx.getContext('2d');
      this.time=0;
      this.models=colors.map((hex,i)=>i?raceKart(hex,i,i,drivers[i]):null);
      this.setEquipment(paint,variant,driver);
      this.resize();
    }
    resize(){
      this.renderer.setPixelRatio(Math.min(1.7,devicePixelRatio,Math.sqrt(3600000/(innerWidth*innerHeight))));
      this.renderer.setSize(innerWidth,innerHeight);
      this.camera.aspect=innerWidth/innerHeight;
      this.camera.updateProjectionMatrix();
      this.fx.width=innerWidth;this.fx.height=innerHeight;
    }
    setEquipment(paint,variant,driver) {
      const code=[paint,variant,driver].join('-');
      if(this.equipment===code)return;
      this.equipment=code;
      this.variant=variant; this.driver=driver;this.paint=paint;
      if(this.models[0])disposeTree(this.models[0]);
      const kart=this.models[0]=raceKart(paint,0,variant,driver);
      if(this.scene)this.scene.add(kart);
    }
    entrants(race,garage) {
      return race.cars.map(({i,name})=>({
        i,name:i?name:garage.name,car:i||this.variant,paint:i?colors[i]:this.paint,
        pilot:i?drivers[i]:this.driver,pet:i?[0,1,0,3,1,2][i]:garage.gear.pets
      }));
    }
    setTrack(track) {
      if(this.scene) {
        this.models.forEach(m=>m.removeFromParent());
        disposeTree(this.scene);
      }
      this.track=track;
      const scene=this.scene=new T.Scene();
      this.world=addWorld(scene,track);
      this.trails=new TyreFx(scene);
      this.models.forEach(m=>scene.add(m));
    }
    reset(){
      this.chaseYaw=null;this.fov=56;this.shake=0;
      this.trails?.clear();
      this.ctx.clearRect(0,0,innerWidth,innerHeight);
    }
    menu(dt) {
      const cam=this.camera, hero=this.models[0], aspect=cam.aspect;
      this.models.forEach((m,i)=>m.visible=!i);
      const narrow=aspect<.79;
      const fov=55;
      const z=5.94*Math.max(1,1.58/aspect)*(narrow?.59:1);
      const x=(narrow?0:aspect<1.2?.13:.157)*2*z*Math.tan(fov*Math.PI/360)*aspect;
      const c=this.track.at(7);
      const yaw=.061+.014*Math.sin(this.time*.23);
      cam.fov=fov;
      offset(cam,c,-2.25,narrow?2.6:1.82);
      cam.rotation.set(narrow?-.11:-.158,-yaw,0,'YXZ');
      hero.position.set(cam.position.x+z*Math.sin(yaw)+x*Math.cos(yaw),c.y+.03,
                        cam.position.z-z*Math.cos(yaw)+x*Math.sin(yaw));
      hero.rotation.set(0,2.17-yaw+.046*Math.sin(this.time*.37),0,'YXZ');
      hero.userData.shadow.position.y=.021;
      hero.userData.shadow.rotation.x=-Math.PI/2;
      hero.userData.shadow.material.opacity=.78;
      hero.userData.update(dt,0,-.25,0,0,this.time);
      hero.userData.pilotHead?.userData.update?.(this.time);
      this.render(null);
    }
    race(dt,race,far,countdown=0) {
      const track=this.track,p=race.p,cam=this.camera;
      const r=track.at(p.s,p.branch);
      const alignment=Math.cos(p.velocity-r.yaw);
      const next=track.at(p.s+14*alignment,p.branch);
      this.models.forEach((model,i)=>{
        const b=race.cars[i];
        model.visible=!!b && (!i || !b.finishTime);
        if(!model.visible)return;
        const road=track.at(b.s,b.branch);
        offset(model,road,b.lane,.036+b.lift);
        model.rotation.set(Math.atan(road.slope)*Math.cos(b.yaw-road.yaw)+b.pitch,-b.yaw,0,'YXZ');
        const shadow=model.userData.shadow;
        shadow.position.y=.021-(b.flying?b.lift:0);
        shadow.rotation.x=-Math.PI/2-(b.flying?b.pitch:0);
        shadow.material.opacity=.78/(1+.62*b.lift);
        model.userData.update(dt,b.speed,b.steer,b.slip/.65,burst(b),this.time);
        model.userData.pilotHead?.userData.update?.(this.time);
      });
      this.trails.update(dt,p,this.models[0]);
      // Follow the car through a U-turn. Blend road guidance to zero when
      // crossing the road sideways so the camera never flips at 90 degrees.
      const axis=r.yaw+(alignment<0?Math.PI:0);
      const guide=Math.min(1,Math.abs(alignment)*1.5);
      const a=p.velocity+guide*(.51*wrap(axis-p.velocity)+.13*wrap(next.yaw-r.yaw))+.10*p.slip;
      if(this.chaseYaw===null)this.chaseYaw=a;
      this.chaseYaw+=wrap(a-this.chaseYaw)*(1-Math.exp(-dt*10.7));
      const v=Math.min(1,Math.abs(p.speed)/64),boost=burst(p);
      const back=(far?9.8:8.18)+.46*v+.33*boost+Math.max(0,1-cam.aspect)*3.6;
      const h=(far?5.24:3.96)+v*.28;
      const center=this.models[0].position;
      const dir=this.chaseYaw;
      this.shake=Math.max(0,this.shake-2.8*dt);
      const grade=Math.cos(dir-r.yaw);
      cam.position.set(center.x-Math.sin(dir)*back,center.y+h-r.slope*grade*back-.48*p.lift+Math.sin(this.time*77)*this.shake*.13,center.z+Math.cos(dir)*back);
      const pitch=-(far?.247:.197)+Math.atan(lerp(r.slope,next.slope,.38)*grade);
      cam.rotation.set(pitch,-dir,p.steer*.018+p.slip*.047,'YXZ');
      // Drop from a wide shot of the grid to the normal chase camera
      // before the last countdown beat. Clock and throttle remain untouched.
      if(countdown>1.35){
        const x=Math.min(1,(countdown-1.35)/1.65),pan=x*x*(3-2*x);
        cam.position.x+=pan*(race.cars.length===1?2.5:5.6);
        cam.position.y+=pan*6.8;cam.position.z+=pan*4.3;
        cam.rotation.set(pitch-.27*pan,-dir+.14*pan,-.035*pan,'YXZ');
      }
      this.fov=lerp(this.fov,55+v*6+boost*7,1-Math.exp(-dt*7));
      cam.fov=this.fov;
      this.render(race);
      this.speedLines(v,boost);
    }
    render(race) {
      this.world(this.time,this.camera,race);
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene,this.camera);
    }
    speedLines(v,b) {
      const c=this.ctx,W=innerWidth,H=innerHeight;
      c.clearRect(0,0,W,H);
      if(b===0&&v<.74)return;
      const a=b*.43+Math.max(0,v-.74)*.44;
      c.save();c.translate(W/2,H*.43);c.scale(W,H);
      c.fillStyle='rgba(198,253,255,'+a+')';
      for(let i=0;i<54;i++){
        const t=i/54*tau,phase=(i*.383+this.time*2.6)%1;
        const x=Math.cos(t),y=Math.sin(t),d=.39+.42*phase;
        c.beginPath();c.moveTo(x*(d-.13),y*(d-.13));c.lineTo(x*d+y*.0012,y*d-x*.0012);c.lineTo(x*d-y*.0012,y*d+x*.0012);c.fill();
      }
      c.restore();
    }
  }
  window.RaceView=RaceView;
  window.releaseModel=disposeTree;
})(THREE);
