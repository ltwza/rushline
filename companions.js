// Procedural vinyl companions. Each independently animated piece is batched by finish.
(function () {
  'use strict';
  window.makeCompanion = function makeCompanion(T, id = 0) {
    const group = new T.Group(), tau = Math.PI*2, {sin,cos} = Math;
    const pearl = 0xfff9ec, gold = 0xffbe29, ink = 0x14132d, cyan = 0x3bfff4;
    const batches = new Map(), animations = [];
    const vec = (x,y,z) => new T.Vector3(x,y,z);
    function joint(parent,x=0,y=0,z=0) {
      const pivot = new T.Group();
      parent.add(pivot);
      pivot.position.set(x,y,z);
      return pivot;
    }
    const body = joint(group);
    const head = joint(body);
    const eyes = [], smileMesh = joint(head);
    const both = fn => { fn(-1); fn(1); };

    // Negative colors designate luminous inlays and catchlights.
    function add(parent, color, geom, x=0,y=0,z=0,rx=0,ry=0,rz=0) {
      if (!batches.has(parent)) batches.set(parent, [null,null]);
      const pair = batches.get(parent), key = color<0 ? 1 : 0;
      const b = pair[key] || (pair[key]={v:[],n:[],c:[],i:[]});
      const first = b.v.length/3, c = new T.Color(Math.abs(color));
      geom.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')));
      geom.translate(x,y,z);
      const {position,normal} = geom.attributes;
      b.v.push(...position.array);
      b.n.push(...normal.array);
      for(let j=0;j<position.count;j++) b.c.push(c.r,c.g,c.b);
      if (geom.index) for (const idx of geom.index.array) b.i.push(first+idx);
      else for(let j=0;j<position.count;j++) b.i.push(first+j);
      geom.dispose();
    }
    function ball(parent,color,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0) {
      const n=w>.20?32:w>.07?16:w>.023?12:9;
      add(parent,color,new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(w,h,d),x,y,z,rx,ry,rz);
    }
    function hoop(parent,color,x,y,z,r,w,rx=0,ry=0,rz=0,ys=1) {
      add(parent,color,new T.TorusGeometry(r,w,7,32).scale(1,ys,1),x,y,z,rx,ry,rz);
    }
    // Sections are [x,y,z,radius,optional depth]. Caps shrink to a tiny final ring.
    function sweep(parent,color,sections,upright=false,n=12) {
      const p=[],indices=[],pts=sections.map(s=>vec(s[0],s[1],s[2]));
      let axis = null;
      sections.forEach((s,i)=>{
        const c=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
        const dir=upright ? vec(0,1,0) : b.clone().sub(a).normalize();
        if(!axis) axis = Math.abs(dir.x)<.85 ? vec(1,0,0) : vec(0,1,0);
        const binormal=axis.clone().cross(dir).normalize();
        axis=dir.clone().cross(binormal).normalize();
        for(let j=0;j<n;j++){
          const angle=tau*j/n;
          const v=c.clone().addScaledVector(axis,cos(angle)*Math.max(.0001,s[3]))
            .addScaledVector(binormal,sin(angle)*Math.max(.0001,s[4]??s[3]));
          p.push(v.x,v.y,v.z);
          if(i>0) {
            const a=(i-1)*n+j, b=(i-1)*n+(j+1)%n;
            indices.push(a,a+n,b, b,a+n,b+n);
          }
        }
      });
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
      geom.setIndex(indices);
      geom.computeVertexNormals();
      add(parent,color,geom);
    }
    function line(parent,color,w,...points) {
      const path=new T.CatmullRomCurve3(points.map(x=>vec(...x)));
      add(parent,color,new T.TubeGeometry(path,Math.max(5,points.length*3),w,6));
    }
    function star(parent,x,y,z,r,color) {
      const shape=new T.Shape();
      for(let i=0;i<10;i++){
        const a=tau*i/10, q=i%2 ? r*.52 : r;
        shape[i?'lineTo':'moveTo'](sin(a)*q,cos(a)*q);
      }
      shape.closePath();
      add(parent,color,new T.ExtrudeGeometry(shape,{depth:r*.16,bevelSegments:1,bevelThickness:r*.055,bevelSize:r*.055}),x,y,z);
    }
    function eye(side,x,y,z,w,h,tint) {
      const e=joint(head,side*x,y,z);
      e.rotation.y=side*.35;
      eyes.push(e);
      ball(e,ink,0,0,0,w,h,w*.62);
      ball(e,tint,0,-h*.28,w*.39,w*.81,h*.68,w*.19);
      ball(e,0x161128,0,h*.10,w*.5,w*.70,h*.68,w*.15);
      ball(e,-0xffffff,-w*.29,h*.34,w*.64,w*.31);
      ball(e,-0xfff5cf,w*.30,-h*.28,w*.63,w*.135);
    }
    function smile(y,z,w,color=ink) {
      line(smileMesh,color,.006,[-w,y+.011,z-.006],[-.55*w,y-.005,z],[0,y-.008,z+.001],[.55*w,y-.005,z],[w,y+.011,z-.006]);
      both(s=>ball(smileMesh,color,s*w,y+.011,z-.006,.006));
    }

    function fox() {
      const orange=0xff711e, apricot=0xff9f29, toast=0x843124, cream=0xfff3d4, blue=0x1454d9;
      head.position.set(0,.625,.012);
      ball(body,orange,0,.236,-.008,.176,.201,.156);
      ball(body,cream,0,.252,.070,.13,.17,.107);
      const tail=joint(body,.065,.153,-.09);
      sweep(tail,orange,[[0,0,0,.045],[.085,.003,-.057,.085],[.189,.021,-.098,.129],[.28,.067,-.12,.15],[.32,.097,-.126,.153],[.355,.17,-.13,.148]],false,16);
      sweep(tail,cream,[[.355,.17,-.13,.148],[.39,.243,-.134,.133],[.398,.301,-.13,.110],[.38,.368,-.123,.071],[.32,.453,-.137,.001]],false,16);
      sweep(tail,cream,[[.34,.235,-.06,.065],[.299,.189,-.054,.043],[.235,.166,-.053,.001]]);
      both(s=>{
        ball(body,toast,s*.10,.066,.052,.088,.066,.112);
        ball(body,cream,s*.10,.058,.118,.071,.052,.056);
        ball(body,orange,s*.162,.263,.061,.064,.113,.061,.06,0,s*.14);
        ball(body,toast,s*.176,.195,.080,.059,.071,.066);
        ball(body,cream,s*.178,.172,.102,.048,.046,.053);
      });
      // Twin racing scarf with a star-shaped brass clasp.
      hoop(body,blue,0,.398,.007,.168,.045,Math.PI/2);
      hoop(body,0x25c7ff,0,.371,.011,.165,.024,Math.PI/2);
      ball(body,blue,-.167,.386,.036,.071,.066,.068);
      const tie=joint(body,-.163,.378,.035);
      sweep(tie,blue,[[0,0,0,.039],[-.068,-.056,.003,.052,.026],[-.146,-.088,-.009,.056,.022],[-.202,-.071,-.026,.001]]);
      sweep(tie,0x228bff,[[0,0,0,.032],[-.061,-.075,-.018,.044,.02],[-.098,-.151,-.030,.001]]);
      ball(body,0xff991b,0,.350,.201,.051,.051,.017);
      star(body,0,.350,.216,.040,-0xffed5d);
      ball(head,orange,0,0,0,.312,.255,.264);
      ball(head,cream,0,-.154,.126,.155,.086,.098);
      both(s=>{
        const ear=joint(head,s*.182,.142,-.003);
        sweep(ear,orange,[[0,-.069,0,.097,.069],[0,.026,0,.129,.083],[s*.024,.103,0,.097,.062],[s*.056,.173,0,.057,.039],[s*.088,.228,-.002,.01,.012],[s*.092,.231,0,0]],true,16);
        sweep(ear,toast,[[s*.049,.157,-.001,.071,.047],[s*.065,.202,0,.044,.031],[s*.082,.239,-.001,.019,.016],[s*.09,.247,0,0]],true);
        sweep(ear,cream,[[0,-.005,.054,.084,.036],[s*.014,.055,.061,.087,.036],[s*.036,.112,.047,.055,.026],[s*.072,.197,.019,.001]],true);
        sweep(ear,0xff9a87,[[s*.004,.019,.086,.053,.012],[s*.023,.067,.083,.060,.020],[s*.063,.155,.055,0]],true);
        animations.push((t,joy)=>ear.rotation.z=s*(-.068+.034*sin(t*3+s)+.19*Math.max(0,cos(t*3.8+s))**18+.15*joy*sin(t*15)));
        sweep(head,orange,[[s*.19,-.04,.035,.079],[s*.27,-.036,.023,.067],[s*.353,.019,.002,0]]);
        sweep(head,cream,[[s*.14,-.113,.121,.089],[s*.249,-.105,.105,.073],[s*.337,-.055,.062,0]]);
        sweep(head,cream,[[s*.155,-.151,.09,.056],[s*.251,-.164,.07,.046],[s*.308,-.138,.04,0]]);
        ball(head,cream,s*.121,-.107,.128,.163,.112,.115,0,s*.31,-s*.13);
        ball(head,0xff9277,s*.195,-.075,.238,.037,.016,.011,0,s*.36);
        eye(s,.126,.006,.240,.051,.063,0xb85917);
        ball(head,cream,s*.127,.099,.211,.039,.015,.014,0,s*.37,-s*.17);
        ball(head,cream,s*.044,-.103,.223,.077,.057,.051);
        line(head,toast,.0056,[0,-.104,.277],[s*.021,-.121,.275],[s*.046,-.118,.276],[s*.061,-.102,.273]);
      });
      sweep(head,apricot,[[-.052,.191,.125,.052],[-.019,.237,.093,.048],[.050,.278,.031,0]],true);
      sweep(head,apricot,[[.012,.19,.129,.046],[.078,.222,.114,.034],[.13,.25,.065,0]],true);
      ball(head,ink,0,-.073,.27,.036,.025,.020);
      ball(head,-pearl,-.011,-.065,.289,.006);
      animations.push((t,joy)=>{
        tail.rotation.y=-.19+.41*sin(3.5*t)+.36*joy*sin(12*t);
        tail.rotation.z=.115*sin(2.4*t+.5)+.24*joy;
        tie.rotation.z=.14*sin(3.8*t);
      });
    }

    function rabbit() {
      const white=0xf9fdff, aqua=0x05cdd3, navy=0x183355;
      head.position.set(0,.554,.008);
      ball(head,white,0,0,0,.303,.232,.239);
      ball(head,0x0fb5bf,0,-.002,.085,.278,.198,.183);
      ball(head,0x101f42,0,-.007,.097,.267,.182,.191);
      // Articulated aerial ears and neon earphones.
      both(s=>{
        const ear=joint(head,s*.116,.147,0);
        ball(ear,navy,0,.039,0,.063,.077,.05);
        ball(ear,white,0,.173,0,.08,.189,.058);
        ball(ear,aqua,0,.183,.029,.059,.154,.036);
        ball(ear,-cyan,0,.19,.049,.035,.119,.019);
        ball(ear,-0xf4ffff,0,.237,.068,.012,.04,.004);
        animations.push((t,joy)=>ear.rotation.z=s*(-.255+.085*sin(2.7*t+s*.9)+.17*Math.max(0,sin(t*2.3+s))**8+.24*joy*sin(t*9+s)));
        ball(head,navy,s*.279,.005,0,.068,.124,.114);
        ball(head,aqua,s*.311,.005,0,.054,.104,.096);
        ball(head,white,s*.329,.005,0,.045,.084,.079);
        hoop(head,-cyan,s*.373,.005,0,.046,.009,0,Math.PI/2);
        const e=joint(head,s*.109,.014,.271);
        e.rotation.y=s*.35;
        eyes.push(e);
        ball(e,-0x08cbdc,0,0,0,.031,.060,.013);
        ball(e,-cyan,0,.003,.008,.024,.050,.009);
        ball(e,-white,-.003,.022,.016,.011);
        for(let i=0;i<2;i++) ball(head,-0xff96bc,s*(.162+.021*i),-.051,.239-i*.015,.005,.015,.006,0,0,-.42);
        ball(body,navy,s*.142,.274,0,.045,.054,.05);
        const arm=joint(body,s*.157,.282,0);
        ball(arm,white,0,-.064,0,.056,.100,.069);
        ball(arm,aqua,0,-.109,.028,.047,.054,.045);
        ball(arm,navy,0,-.13,.039,.031,.038,.04);
        animations.push((t,joy)=>arm.rotation.z=s*(.64+.28*sin(t*3)+joy*(1.32+.34*sin(t*11))));
      });
      smile(-.046,.29,.037,-cyan);
      ball(body,white,0,.242,0,.147,.137,.13);
      ball(body,navy,0,.246,.112,.085,.064,.022);
      star(body,0,.248,.137,.038,-cyan);
      hoop(body,aqua,0,.161,0,.093,.021,Math.PI/2);
      ball(body,navy,0,.133,0,.078,.051,.078);
      hoop(body,-cyan,0,.102,0,.062,.013,Math.PI/2);
      const halo=joint(group,0,.048,0);
      hoop(halo,-0x5febfe,0,0,0,.169,.008,Math.PI/2);
      hoop(halo,-0x98fffb,0,.005,0,.118,.004,Math.PI/2);
      for(let i=0;i<3;i++){
        const a=tau*i/3;
        ball(halo,-0xffe863,.169*sin(a),.005,.169*cos(a),.018);
      }
      animations.push(t=>{
        halo.rotation.y=t*2;
        halo.scale.setScalar(1+.09*sin(t*3));
        body.position.y=.062+.046*sin(t*3);
      });
    }

    function axolotl() {
      const pink=0xff82ac, rosy=0xee3877, petal=0xffafc6, saffron=0xffc453;
      head.position.set(0,.541,.034);
      ball(head,petal,0,0,0,.337,.251,.261);
      ball(body,pink,0,.245,-.02,.164,.197,.163);
      ball(body,pearl,0,.23,.032,.128,.161,.14);
      const tail=joint(body,.08,.163,-.102);
      sweep(tail,pink,[[0,0,0,.087],[.109,-.031,-.089,.09],[.195,-.012,-.156,.074],[.269,.031,-.201,.053],[.339,.076,-.218,.001]]);
      ball(tail,rosy,.279,.040,-.204,.141,.09,.03,0,.19,.50);
      ball(tail,0xffbfba,.292,.041,-.179,.101,.036,.026,0,.15,.5);
      animations.push(t=>{tail.rotation.y=.44*sin(t*3);tail.rotation.z=.23*sin(3*t+.2);});
      both(s=>{
        // Three flexible coral-like gills on each side.
        for(let i=0;i<3;i++){
          const g=joint(head,s*(i===0?.245:.284),.116-i*.11,-.018);
          const angle=[.63,1.36,2.13][i];
          const h=[.212,.206,.176][i];
          ball(g,rosy,0,h*.47,0,.038,h*.61,.04);
          ball(g,pink,0,h*.76,0,.052,h*.49,.047);
          ball(g,0xff617d,0,h,0,.049,.055,.042);
          ball(g,-0xffebb4,0,h+.015,.04,.017);
          both(side=>ball(g,0xff537e,side*.041,h*.61,.001,.032,.062,.024,0,0,-side*.63));
          animations.push((t,joy)=>g.rotation.z=-s*(angle+.098*sin(t*3+i*.56)+joy*.16*sin(t*13-i*.9)));
        }
        eye(s,.148,-.009,.233,.048,.061,0x963775);
        ball(head,0xf57196,s*.21,-.078,.208,.046,.022,.011,0,s*.57);
        for(let j=0;j<3;j++)ball(head,0xfff1b5,s*(.12+j*.039),.103+(j%2)*.026,[.226,.198,.191][j],j===1?.016:.012);
        const wrist=joint(body,s*.107,.268,.021);
        ball(wrist,petal,0,-.039,.041,.050,.086,.056,-.42);
        for(let j=-1;j<=1;j++)ball(wrist,pink,j*.024,-.103,.08,.017,.038,.022,-.3,0,j*.35);
        animations.push((t,joy)=>wrist.rotation.z=s*(.97+.38*sin(t*3+s*.42)+joy*(.47+.54*sin(t*12+s*1.57))));
        ball(body,petal,s*.101,.102,.002,.068,.092,.072,.7,0,s*.43);
        ball(body,pink,s*.124,.062,.055,.052,.044,.042);
      });
      smile(-.065,.271,.065,0x8b305f);
      ball(head,0xff91ac,0,.211,-.013,.084,.084,.062);
      ball(head,saffron,0,.258,-.003,.049,.051,.047);
      star(head,0,.26,.047,.056,-0xffea76);
      hoop(body,0x00c5b8,0,.306,.006,.161,.019,Math.PI/2);
      star(body,0,.273,.177,.044,saffron);
      animations.push(t=>{
        body.position.y=.113+.052*sin(t*2.65);
        body.rotation.z=.081*sin(t*2.9);
      });
    }

    function dragon() {
      const night=0x24327d, iris=0x6146bd, sky=0x69bafa, dusk=0x394caa, brass=0xe68c1d;
      head.position.set(0,.61,.02);
      ball(head,night,0,0,0,.292,.254,.248);
      ball(body,night,0,.235,-.008,.175,.218,.165);
      for(let i=0;i<4;i++)ball(body,i%2 ? 0xffbf55:0xffda77,0,.297-i*.054,.089,.128-i*.009,.078,.103-i*.009);
      const tail=joint(body,.062,.139,-.088);
      sweep(tail,dusk,[[0,0,0,.09],[.054,-.033,-.066,.084],[.163,-.067,-.137,.061],[.304,-.055,-.175,.043],[.362,.006,-.164,.03],[.405,.1,-.135,.017]]);
      sweep(tail,gold,[[.374,.051,-.149,.008],[.376,.114,-.141,.065],[.436,.142,-.135,.047],[.45,.22,-.104,.001]],true);
      animations.push(t=>tail.rotation.y=.42*sin(t*2.7));
      both(s=>{
        const wing=joint(body,s*.089,.319,-.088);
        // Scalloped membrane fans around the lower shoulder.
        const outline=[[.037,-.084],[.127,.119],[.213,.185],[.375,.229],[.345,.163],[.359,.097],[.446,.045],[.367,.022],[.34,-.049],[.271,-.038],[.219,-.088],[.168,-.064],[.109,-.09]];
        const geometry=new T.Shape(outline.map(([x,y])=>new T.Vector2(x*s,y)));
        add(wing,iris,new T.ExtrudeGeometry(geometry,{depth:.024,bevelSize:.01,bevelThickness:.008,bevelSegments:2}));
        line(wing,night,.023,[0,0,0],[s*.146,.138,.01],[s*.236,.204,.012],[s*.382,.234,.014]);
        for(const [x,y] of [outline[6],outline[8],outline[10]]){
          line(wing,brass,.011,[s*.194,.158,.030],[s*(.17+x)*.5,(y+.147)*.5,.04],[s*x,y,.033]);
          ball(wing,gold,s*x,y,.03,.017);
        }
        ball(wing,gold,s*.38,.228,.015,.026);
        animations.push((t,joy)=>{
          wing.rotation.y=s*(.20+.37*sin(4*t)+.34*joy*sin(t*16));
          wing.rotation.z=s*(.11+.087*sin(4*t-.7)+joy*(.2+.42*sin(t*16-.65)));
        });
        // Multiple curved golden horn segments and cheek fins.
        sweep(head,gold,[[s*.142,.136,-.055,.069],[s*.169,.207,-.067,.065],[s*.192,.272,-.093,.05],[s*.235,.328,-.153,.031],[s*.236,.382,-.24,.001]],false,14);
        hoop(head,brass,s*.171,.224,-.078,.054,.012,Math.PI/2,0,-s*.22);
        sweep(head,dusk,[[s*.18,.027,-.037,.083,.052],[s*.253,.067,-.066,.084,.059],[s*.302,.113,-.096,.07,.043],[s*.369,.166,-.124,.002]],true);
        sweep(head,sky,[[s*.251,.056,-.013,.042,.014],[s*.299,.081,-.024,.034,.015],[s*.35,.144,-.087,.001]],true);
        sweep(head,iris,[[s*.18,-.128,.041,.074],[s*.261,-.097,.002,.077],[s*.346,-.031,-.04,.001]]);
        ball(head,0x627bd1,s*.125,-.005,.20,.091,.095,.041,0,s*.37);
        eye(s,.128,.003,.222,.061,.074,0xffae11);
        ball(head,gold,s*.123,.098,.20,.059,.014,.016,0,s*.37,s*.30);
        ball(body,dusk,s*.112,.071,.066,.096,.07,.11);
        for(let i=-1;i<2;i++)ball(body,pearl,s*.112+i*.044,.052,.152,.019,.019,.038);
        ball(body,night,s*.162,.255,.091,.067,.115,.067,-.32,0,s*.17);
        ball(body,dusk,s*.172,.19,.121,.066,.064,.065);
      });
      ball(head,0x839bea,0,-.101,.20,.156,.090,.104);
      both(s=>{
        ball(head,0x36276e,s*.045,-.084,.302,.012,.013,.007);
        sweep(head,pearl,[[s*.076,-.156,.278,0],[s*.073,-.123,.287,.014]],true,8);
      });
      smile(-.121,.304,.077);
      star(head,0,.124,.215,.036,-0xffde51);
      sweep(head,dusk,[[0,.165,.017,.077,.117],[0,.247,-.013,.056,.091],[0,.333,-.104,.005]],true);
    }
    [fox,rabbit,axolotl,dragon][id]();
    // The greeting is attached to the head so the expressions follow every tilt.
    const grin=joint(head), wink=id===0;
    for(const e of eyes){
      if(wink && e.position.x>0)continue;
      const {x,y,z}=e.position, angle=e.rotation.y;
      const arc=(u,v)=>[x+u*cos(angle),y+v,z+.026-u*sin(angle)];
      const tint=id===1 ? -cyan : id===3 ? -0xffee78 : -ink;
      const left=arc(-.049,-.018), right=arc(.049,-.018);
      line(grin,tint,.014,left,arc(-.025,.012),arc(0,.023),arc(.025,.012),right);
      for(const pt of [left,right])ball(grin,tint,...pt,.014);
    }
    const [mouthY,mouthZ,width]=[[-.134,.271,.029],[-.059,.294,.048],[-.084,.273,.064],[-.142,.309,.057]][id];
    ball(grin,-0x571b41,0,mouthY,mouthZ,width,width*.72,.012);
    ball(grin,id===1?-cyan:-0xff708d,0,mouthY-width*.31,mouthZ+.009,width*.68,width*.36,.006);
    for(const [parent,entries] of batches)entries.forEach((b,lit)=>{
      if(!b)return;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.v,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
      g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      g.setIndex(b.i);
      const options={vertexColors:true,side:T.DoubleSide};
      const mat=lit ? new T.MeshBasicMaterial(options) :
        new T.MeshPhongMaterial({...options,specular:0x302639,shininess:27});
      parent.add(new T.Mesh(g,mat));
    });
    batches.clear();
    const pixels=new Uint8Array(32*32*4);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      const d=((x-15.5)**2+(y-15.5)**2)/234;
      pixels.set([255,255,255,Math.round(218*Math.max(0,1-d)**2)],(y*32+x)*4);
    }
    const map=new T.DataTexture(pixels,32,32);
    map.magFilter=map.minFilter=T.LinearFilter;
    map.needsUpdate=true;
    const shadow=new T.Mesh(new T.PlaneGeometry(.86,.58),new T.MeshBasicMaterial({
      color:0x0a1339,map,transparent:true,opacity:.65,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    }));
    shadow.rotation.x=-Math.PI/2;
    shadow.position.y=.004;
    group.add(shadow);
    group.userData.shadow=shadow;
    const headY=head.position.y;
    function pose(time,joy,lift) {
      const t=time+id*4.2;
      body.position.y=0;
      head.position.y=headY+.01*sin(t*3);
      head.rotation.y=.19*sin(t*1.2)*(1-joy);
      head.rotation.z=.074*sin(t*1.8)+.027+joy*(wink ? .25 : .16*sin(t*8));
      head.rotation.x=-.082+.038*cos(t*2.23)-.12*lift;
      grin.visible=joy>.48;
      smileMesh.visible=!grin.visible;
      const blink=1-.96*Math.max(0,cos(t*1.81+2))**104;
      for(const e of eyes){
        const closing=!wink || e.position.x<0;
        e.visible=!(grin.visible && closing);
        e.scale.y=closing?blink*(1-Math.min(.9,joy*1.6)):blink;
      }
      for(const fn of animations)fn(t,joy);
      body.position.y+=lift*(id===3 ? .23 : .16);
      shadow.material.opacity=Math.max(.13,.67-body.position.y*2.25);
    }
    group.userData.update=(time=0)=>pose(time,0,0);
    group.userData.present=function present(time=0) {
      const joy=Math.max(0,Math.min(1,(time-.13)*7,(1.29-time)*7));
      // Two short ballistic hops, with a smaller second bounce.
      const hop=(center,radius)=>Math.max(0,1-((time-center)/radius)**2);
      pose(time,joy,hop(.49,.32)+.48*hop(1.04,.20));
    };
    group.userData.update();
    return group;
  };
})();
