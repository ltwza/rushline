// RUSHLINE collectible pilots. Coordinates are in metres, front towards +Z.
(function () {
  'use strict';
  const pi=Math.PI, tau=pi*2, sin=Math.sin, cos=Math.cos;
  const ink=0x12203b, graphite=0x283255, snow=0xf8fdff, silver=0xb6c8eb, gold=0xffb931;
  // Suit, piping, trim, hair shadow, hair, highlight, iris.
  const looks=[
    [0x00d8ec,ink,gold,ink,ink,snow,ink],
    [0x00bedb,0x163264,0xffcc34,0x162a77,0x139ed8,0x8dffff,0x1c9ddd],
    [0xff557b,0x522044,0xffce57,0x9d2b57,0xf97ba0,0xffd3d8,0xb63061],
    [0x9469f7,0x241958,0x55ffe9,0x20144e,0x6241bb,0xd0a3ff,0x7b43c9],
    [0xffac31,0x2b3761,0x49eee9,0x96734f,0xffdda2,0xfffce2,0x13adbe]
  ];
  const mix=(T,a,b,t)=>new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(t,1)));

  // Collapse the rigid pieces of a body part into an indexed mesh. An
  // optional second mesh carries self-lit accents such as the headphones.
  function sculpt(T,parent) {
    const data=()=>({p:[],n:[],c:[],i:[]}), shell=data(), lamps=data();
    const V=(...a)=>new T.Vector3(...a);
    const side=f=>{f(-1);f(1);};
    function put(geo,color,fullbright=false) {
      const buf=fullbright?lamps:shell;
      const {position:p,normal:n}=geo.attributes,base=buf.p.length/3;
      const rgb=new T.Color();
      for(let k=0;k<p.count;k++) {
        buf.p.push(p.getX(k),p.getY(k),p.getZ(k));
        buf.n.push(n.getX(k),n.getY(k),n.getZ(k));
        rgb.set(typeof color==='function'?color(p.getX(k),p.getY(k),p.getZ(k)):color);
        buf.c.push(rgb.r,rgb.g,rgb.b);
      }
      if(geo.index)for(const v of geo.index.array)buf.i.push(v+base);
      else for(let i=0;i<p.count;i++)buf.i.push(i+base);
      geo.dispose();
    }
    function surface(rows,col,lit=false) {
      const w=rows[0].length,g=new T.BufferGeometry(),index=[];
      g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
      for(let i=0;i<rows.length-1;i++)for(let j=0;j<w-1;j++){
        const a=i*w+j,b=a+w;
        index.push(a,a+1,b,b,a+1,b+1);
      }
      g.setIndex(index);g.computeVertexNormals();
      put(g,col,lit);
    }
    function ball(p,scale,col,n=14,rot=0,lit=false) {
      const g=new T.SphereGeometry(1,n,Math.max(6,n>>1)).scale(...scale);
      put(g.rotateZ(rot).translate(...p),col,lit);
    }
    function bar(a,b,r,col,r2=r,n=12,lit=false) {
      const dir=V(...b).sub(V(...a)),mid=V(...a).lerp(V(...b),.5);
      const g=new T.CylinderGeometry(r2,r,dir.length(),n);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));
      put(g.translate(...mid.toArray()),col,lit);
    }
    function ring(p,r,tube,col,rot=[0,0,0],lit=false,scale=[1,1,1]){
      const g=new T.TorusGeometry(r,tube,6,36).scale(...scale);
      put(g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...p),col,lit);
    }
    const span=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
    function oval(rows,col,n=20) {
      surface(rows.map(([h,w,d,x=0,z=0])=>span(n,t=>[x+w*sin(t*tau),h,z+d*cos(t*tau)])),col);
    }
    // Variable-width locks, ribbons and plumes follow a Catmull-Rom spline.
    function lock(points,col,depth=.46,steps=11,n=8,lit=false) {
      const line=new T.CatmullRomCurve3(points.map(p=>V(...p.slice(0,3))));
      const rows=span(steps,t=>{
        const u=t*(points.length-1),i=Math.min(Math.floor(u),points.length-2);
        const width=points[i][3]*(1-(u-i))+points[i+1][3]*(u-i);
        const p=line.getPoint(t),v=line.getTangent(t),x=V(v.y,-v.x,0).normalize(),z=x.clone().cross(v).normalize();
        return span(n,k=>p.clone().addScaledVector(x,width*cos(k*tau))
          .addScaledVector(z,width*depth*sin(k*tau)).toArray());
      });
      surface(rows,col,lit);
    }
    function star(x,y,z,size,c,points=4,lit=false) {
      const edge=span(points*2,t=>{
        const s=Math.round(t*points*2)%2?.41:1;
        return [x+sin(t*tau)*s*size,y+cos(t*tau)*s*size,z];
      });
      surface([edge,edge.map(()=>[x,y,z+size*.27])],c,lit);
    }
    function finish() {
      for(const b of [shell,lamps])if(b.p.length){
        const g=new T.BufferGeometry();
        for(const [attr,values] of [['position',b.p],['normal',b.n],['color',b.c]])
          g.setAttribute(attr,new T.Float32BufferAttribute(values,3));
        g.setIndex(b.i);
        const opt={vertexColors:true,side:T.DoubleSide};
        const mat=b===lamps?new T.MeshBasicMaterial(opt):new T.MeshPhongMaterial({...opt,specular:0x302b37,shininess:37});
        parent.add(new T.Mesh(g,mat));
      }
    }
    return {ball,bar,side,ring,oval,lock,star,finish,surface,span};
  }
  // Expressions 0–5 are neutral, blink, wink, smile, grin and laugh.
  function expression(time,id,rank) {
    if(rank===0){
      const t=time%2.05;
      if(t<.51)return [2,4,5,3,2][id];
      return t<1.03?[4,2,4,2,5][id]:4;
    }
    if(rank===1)return time%1.64<1.28?5:4;
    if(rank===2)return time%2.49<.6?2:4;
    if((time+id*.63)%4.43<.105)return 1;
    return rank===3?3:0;
  }
  // Small, curved LED patches follow the same ellipsoid as the visor.
  function visor(T,head){
    const frames=[];
    for(let f=0;f<6;f++){
      const frame=new T.Group();
      head.add(frame);frames.push(frame);
      const {surface,span,side,finish}=sculpt(T,frame);
      const pixel=(x,y)=>[.591*sin(x)*cos(y),.565*sin(y),.579*cos(x)*cos(y)];
      const stroke=(l,r,curve,width,col=0x91faff)=>surface([-1,1].map(s=>span(12,u=>{
        const x=l+(r-l)*u;
        return pixel(x,curve(u)+s*width);
      })),col,true);
      side(s=>{
        const wink=f===2&&s===-1;
        if(f===5||wink){
          stroke(.15*s,.48*s,t=>.028-.145*(2*t-1)**2,.041);
        }else if(f===4){
          stroke(.178*s,.452*s,t=>-.002-.111*(2*t-1)**2,.052);
        }else{
          const h=f===1?.031:f===3?.12:.164;
          surface([-1,1].map(v=>span(14,u=>pixel((.315+.083*cos(u*pi))*s,-.06+v*h*(.72+.28*sin(u*pi))))),0x91faff,true);
        }
        if(f>=2){
          for(const x of [.56,.652])stroke(s*x,s*(x+.06),t=>-.202+.084*t,.034,0xff829c);
          stroke(0,.094*s,t=>-.204-(f>3?.091:.045)*(1-t*t),.021);
        }
      });
      finish();frame.visible=f===0;
    }
    return (time,rank)=>{
      const show=expression(time,0,rank);
      frames.forEach((g,i)=>g.visible=i===show);
    };
  }

  // Hand-drawn expressions in a local atlas, projected onto the face.
  function face(T,id,root,standing) {
    const [,rim,,shadow,,gloss,iris]=looks[id];
    const g=new T.SphereGeometry(1,36,24);
    const {position,uv}=g.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)*.5,.5+position.getY(i)*.5);
    g.scale(.474,.451,.432).translate(0,-.04,.046);
    if(typeof document==='undefined'){
      root.add(new T.Mesh(g,new T.MeshBasicMaterial({color:0xffead7})));return ()=>{};
    }
    // Seated drivers only blink, so keep their original two-frame atlas.
    const columns=standing?3:1,size=standing?384:512;
    const atlas=document.createElement('canvas');atlas.width=size*columns;atlas.height=size*2;
    const c=atlas.getContext('2d'),hex=v=>'#'+new T.Color(v).getHexString();
    function ellipse(x,y,w,h,color){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
    }
    function stroke(width,color,coords) {
      c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();
      c.moveTo(coords[0],coords[1]);c.quadraticCurveTo(...coords.slice(2));c.stroke();
    }
    for(let f=0;f<2*columns;f++){
      c.save();c.scale(size/512,size/512);c.translate(256+512*(f%columns),256+(f>=columns?512:0));
      const skin=c.createRadialGradient(0,60,42,0,32,267);
      skin.addColorStop(0,'#fff4e5');skin.addColorStop(.58,'#ffe6d7');skin.addColorStop(1,'#f6af9f');
      c.fillStyle=skin;c.fillRect(-256,-256,512,512);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        const blush=c.createRadialGradient(151,77,5,151,77,53);
        blush.addColorStop(0,f>1?'#ff6d89de':'#ff7d8e99');blush.addColorStop(1,'#ff7d8e00');
        ellipse(151,77,56,35,blush);
        for(let i=0;i<3;i++)stroke(3,'#f48f8b',[139+i*12,79,144+i*12,73,145+i*12,70]);
        stroke(7,hex(shadow),[64,-61,98,-81,143,-62]);
        if(f===1||f===5||f===2&&side===-1){
          stroke(f===5?17:12,'#301f39',[48,30,103,f===5?-45:-22,161,28]);
          stroke(8,'#301f39',[150,18,166,16,172,8]);c.restore();continue;
        }
        ellipse(103,12,62,61,'#ffc3b0');
        ellipse(103,15,61,59,'#fff');
        ellipse(99,12,46,59,hex(rim));
        const fill=c.createLinearGradient(0,-35,0,70);
        fill.addColorStop(0,'#1d143c');fill.addColorStop(.45,hex(iris));fill.addColorStop(1,hex(gloss));
        ellipse(99,11,41,55,fill);
        ellipse(99,2,27,42,'#251936');
        ellipse(99,31,18,12,hex(iris));
        stroke(5,'#fff5b7',[80,49,99,59,118,49]);
        c.fillStyle='#271935';
        c.beginPath();c.moveTo(39,2);c.bezierCurveTo(48,-55,123,-65,155,-34);
        c.lineTo(180,-45);c.lineTo(168,-22);c.lineTo(184,-27);c.lineTo(167,-4);
        c.quadraticCurveTo(167,13,158,29);c.bezierCurveTo(149,-38,83,-49,39,2);c.fill();
        stroke(3,'#b87875',[117,72,134,71,148,58]);
        ellipse(99-side*21,-13,13,16,'#fff');ellipse(99+side*21,27,7,7,'#fff');
        ellipse(99-side*14,33,3,4,'#fff');ellipse(99+side*31,-10,3,3,'#fff');
        c.restore();
      }
      stroke(4,'#edaa95',[-3,75,0,78,5,75]);
      if(f===2||f>=4){
        const w=f===5?56:44,h=f===5?67:45;
        c.save();c.translate(0,99);
        c.beginPath();c.moveTo(-w,0);c.quadraticCurveTo(0,12,w,0);
        c.bezierCurveTo(.74*w,h*1.37,-.74*w,h*1.37,-w,0);
        c.fillStyle='#8c304e';c.fill();c.clip();
        ellipse(0,h,w*.78,h*.56,'#ff8293');
        ellipse(0,0,w*.93,14,'#fff');c.restore();
      }else if(f===3){
        stroke(8,'#a44860',[-37,107,0,153,37,107]);
      }else if(id===1||id===2){
        ellipse(0,121,26,17,'#944258');ellipse(0,127,20,9,'#ff91a2');
        stroke(9,'#fff3e3',[-28,103,0,113,28,103]);
      } else stroke(5,'#a54964',[-23,112,1,131,23,111]);
      c.restore();
    }
    const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;
    map.repeat.set(1/columns,.5);map.offset.y=.5;
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map}));root.add(mesh);
    return (time,rank)=>{
      const f=expression(time,id,rank);
      map.offset.set((f%columns)/columns,f<columns?.5:0);
    };
  }

  function styleHair(T,id,head) {
    const [paint,ink2,trim,dark,hair,shine]=looks[id];
    const {ball,bar,side,ring,star,lock,surface,span,finish}=sculpt(T,head);
    const shade=(x,y,z)=>mix(T,dark,hair,.22+.93*(y+.41));
    const high=(x,y,z)=>mix(T,hair,shine,.37+.27*sin(y*10+.3));
    const tips=(x,y,z)=>mix(T,hair,shine,(-y-.12)*1.8);
    ball([0,.01,-.108],[.549,.539,.46],shade,32);
    // Tailored cap with a scalloped lower edge that wraps around the ears.
    surface(span(16,k=>span(44,t=>{
      const a=t*tau,u=Math.max(0,cos(a)),bottom=-.96+1.39*u*u;
      const lat=pi/2*(1-k)+k*bottom,r=cos(lat);
      return [.551*r*sin(a),.015+.552*sin(lat),-.012+.536*r*cos(a)];
    })),shade);
    // Swept fringe. The front layer curls away from the eyes.
    const fringe=(pts,col=hair)=>lock(pts,col,.48,14,10);
    fringe([[-.044,.5,.178,.08],[-.272,.337,.318,.141],[-.386,.129,.314,.106],[-.392,-.069,.31,.004]],shade);
    fringe([[.036,.489,.177,.09],[.26,.385,.3,.15],[.398,.15,.304,.112],[.396,-.07,.296,.003]],shade);
    if(id===2||id===4){
      side(s=>{
        fringe([[.02*s,.497,.175,.084],[.091*s,.371,.36,.156],[.22*s,.218,.419,.117],[.315*s,.095,.339,.005]],shade);
        fringe([[.03*s,.5,.193,.033],[.14*s,.378,.423,.037],[.243*s,.252,.462,.002]],high);
      });
      fringe([[-.04,.446,.24,.073],[-.04,.314,.444,.11],[.022,.122,.481,.006]],shade);
    }else{
      fringe([[.142,.503,.102,.09],[.077,.389,.354,.178],[-.113,.228,.463,.105],[-.309,.12,.385,.003]],shade);
      fringe([[.095,.46,.221,.071],[.182,.295,.418,.122],[.272,.133,.405,.004]],shade);
      fringe([[.135,.475,.249,.014],[.064,.378,.464,.027],[-.11,.277,.5,.01]],high);
      fringe([[.138,.395,.376,.029],[.048,.244,.475,.064],[-.077,.099,.466,.004]],shade);
    }
    side(s=>{
      // Temple locks and rear locks, each finished with a contrasting accent.
      const m=pts=>pts.map(([x,y,z,w])=>[x*s,y,z,w]);
      const end=id===3?-.62:id===4?-.56:-.39;
      lock(m([[.24,.364,.236,.087],[.436,.2,.25,.108],[.447,-.095,.231,.073],[.372,end,.236,.002]]),tips,.84);
      lock(m([[.46,.1,.315,.009],[.457,-.063,.296,.016],[.422,-.24,.253,.002]]),shine,.38,7);
      for(let j=0;j<4;j++){
        const a=1.35+j*.46;
        lock(m([[.4*sin(a),.32,.37*cos(a)-.07,.071],[.461*sin(a),-.06,.451*cos(a)-.064,.16],
          [.462*sin(a),-.31,.44*cos(a)-.052,.129],[(.56+j*.012)*sin(a),end-.128+.057*cos(j*4),.523*cos(a)-.103,.003]]),shade,.72);
      }
      for(let j=0;j<2;j++){
        const x=.275+j*.055;
        lock(m([[x,.355-j*.06,.395,.003],[x+.021,.335-j*.06,.401,.014],[x+.046,.31-j*.064,.397,.001]]),shine,.34,4,6,true);
      }
    });
    if(id===1){
      side(s=>{
        ball([.442*s,.326,-.168],[.227,.231,.228],shade,20);
        ring([.44*s,.333,-.172],.216,.025,ink2,[.52,0,-s*.71]);
        ring([.44*s,.333,-.164],.22,.013,trim,[.52,0,-s*.71],true);
        ball([.492*s,.454,-.019],[.068,.029,.025],shine,10,s*-.47);
        bar([.449*s,-.093,.008],[.586*s,-.093,.008],.157,ink2);
        bar([.571*s,-.092,.008],[.601*s,-.092,.008],.138,snow);
        bar([.598*s,-.092,.008],[.614*s,-.092,.008],.087,trim,.087,12,true);
        ball([.543*s,-.07,.116],[.044,.055,.048],snow);
        lock([[.56*s,.263,-.2,.03],[.613*s,.071,-.226,.092],[.587*s,-.219,-.226,.115],[.71*s,-.36,-.152,.004]],tips,.82);
      });
      lock([[-.544,-.138,.117,.014],[-.494,-.214,.265,.015],[-.336,-.255,.372,.014]],ink2,.8);
      ball([-.328,-.255,.375],[.065,.035,.035],ink2);
      star(.334,.187,.391,.079,trim,4,true);star(.396,.238,.349,.038,snow);
    }
    if(id===2){
      side(s=>{
        // Hand-rounded cat ear with contrasting inner velvet.
        lock([[.345*s,.28,-.042,.135],[.381*s,.423,-.034,.157],[.448*s,.675,-.039,.014]],ink2,.73,8);
        lock([[.359*s,.369,.074,.075],[.388*s,.46,.075,.089],[.438*s,.608,.008,.005]],0xffafbb,.35,8);
        ball([.494*s,-.051,-.11],[.13,.173,.152],0xc42f58,12,s*.52);
        lock([[.516*s,-.063,-.129,.042],[.605*s,-.285,-.171,.107],[.669*s,-.461,-.243,.077],[.57*s,-.588,-.247,.001]],tips,1);
        bar([.482*s,-.218,.108],[.483*s,-.343,.13],.012,gold);
        ball([.48*s,-.341,.143],[.047,.052,.05],gold);
      });
      for(const [x,y,z,r] of [[-.378,.203,.355,.091],[-.281,.279,.415,.061]]){
        for(let i=0;i<5;i++)ball([x+r*.65*sin(i*tau/5),y+r*.65*cos(i*tau/5),z],[r*.41,r*.55,r*.27],snow,10,-i*tau/5);
        ball([x,y,z+.023],[r*.4,r*.4,r*.19],gold);
      }
    }
    if(id===3){
      side(s=>{
        // Flying comet tails with violet-to-pink tips.
        const tail=(x,y,z)=>mix(T,0x5633a8,0xe883ff,-y*.97);
        lock([[.396*s,.21,-.154,.126],[.61*s,.018,-.212,.177],[.584*s,-.315,-.303,.14],[.748*s,-.653,-.316,.129],[.659*s,-.916,-.204,.001]],tail,.88,19);
        lock([[.58*s,-.102,-.075,.026],[.59*s,-.296,-.154,.026],[.751*s,-.641,-.192,.024],[.711*s,-.802,-.195,.002]],trim,.45,13);
        ring([.518*s,.126,-.13],.174,.025,trim,[pi/2,0,.69*s],true);
        star(.554*s,.124,.07,.087,gold,4,true);
      });
      star(-.346,.23,.379,.108,gold,4,true);star(-.262,.268,.436,.049,snow);
      ball([.247,.489,.08],[.133,.128,.128],0x3d2888,18);
      ring([.247,.489,.08],.192,.018,gold,[1.23,0,.34],true);
      star(.233,.49,.218,.053,trim,4,true);
    }
    if(id===4){
      side(s=>{
        const wave=[[.358*s,.248,-.153,.118],[.48*s,-.031,-.122,.154],[.583*s,-.317,-.036,.147],
          [.495*s,-.542,-.16,.141],[.598*s,-.699,-.271,.085],[.682*s,-.547,-.254,.002]];
        lock(wave,shade,.78,18);
        lock(wave.map(([x,y,z,w])=>[x,y,z+w*.78,.14*w]),shine,.72,18);
        for(let i=0;i<3;i++)lock([[.396*s,.08,.228,.02],[.528*s,.159-i*.065,.145,.076],[s*(.74-i*.062),.41-i*.124,.052,.002]],snow,.67);
        ball([.475*s,.062,.23],[.084,.084,.049],gold);
        star(.475*s,.062,.285,.071,trim,4,true);
      });
      ring([0,.631,-.051],.326,.027,gold,[pi*.5,0,.075]);
      ring([0,.634,-.051],.293,.009,0xfffbab,[pi*.5,0,.075],true);
      star(0,.329,.522,.083,gold);
    }
    if(id<=2)lock([[-.02,.51,.06,.024],[-.086,.621,.046,.037],[.072,.645,.036,.031],[.122,.585,.072,.004]],hair,.75,15);
    finish();
  }

  function makePilotHead(T,id=0,standing=false,paint=0x00d8ec) {
    const head=new T.Group();
    if(id===0){
      const helmet=window.makeKart(T,paint,0,0,'helmet');
      helmet.rotation.y=pi;
      head.add(helmet);
      head.userData.update=visor(T,head);
    } else {
      const blink=face(T,id,head,standing);
      styleHair(T,id,head);
      head.userData.update=blink;
    }
    return head;
  }

  function trophy(T,rank){
    const cup=new T.Group();
    const {bar,side,ring,oval,star,lock,finish}=sculpt(T,cup);
    const [shade,metal,shine]=[
      [0x9f4807,0xffad13,0xfff597],
      [0x455fa6,0xa9ccf2,0xffffff],
      [0x83341a,0xf58445,0xffd39d]
    ][rank-1];
    // Baked reflection bands keep the polished metal readable against every sky.
    const enamel=(x,y,z)=>{
      const a=Math.atan2(x,z);
      const t=.47+.32*cos(a*3.5+.2)+.17*cos(a*8.5-1);
      return t<.53?mix(T,shade,metal,t*1.89):mix(T,metal,shine,(t-.53)*2.1);
    };
    const disk=(bottom,top,r,rr,col)=>bar([0,bottom,0],[0,top,0],r,col,rr,24);
    const rim=(y,r,t,col)=>ring([0,y,0],r,t,col,[pi/2,0,0]);
    disk(-.405,-.385,.176,.176,metal);
    disk(-.385,-.309,.177,.15,ink);
    disk(-.309,-.28,.168,.143,metal);
    disk(-.28,-.214,.142,.05,enamel);
    disk(-.217,-.114,.049,.078,enamel);
    rim(-.182,.061,.017,shine);
    oval([[-.137,.069,.069],[-.10,.144,.144],[-.035,.196,.196],
      [.115,.247,.247],[.151,.266,.266],[.165,.26,.26]],enamel,36);
    disk(.134,.158,.237,.255,shade);
    rim(.164,.261,.018,shine);rim(.125,.252,.008,shade);
    side(s=>{
      lock([[.209*s,.094,0,.023],[.332*s,.13,0,.026],[.397*s,.085,0,.024],
        [.353*s,-.028,0,.025],[.176*s,-.084,0,.015]],metal,1,20);
      lock([[.23*s,.091,.018,.007],[.334*s,.13,.023,.008],[.392*s,.085,.022,.007]],shine,.8,10);
    });
    bar([0,.029,.196],[0,.029,.249],.1,shade,.095,24);
    ring([0,.029,.25],.092,.009,shine);
    star(0,.029,.253,.081,shine,5,true);
    finish();
    cup.scale.setScalar([0,1.08,1,.94][rank]);
    return cup;
  }

  // Keep each glove at its target. The elbow folds out on the same side of
  // the body, with two equal-length segments from shoulder to palm.
  function makeArm(T,body,id,s) {
    const [paint,suit,trim]=looks[id];
    const panel=id===4?snow:paint;
    const upper=new T.Group(),lower=new T.Group(),hand=new T.Group();
    body.add(upper,lower,hand);
    const a=sculpt(T,upper),b=sculpt(T,lower),h=sculpt(T,hand);
    const size=.349;
    a.bar([0,0,0],[0,size,0],.122,panel,.09);
    a.ball([0,size,0],[.099,.099,.099],suit);a.finish();
    b.bar([0,0,0],[0,.29,0],.094,snow,.085);
    b.bar([0,.105,0],[0,.196,0],.1,panel);
    b.bar([0,.196,0],[0,.237,0],.101,trim);
    b.bar([0,.237,0],[0,.293,0],.095,ink);b.finish();
    h.ball([0,0,0],[.103,.099,.096],suit);
    for(let i=0;i<3;i++)h.ball([.014*s,(i-1)*.046,.055],[.077,.034,.049],i===1?graphite:suit,10);
    h.ball([-.061*s,.049,.053],[.048,.063,.045],snow,10);
    h.ball([.086*s,.013,0],[.03,.052,.065],panel,10);h.finish();
    const fingers=new T.Group(),p=sculpt(T,fingers);
    hand.add(fingers);
    for(let i=-1;i<=1;i++){
      p.ball([.059*i,.113,0],[.034,i?.087:.105,.038],suit,12,-i*.15);
      p.ball([.069*i,i?.17:.19,.008],[.03,.033,.035],snow,10);
    }
    p.finish();
    const shoulder=new T.Vector3(.267*s,.357,0),elbow=new T.Vector3();
    const up=new T.Vector3(0,1,0),axis=new T.Vector3(),fold=new T.Vector3();
    function align(group,start,end){
      group.position.copy(start);
      axis.subVectors(end,start);
      group.scale.y=axis.length()/size;
      group.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    return (x,y,z,angle=0,open=false)=>{
      const palm=hand.position.set(x,y,z);
      hand.rotation.z=angle;
      fingers.visible=open;
      axis.subVectors(palm,shoulder);
      const h=Math.sqrt(Math.max(0,size*size-axis.lengthSq()*.25));
      axis.normalize();
      fold.set(.64*s,-1,-.1);
      fold.addScaledVector(axis,-fold.dot(axis)).normalize();
      elbow.lerpVectors(shoulder,palm,.5).addScaledVector(fold,h);
      align(upper,shoulder,elbow);align(lower,elbow,palm);
    };
  }

  function makePilot(T,id=0,paintColor) {
    const pilot=new T.Group(),jacket=new T.Group(),head=makePilotHead(T,id,true,paintColor);
    const [paint,suit,trim]=looks[id],panel=id===4?snow:paint;
    const {ball,bar,ring,star,side,lock,oval,finish}=sculpt(T,pilot);
    const hip=.717;
    pilot.add(jacket); jacket.add(head);
    jacket.position.y=hip;head.position.y=1.734-hip;
    if(id)head.scale.setScalar(.96);
    side(s=>{
      const x=.203*s,z=s===-1?.052:-.042;
      const knee=[.18*s,.412,z+.011];
      // Flexible undersuit, hard-shell knee pad and shin guard.
      bar([.124*s,.746,0],knee,.131,suit,.113,16);
      bar(knee,[x,.156,z],.109,graphite,.096);
      bar([.143*s,.616,.004],[.151*s,.562,.01],.128,id===3?trim:paint,.123);
      ball([.18*s,.412,z+.024],[.12,.112,.113],suit);
      ball([.18*s,.424,z+.111],[.085,.088,.048],id===4?gold:panel);
      bar([x,.195,z],[x,.353,z],.125,id===3?paint:snow,.116);
      bar([x,.299,z],[x,.349,z],.126,suit,.127);
      bar([x,.325,z],[x,.359,z],.129,trim);
      // Wide racing boots and two tread layers. Keep the lowest vertex at y=0.
      oval([[0,.129,.184,x,z+.058],[.024,.148,.221,x,z+.065],[.069,.153,.221,x,z+.064],
        [.105,.135,.201,x,z+.055]],ink,16);
      oval([[.053,.155,.227,x,z+.065],[.087,.156,.225,x,z+.063],[.115,.141,.217,x,z+.059]],panel,16);
      ball([x,.123,z+.063],[.146,.105,.223],id===3?suit:snow,16);
      ball([x,.124,z+.21],[.132,.073,.089],suit);
      bar([x,.136,z],[x,.234,z],.135,panel,.132,16);
      for(let k=0;k<2;k++)bar([x-.073,.18+k*.035,z+.175-k*.039],[x+.073,.18+k*.035,z+.175-k*.039],.02,trim,.02,7);
    });
    finish();
    const body=sculpt(T,jacket),idle=new T.Group(),sleeves=sculpt(T,idle);
    jacket.add(idle);
    body.oval([[-.09,.213,.15],[0,.262,.193],[.136,.219,.163],[.379,.282,.208],
      [.446,.232,.162],[.485,.164,.142]],suit);
    body.oval([[.052,.254,.198],[.213,.249,.19],[.344,.297,.21],[.409,.294,.18],[.48,.166,.137]],panel);
    body.oval([[.026,.263,.195],[.107,.255,.207]],ink);
    body.oval([[.037,.264,.198],[.053,.266,.21]],trim);
    body.oval([[.436,.195,.17],[.559,.21,.18]],suit);
    body.oval([[.466,.214,.19],[.53,.215,.19]],paint);
    body.bar([0,.066,.184],[0,.066,.224],.071,silver,.071,8);
    body.bar([0,.066,.221],[0,.066,.234],.054,ink,.052,8);
    body.star(0,.066,.236,.045,trim);
    body.lock([[0,.099,.201,.014],[0,.259,.204,.012],[0,.45,.157,.013]],ink);
    if(id===1||id===3){
      // Split captain's coat with standing collar, lapels, buttons and cravat.
      body.oval([[-.164,.353,.222],[-.091,.323,.215],[.016,.259,.193]],suit);
      body.oval([[-.153,.356,.229],[-.116,.343,.221]],trim);
      body.lock([[0,.383,.21,.052],[.001,.252,.225,.044],[0,.213,.231,.001]],trim);
    }
    side(s=>{
      body.lock([[.259*s,.389,.075,.047],[.182*s,.328,.173,.055],[.024*s,.22,.206,.04]],id===4?gold:snow);
      body.lock([[.258*s,.311,.107,.019],[.163*s,.252,.172,.016],[.044*s,.165,.204,.014]],suit);
      if(id===1||id===3){
        body.lock([[.173*s,.469,.099,.051],[.181*s,.392,.175,.067],[.058*s,.278,.217,.004]],snow);
        for(let k=0;k<2;k++)body.ball([.127*s,.228-k*.071,.19],[.017,.017,.014],gold,8);
      }
      if(id===2||id===4){
        for(let i=0;i<5;i++){
          const t=s*(.163+i*.326);
          body.lock([[.221*sin(t),.042,.155*cos(t),.045],[.292*sin(t),-.075,.216*cos(t),.083],
            [.346*sin(t),-.18+.021*cos(i*3),.249*cos(t),.026]],i%2?snow:paint,.58,6);
        }
        body.ball([.082*s,.397,.209],[.094,.069,.046],id===2?suit:gold,12,.37*s);
      }
      if(id===4)for(let i=0;i<4;i++){
        body.lock([[.155*s,.214,-.121,.033],[.439*s,.263-i*.078,-.285,.083],[(.717-.032*i)*s,.616-i*.173,-.41,.005]],snow,.72);
      }
      // Armatures pivot about the shoulder, with cuffs, thumb and glove seams.
      const greeting=s===-1&&id!==3&&id!==4;
      const relaxed=id===3&&s===1||id===4;
      const elbow=[s*(greeting?.466:relaxed?.367:.467),.164,relaxed?.02:.066];
      const wrist=greeting?[-.542,.31,.321]:relaxed?[.443*s,-.062,.103]:[.311*s,.069,.206];
      const hand=greeting?[-.548,.351,.366]:relaxed?[.473*s,-.116,.137]:[.294*s,.052,.248];
      const shoulder=[.267*s,.357,0];
      body.ball(shoulder,[.126,.128,.138],suit);
      sleeves.bar(shoulder,elbow,.124,panel,.089);
      body.ball([.301*s,.333,.024],[.124,.117,.14],id===4?gold:snow,14,-s*.45);
      body.ball([.325*s,.345,.133],[.072,.045,.022],paint,10,-s*.46);
      sleeves.ball(elbow,[.099,.097,.103],suit);
      sleeves.bar(elbow,wrist,.093,snow,.085);
      const along=t=>elbow.map((a,i)=>(1-t)*a+t*wrist[i]);
      sleeves.bar(along(.412),along(.69),.101,panel);
      sleeves.bar(along(.695),along(.84),.102,trim);
      sleeves.bar(along(.843),wrist,.091,ink);
      sleeves.ball(hand,[.102,.102,.099],suit,16);
      const [x,y,z]=hand;
      for(let i=0;i<3;i++)sleeves.ball([x+.021*s,y+(i-1)*.043,z+.053],[.069,.034,.051],i===1?graphite:suit,10);
      if(greeting){
        sleeves.ball([x+.057,y+.089,z+.001],[.044,.098,.049],suit,12,-.17);
        sleeves.ball([x+.067,y+.145,z+.014],[.037,.043,.046],snow,10);
      }else sleeves.ball([x-.055*s,y+.043,z+.058],[.047,.052,.051],suit,10);
      sleeves.ball([x+.082*s,y,z],[.031,.057,.062],panel,10);
    });
    body.ball([0,.392,.211],[.068,.071,.025],suit,14);
    body.star(0,.392,.248,.057,trim,4,true);
    body.finish();sleeves.finish();
    const gestures=new T.Group(),cups=[];
    let arms;
    jacket.add(gestures);
    pilot.userData.head=head;
    pilot.userData.update=function(time=0) {
      gestures.visible=false;idle.visible=true;
      const a=time*1.85+id*.61;
      jacket.position.y=hip+.012*sin(a);
      jacket.rotation.set(0,.045*sin(a*.61),0);
      head.rotation.set(-.038+.025*sin(a+.75),.095*sin(a*.71),.034*cos(a*.63)+(id===2?-.08:0),'YXZ');
      head.userData.update(time);
    };
    pilot.userData.present=function(time=0,rank=0,prize){
      gestures.visible=true;idle.visible=false;
      if(!arms)arms=[-1,1].map(s=>makeArm(T,gestures,id,s));
      cups.forEach((cup,i)=>cup.visible=i===rank);
      const joy=[.75,1,.65,.36][rank],a=time*(3+joy*1.3)+id*1.71;
      const beat=sin(a),tilt=sin(a*.49)*joy;
      jacket.position.y=hip+joy*.038*beat;
      jacket.rotation.set(0,.077*tilt,.047*tilt);
      head.rotation.set(-.054-.055*joy*beat,.075*cos(a*.68),-.128*tilt,'YXZ');
      head.userData.update(time,rank);
      if(!rank){
        const w=sin(time*10);
        for(let i=0;i<2;i++){
          const pose=arms[i],s=i*2-1;
          if(id===2)pose(s*.449,.602+.055*w*s,.445,-s*.41);
          else if(id===4||id===0&&!i)pose(s*(.71+.081*w),.687+.048*beat,.292,-s*(.25+.42*w),true);
          else if(i&&id===3)pose(.51,.93+.024*beat,.427,1.08,true);
          else if(i&&id===1)pose(.658,.697+.122*beat,.322);
          else pose(s*.305,.057,.242);
        }
      }else{
        if(!cups[rank]){
          cups[rank]=prize||trophy(T,rank);
          gestures.add(cups[rank]);
        }
        const cup=cups[rank],scale=cup.scale.x;
        const y=.193+joy*(.092+.084*beat),z=.532+.035*beat;
        cup.position.set(0,y,z);
        arms[0](-.377*scale,y+.024,z);
        arms[1]( .377*scale,y+.024,z);
      }
    };
    pilot.userData.update();
    return pilot;
  }
  Object.assign(window,{makePilot,makePilotHead,makeTrophy:trophy});
})();
