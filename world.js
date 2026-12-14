/* Road, signs, lighting and sky. All paint and textures are generated locally. */
(function(T) {
  'use strict';
  const tau=Math.PI*2;
  const css=v=>'#'+v.toString(16).padStart(6,'0');
  const colorCache=new Map();
  function tint(hex) {
    if(!colorCache.has(hex)) colorCache.set(hex,new T.Color(hex));
    return colorCache.get(hex);
  }
  function texture(w,h,paint) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'),w,h);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  function stripe(c,x,y,w,h,lean,color) {
    c.fillStyle=color;c.beginPath();
    c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w+lean,y+h);c.lineTo(x+lean,y+h);c.fill();
  }
  function sky(scene,id,p,rand) {
    const night=id===4||id===7,sunset=id===2||id===6;
    const map=texture(4096,1024,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,night?'#090630':sunset?'#4d338a':'#0a56d7');
      g.addColorStop(.55,css(p.sky));g.addColorStop(1,css(p.horizon));
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<(night?1400:80);i++){
        c.fillStyle='rgba(255,255,255,'+(.08+rand()*(night?.84:.3))+')';
        const x=rand()*w,y=rand()*h,r=rand();
        if(night) c.fillRect(x,y,r*2,r*2);
        else stripe(c,x,700+y*.27,20+r*95,1+r*2,-19,'rgba(255,255,255,.32)');
      }
      if(id===7){
        c.globalCompositeOperation='screen';
        for(let layer=0;layer<2;layer++){
          const rgb=layer?'130,115,255':'21,255,182';
          for(let x=0;x<w;x+=2){
            const a=x/w*tau,y=828-77*layer+66*Math.sin(a*5+layer)+24*Math.sin(a*11-2.3*layer);
            const top=y-205-64*Math.sin(4*a);
            const ray=c.createLinearGradient(0,top,0,y+20);
            const alpha=.49+.14*Math.cos(a*42)+.14*rand();
            ray.addColorStop(0,'rgba('+rgb+',0)');
            ray.addColorStop(.83,'rgba('+rgb+','+alpha+')');
            ray.addColorStop(1,'rgba('+rgb+',0)');
            c.fillStyle=ray;c.fillRect(x,top,2,y-top+20);
          }
        }
        c.globalCompositeOperation='source-over';
      }
      if(!night) {
        for(let i=0;i<74;i++) {
          const x=rand()*w,y=660+rand()*344;
          const r=12+rand()*52;
          const lumps=Array.from({length:10},()=>[(rand()-.5)*r*4.4,rand()*.5*r, (.22+rand()*.75)*r]);
          for(const offset of [-w,0,w]){
            if(x+offset<-4*r || x+offset>w+4*r)continue;
            c.save();c.translate(x+offset,y);
            const f=c.createLinearGradient(0,-1.35*r,0,.26*r);
            f.addColorStop(0,sunset?'#ffdeb2':'#fff');f.addColorStop(.58,sunset?'#ffbe9b':'#f0fbff');
            f.addColorStop(1,sunset?'#e68083':'#a8ddff');
            c.fillStyle=f;c.globalAlpha=.84;
            c.beginPath();
            for(const [a,b,size] of lumps){
              c.moveTo(a-size*1.26,0);
              c.bezierCurveTo(a-size*1.26,-b-size*1.25,a+size*1.26,-b-size*1.25,a+size*1.26,0);
            }
            c.ellipse(0,0,r*3.4,r*.095,0,0,tau);c.fill();c.restore();
          }
        }
      }
      const x=w*.59,y=night?734: sunset?866:626;
      const glow=c.createRadialGradient(x,y,14,x,y,night?105:225);
      glow.addColorStop(0,night?'#ffacfc':'#fffcdd');glow.addColorStop(1,'rgba(255,210,154,0)');
      c.fillStyle=glow;c.fillRect(0,0,w,h);c.fillStyle=id===7?'#d1fdff':night?'#ffbfff':'#ffffec';
      c.beginPath();c.arc(x,y,night?34:sunset?50:30,0,tau);c.fill();
    });
    const geo=new T.SphereGeometry(760,64,36);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*2-1);
    const dome=new T.Mesh(geo,new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,depthWrite:false}));
    dome.renderOrder=-2;
    dome.rotation.y=Math.PI/2;
    scene.add(dome);
    return dome;
  }

  function addWorld(scene,track) {
    let seed=3477;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const p=track.palette, id=track.id, night=id===4||id===7, w=track.width/2, L=track.length;
    scene.background=new T.Color(p.fog);
    scene.fog=new T.Fog(p.fog,night?56:70,night?365:478);
    const dome=sky(scene,id,p,rand);
    const ambient=new T.HemisphereLight(night?0xcddcff:0xfffbff,night?0x9278df:0xe2eeff,night?1.35:1.86);
    const sun=new T.DirectionalLight(p.sun,night?1.65:2.04);
    sun.position.set(-80,120,55);
    scene.add(ambient,sun);
    const floor=new T.Mesh(new T.PlaneGeometry(2600,2600),new T.MeshBasicMaterial({color:p.ground}));
    floor.rotation.x=-Math.PI*.5;floor.position.y=-4;scene.add(floor);
    const batches=new Map();
    const solid=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
    const textured=map=>new T.MeshBasicMaterial({side:T.DoubleSide,map,vertexColors:true});
    const asphalt=texture(1024,1024,(c,W,H)=>{
      c.fillStyle=p.road;c.fillRect(0,0,W,H);
      const img=c.getImageData(0,0,W,H), pix=img.data;
      for(let x=0;x<W;x++){
        const f=1-.33*Math.pow(Math.abs(x/512-1),6)+Math.cos(x/58)*.03+rand()*.025;
        for(let y=0;y<H;y++){
          const j=4*(y*W+x), n=(rand()+rand()-1)*14;
          for(let k=0;k<3;k++)pix[j+k]=pix[j+k]*f+n;
        }
      }
      c.putImageData(img,0,0);
      for(let i=0;i<28;i++){
        const x=rand()*W,y=rand()*H;
        c.fillStyle='rgba(18,30,44,.062)';
        c.fillRect(x,y,2+rand()*9,rand()*780);
      }
      for(const x of [338,686]){
        c.fillStyle='#e0efffa8';c.fillRect(x-4,0,8,158);c.fillRect(x-4,512,8,158);
      }
    });
    asphalt.wrapT=T.RepeatWrapping;
    const roadMat=textured(asphalt);
    function vert(b,v,col,u,t) {
      b.pos.push(...v);b.c.push(col.r,col.g,col.b);b.uv.push(u,t);
    }
    function quad(a,b,c,d,color=0xffffff,mat=solid,v=0,v2=1) {
      if(!batches.has(mat)) batches.set(mat,{pos:[],c:[],uv:[]});
      const batch=batches.get(mat),col=tint(color);
      vert(batch,a,col,0,v);vert(batch,b,col,1,v);vert(batch,c,col,1,v2);
      vert(batch,c,col,1,v2);vert(batch,d,col,0,v2);vert(batch,a,col,0,v);
    }
    const pos=(r,x,y=0)=>[r.x+x*r.rx,r.y+y,r.z+x*r.rz];
    function wall(r,q,x1,y1,x2,y2,color,mat=solid,v=0,v2=1){
      quad(pos(r,x1,y1),pos(r,x2,y2),pos(q,x2,y2),pos(q,x1,y1),color,mat,v,v2);
    }
    function slab(r,x,y,z,dx,dy,dz,color,top,colorSide){
      const [a,b]=[x-dx*.5,x+dx*.5],[f,g]=[z-dz*.5,z+dz*.5];
      const pt=(i,j,k)=>[r.x+i*r.rx+k*r.tx,r.y+j,r.z+i*r.rz+k*r.tz];
      const h=y+dy;
      quad(pt(a,y,f),pt(b,y,f),pt(b,h,f),pt(a,h,f),color);
      quad(pt(a,y,g),pt(b,y,g),pt(b,h,g),pt(a,h,g),colorSide||color);
      for(const u of [a,b])quad(pt(u,y,f),pt(u,y,g),pt(u,h,g),pt(u,h,f),colorSide||color);
      quad(pt(a,h,f),pt(b,h,f),pt(b,h,g),pt(a,h,g),top||color);
    }
    const white=night?0x8ba8ff:0xfaffff;
    function road(start,end,sample,alternate=false,inside=0) {
      const count=Math.ceil((end-start)/(track.forks.length?2.75:2)),step=(end-start)/count;
      const repeats=track.forks.length?(end-start)/25:63;
      let a=sample(start);
      for(let i=0;i<count;i++) {
        const b=sample(start+(i+1)*step),wa=a.width/2||w,wb=b.width/2||w;
        quad(pos(a,-wa),pos(a,wa),pos(b,wb),pos(b,-wb),0xffffff,roadMat,i*repeats/count,(i+1)*repeats/count);
        for(const side of [-1,1]) {
          const x=wa*side,z=wb*side;
          const strip=(u,h,v,k,color)=>quad(pos(a,x+u*side,h),pos(a,x+v*side,k),pos(b,z+v*side,k),pos(b,z+u*side,h),color);
          strip(-.98,.018,-.79,.018,white);
          strip(-.66,.02,0,.02,i%4<2?(alternate?0xffb72a:p.curb):white);
          strip(0,-1.7,0,0,0x324059);
          // In the painted throat the centre divider is flush with the road.
          if(side===inside && Math.min(i,count-i-1)*step<16)continue;
          strip(0,0,0,.19,0x1c3548);
          strip(0,.19,0,.73,i%14<10?(alternate?0x994929:p.rail):0xe2edff);
          strip(0,.73,0,.81,alternate?0xffcb35:p.trim);
          strip(0,.81,.4,.81,white);
          if(i%3===0)slab(a,x+side*.18,0,0,.4,1.07,.24,0x4e6478,white,0x34476a);
          strip(0,.91,0,1.04,alternate?0xffdd46:night?p.trim:0xb7c8d5);
          if(i%8===0)slab(a,x,0,0,.56,.69,.15,white);
        }
        if(i%9===0)slab(a,0,-a.y-4.5,0,wa*1.22,a.y+3.1,2.6,0x556779,0x5c7a88,0x748695);
        a=b;
      }
    }
    let cursor=0;
    for(const f of track.forks){
      road(cursor,f.start,track.baseAt);
      road(f.start,f.end,s=>f.at(s),false,f.side);
      road(f.start,f.end,s=>f.at(s,f.side),true,-f.side);
      cursor=f.end;
    }
    road(cursor,L,track.baseAt);
    // Repeat the same route colours on the gantry, approach arrows and rail.
    for(const f of track.forks){
      const r=track.baseAt(f.start-48);
      for(const side of [-1,1]){
        const alt=side===f.side,tone=alt?0xffd338:0x48e6ff;
        const face=textured(texture(512,144,(c,W,H)=>{
          c.fillStyle='#101f3f';c.fillRect(0,0,W,H);
          c.fillStyle=css(tone);c.fillRect(0,0,W,6);c.fillRect(0,H-7,W,7);
          c.save();c.translate(W/2+side*175,H/2);c.rotate(side*Math.PI*.22);
          c.beginPath();c.moveTo(0,-51);c.lineTo(49,-5);c.lineTo(16,-5);
          c.lineTo(16,48);c.lineTo(-16,48);c.lineTo(-16,-5);c.lineTo(-49,-5);c.fill();c.restore();
          c.fillStyle=alt?'#ffdd52':'#fff';c.textAlign='center';c.textBaseline='middle';
          c.font='900 82px "Microsoft YaHei",sans-serif';
          c.fillText(alt?(f.type==='boost'?'加速道':'近道'):'主路',W/2-side*45,76,294);
        }));
        const l=side<0?-w:.12,h=side<0?-.12:w;
        quad(pos(r,l,5.55),pos(r,h,5.55),pos(r,h,8.86),pos(r,l,8.86),0xffffff,face);
        slab(r,side*(w+.38),0,0,.72,9.05,.74,0x152f4f,tone);
        slab(r,side*(w+.38),.94,-.4,.27,6.8,.1,tone);
        for(let j=0;j<3;j++){
          const d=f.start-32+8*j,x=side*w*.5;
          const a=track.baseAt(d),b=track.baseAt(d+3.6);
          for(const dir of [-1,1]){
            const q=x+dir*3;
            quad(pos(a,q,.055),pos(a,q-dir*1.1,.055),pos(b,x+side*1.1-dir*.55,.055),pos(b,x+side*1.1+dir*.55,.055),tone);
          }
        }
      }
    }
    // Racing line signs face the approaching driver, pointing into the turn.
    const sign=textured(texture(384,128,(c,W,H)=>{
      c.fillStyle='#12203d';c.fillRect(0,0,W,H);
      c.fillStyle=css(p.trim);c.fillRect(0,0,W,7);c.fillRect(0,H-7,W,7);
      for(let j=0;j<3;j++){
        stripe(c,21+j*126,16,52,49,45,'#ffeb44');
        stripe(c,66+j*126,64,52,48,-45,'#ffeb44');
      }
    }));
    for(let s=10;s<L-20;s+=12) {
      if(track.forkAt(s-4)||track.forkAt(s+4))continue;
      const k=track.curve(s,15);
      if(Math.abs(k)<.0103)continue;
      const dir=Math.sign(k), r=track.at(s), x=-dir*(w+.78);
      slab(r,x,0,0,.23,3.1,.27,0x3e5b76);
      const a=track.at(s-dir*3.9),b=track.at(s+dir*3.9);
      quad(pos(a,x,1.36),pos(b,x,1.36),pos(b,x,3.94),pos(a,x,3.94),0xffffff,sign);
    }
    // Slim street lamps and banners along the straights.
    const flag=textured(texture(128,512,(c,W,H)=>{
      c.fillStyle=css(p.rail);c.fillRect(0,0,W,H);
      for(let i=0;i<3;i++)stripe(c,0,48+i*39,128,20,-16,css(p.trim));
      c.save();c.translate(90,189);c.rotate(Math.PI/2);c.fillStyle='#fff';
      c.font='italic 900 53px Arial';c.fillText('RUSHLINE',0,0,290);c.restore();
    }));
    for(let side of [-1,1]) {
      for(let s=23;s<L-10;s+=night?36:64) {
        if(track.forkAt(s))continue;
        const r=track.at(s),x=side*(w+1.4);
        slab(r,x,-.1,0,.22,8.8,.22,0x45516b,0xbaccd3,0x253951);
        slab(r,x-side*1.23,8.35,0,2.67,.35,.56,0x405575,0xcddde8);
        slab(r,x-side*1.75,8.18,0,1.71,.17,.44,night?p.trim:0xf9ffff);
        if(s<160 || s>L-110) {
          const l=side*(w+1.5),u=l+side*1.54;
          quad(pos(r,Math.min(l,u),1.64),pos(r,Math.max(l,u),1.64),pos(r,Math.max(l,u),7.74),pos(r,Math.min(l,u),7.74),0xffffff,flag);
        }
      }
    }
    const line=track.at(0);
    for(let i=0;i<32;i++)for(let j=0;j<3;j++){
      const x=(i-16)*w/16;
      wall(track.at(j*.65),track.at((j+1)*.65),x,.039,x+w/16,.039,(i+j)%2?0xffffff:0x1d2a46);
    }
    for(const side of [-1,1]){
      slab(line,side*(w+.45),0,0,1.55,9.55,2.1,0x213457,white,0x152647);
      slab(line,side*(w+.45),.5,-1.1,.4,8.5,.18,p.trim);
      slab(line,side*(w+.45),.3,0,2.2,1.8,2.6,p.rail);
    }
    slab(line,0,6.64,0,track.width+2.2,2.42,1.9,0x152244,p.rail);
    slab(line,0,6.48,0,track.width,.19,2,p.trim);
    const header=textured(texture(2048,256,(c,W,H)=>{
      c.fillStyle='#162649';c.fillRect(0,0,W,H);
      for(let j=0;j<7;j++)for(let i=0;i<4;i++)if((i+j)%2){
        c.fillStyle='#ffffff';c.fillRect(j*64,i*64,64,64);c.fillRect(W-(j+1)*64,i*64,64,64);
      }
      c.textAlign='center';c.font='italic 1000 190px Arial';c.fillText('RUSHLINE',W/2,199,1030);
    }));
    function banner(x,y) {return [line.x+line.rx*x-line.tx*1.02,line.y+y,line.z+line.rz*x-line.tz*1.02];}
    quad(banner(-9,6.74),banner(9,6.74),banner(9,8.96),banner(-9,8.96),0xffffff,header);
    const pad=textured(texture(512,512,(c,W,H)=>{
      c.fillStyle=night?'#8835ff':'#009efa';c.fillRect(0,0,W,H);
      for(let i=0;i<4;i++)for(const side of [-1,1]){
        const x=side<0?0:W;
        c.save();c.translate(x,0);c.scale(-side,1);
        c.fillStyle='#5dffff';c.fillRect(0,0,12,H);
        c.beginPath();c.moveTo(20,78+i*128);c.lineTo(256,4+i*128);c.lineTo(256,46+i*128);c.lineTo(20,120+i*128);
        c.fillStyle='#eaffff';c.fill();c.restore();
      }
    }));
    track.pads.forEach((s,index)=>{
      const branch=track.padRoutes[index]||0;
      for(let i=0;i<4;i++)
        wall(track.at(s-4+i*2,branch),track.at(s-2+i*2,branch),-5,.057,5,.057,0xffffff,pad,i/4,(i+1)/4);
    });
    const ramp=textured(texture(1024,512,(c,W,H)=>{
      const fill=c.createLinearGradient(0,0,0,H);
      fill.addColorStop(0,'#fff264');fill.addColorStop(.52,'#ff8b1c');fill.addColorStop(1,'#ff4133');
      c.fillStyle=fill;c.fillRect(0,0,W,H);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        const x=j*256,y=i*128;
        c.beginPath();c.moveTo(x+16,y+82);c.lineTo(x+128,y+12);c.lineTo(x+240,y+82);
        c.lineTo(x+240,y+119);c.lineTo(x+128,y+51);c.lineTo(x+16,y+119);
        c.fillStyle='#fff8cc';c.fill();
      }
    }));
    for(const s of track.jumps){
      for(let i=0;i<5;i++){
        const a=track.at(s-10+i*2),b=track.at(s-8+i*2);
        const h=.022+i*.176;
        quad(pos(a,-w,h),pos(a,w,h),pos(b,w,h+.176),pos(b,-w,h+.176),0xffffff,ramp,i/5,(i+1)/5);
      }
      const end=track.at(s);
      quad(pos(end,-w,0),pos(end,w,0),pos(end,w,.9),pos(end,-w,.9),0x663a45);
    }
    for(const [mat,buf] of batches) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(buf.pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(buf.c,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(buf.uv,2));
      scene.add(new T.Mesh(geo,mat));
    }
    const cells=track.cells.map((s,i)=>{
      const gem=new T.Group(),r=track.at(s,track.cellRoutes[i]);
      const hex=new T.Mesh(new T.OctahedronGeometry(.85),new T.MeshPhongMaterial({color:0x2affeb,emissive:0x00baac,flatShading:true}));
      hex.scale.y=1.35;
      const ring=new T.Mesh(new T.TorusGeometry(1.14,.065,6,30),new T.MeshBasicMaterial({color:0xeaffff}));
      gem.add(hex,ring);
      gem.position.fromArray(pos(r,cellLane(i),1.7));scene.add(gem);
      gem.userData={r,s};return gem;
    });
    const scenery=window.makeScenery?.(T,scene,track,id,p);
    return (time,camera,race)=>{
      dome.position.copy(camera.position);
      if(typeof scenery==='function') scenery(time);
      cells.forEach((gem,i)=>{
        gem.visible=!!race && race.cellUsed[i]!==Math.floor(race.p.s/L);
        if(!gem.visible)return;
        gem.rotation.y=-gem.userData.r.yaw+.36*Math.cos(time*2);
        gem.children[0].rotation.y=time*2.4;
        gem.position.y=gem.userData.r.y+1.6+.19*Math.sin(time*4+i);
      });
    };
  }
  window.addWorld=addWorld;
})(THREE);
