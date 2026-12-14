/* Control points are [east, north, elevation], in metres. */
(function () {
  'use strict';
  const routes = [
    {
      name: '晴空海湾', en: 'AZURE BAY', width: 23, stars: 1, laps: 2,
      palette: { sky: 0x2178ef, horizon: 0xb3f5ff, fog: 0xb1eaff, ground: 0x0ac5d3, rail: 0x0086f0, trim: 0x1bf4ee, curb: 0xff5347, road: '#48566d', sun: 0xfff1d1 },
      points: [[0,0,2],[0,70,2],[0,128,2],[18,193,3],[77,229,5],[165,230,6],[238,268,9],[313,263,11],[359,208,12],[349,142,9],[276,85,4],[258,28,2],[293,-75,1],[275,-150,2],[196,-193,3],[75,-193,3],[17,-154,2],[0,-89,2]],
      pads:[.053,.286,.531,.825], cells:[.117,.378,.596,.746,.948], jumps:[1100]
    },
    {
      name: '樱岚山道', en: 'SAKURA PASS', width: 22, stars: 2, laps: 2,
      palette: { sky: 0x6e80ee,horizon: 0xffdfd7,fog: 0xffdcd8,ground: 0x73c5bc,rail: 0xe54374,trim: 0xffb368,curb: 0xff496a,road: '#55556a',sun: 0xffe7cb },
      points: [[0,0,2],[0,75,2],[0,136,2],[-28,193,5],[-105,221,10],[-138,259,13],[-222,264,16],[-261,220,18],[-230,156,16],[-168,94,12],[-183,35,9],[-297,-6,8],[-350,-79,10],[-332,-155,12],[-254,-175,11],[-168,-145,6],[-72,-194,3],[-16,-161,2],[0,-90,2]],
      pads:[.048,.234,.522,.769], cells:[.125,.335,.438,.588,.932], jumps:[545]
    },
    {
      name:'赤岩峡谷', en:'EMBER CANYON', width:21, stars:3, laps:2,
      palette: { sky:0x7542ab,horizon:0xffb455,fog:0xffad76,ground:0xbf6842,rail:0x333650,trim:0xffbc1d,curb:0xff7221,road:'#5a4a50',sun:0xffc688 },
      points:[[0,0,3],[0,70,3],[0,130,4],[7,190,8],[51,231,11],[148,209,15],[212,224,17],[266,303,14],[330,309,12],[353,257,11],[316,202,7],[248,148,4],[252,97,2],[316,64,3],[430,66,6],[475,21,9],[458,-47,10],[370,-117,13],[316,-199,14],[250,-215,11],[208,-157,5],[207,-94,3],[155,-69,2],[90,-133,2],[25,-127,3],[0,-79,3]],
      pads:[.038,.178,.49,.65,.865],cells:[.105,.275,.394,.554,.756,.957], jumps:[700,1210]
    },
    {
      name:'霜雪之巅', en:'FROST RIDGE', width:20, stars:4, laps:2,
      palette: { sky:0x3051c3,horizon:0xf4faff,fog:0xc2e1ff,ground:0xbcdcf5,rail:0x2462bf,trim:0x8aeaff,curb:0xff4966,road:'#4e6685',sun:0xfff8f3 },
      points:[[0,0,5],[0,76,5],[0,134,5],[-11,201,8],[22,278,13],[8,333,16],[-57,350,19],[-148,298,21],[-217,320,17],[-282,303,12],[-299,244,8],[-244,202,6],[-167,191,5],[-140,143,4],[-197,93,5],[-287,69,9],[-366,-25,13],[-350,-97,14],[-271,-99,11],[-195,-55,7],[-143,-88,5],[-141,-183,3],[-88,-225,1],[-20,-193,2],[0,-95,5]],
      pads:[.041,.173,.428,.596,.885],cells:[.108,.26,.392,.535,.681,.757,.949], jumps:[1130,1830]
    },
    {
      name:'霓虹环城', en:'NEON CIRCUIT', width:19, stars:5, laps:2,
      palette:{ sky:0x100e49,horizon:0x7740ba,fog:0x563991,ground:0x191438,rail:0x6733e0,trim:0x17f3ff,curb:0xff26a9,road:'#292745',sun:0xb0bfff },
      points:[[0,0,3],[0,74,3],[0,132,3],[21,200,6],[123,224,10],[175,292,12],[239,314,10],[274,274,8],[253,224,7],[194,156,6],[224,111,6],[331,125,9],[392,178,12],[450,165,14],[475,95,16],[436,19,14],[365,-5,12],[330,-65,8],[379,-145,4],[344,-192,2],[281,-177,3],[221,-77,5],[168,-33,7],[115,-50,6],[96,-98,4],[161,-206,2],[129,-260,1],[59,-255,2],[3,-186,3],[0,-96,3]],
      pads:[.035,.181,.324,.519,.68,.907],cells:[.108,.236,.386,.564,.702,.815,.956], jumps:[575,1550,2210]
    },
    {
      name:'风车花境',en:'WINDMILL MEADOW',width:24,stars:3,laps:2,
      palette:{sky:0x249cef,horizon:0xd2fdff,fog:0xc0f1ff,ground:0x70c55f,rail:0x1373c6,trim:0xffed70,curb:0xed5962,road:'#526273',sun:0xfff5d8},
      points:[[0,0,4],[0,110,4],[0,174,5,-1,'boost'],[0,708,5],
        [40,790,8],[145,829,10],[224,799,12],[264,702,16],[334,658,17],
        [428,689,20],[493,788,18],[582,838,16],[684,826,15],[733,729,13,1,'cut'],[733,210,13],
        [792,146,9],[907,142,7],[997,74,6],[978,-28,8],[847,-97,13],
        [760,-170,14],[722,-263,10],[650,-303,8,-1,'cut'],[137,-303,8],
        [50,-277,5],[-40,-211,6],[-54,-144,6],[-11,-85,4],[0,-48,4]],
      jumps:[],pads:[],cells:[]
    },
    {
      name:'暮港飞桥',en:'SUNSET HARBOR',width:23,stars:4,laps:2,
      palette:{sky:0xca6394,horizon:0xffcf81,fog:0xf9b697,ground:0x164575,rail:0x087eab,trim:0xffd551,curb:0xf03830,road:'#45475d',sun:0xffca81},
      points:[[0,0,5],[0,113,5],[55,190,6],[180,206,7],[256,274,7],[242,364,8],[133,414,10],
        [46,492,10],[-6,580,12],[12,668,12],[115,711,13,1,'boost'],[710,711,13],
        [774,662,14],[764,584,17],[692,527,19],[560,512,16],[502,427,12],[564,351,9],[699,340,10],
        [821,321,11],[900,245,12,-1,'cut'],[900,-312,12],
        [865,-417,14],[750,-496,14],[663,-469,14],[596,-379,14],[626,-287,10],[692,-206,8],
        [656,-117,7],[567,-95,5],[483,-153,5],[454,-287,6],[441,-440,7],[387,-519,8],
        [301,-547,8,-1,'boost'],[-261,-547,8],[-360,-489,12],[-369,-358,16],[-293,-278,16],
        [-146,-247,12],[-42,-182,7],[0,-90,5]],
      jumps:[],pads:[],cells:[]
    },
    {
      name:'极光天际',en:'AURORA SKYWAY',width:22,stars:5,laps:2,
      palette:{sky:0x193480,horizon:0x4797c4,fog:0x4163a0,ground:0x102658,rail:0x403090,trim:0x48ffda,curb:0xc27dff,road:'#28365b',sun:0xcaecff},
      points:[[0,0,5],[0,121,5],[0,175,8,1,'cut'],[0,725,8],
        [-48,815,16],[-186,842,19],[-240,901,21],[-195,981,22],[-92,999,21,-1,'boost'],[480,999,21],
        [610,975,17],[668,899,16],[641,824,15],[522,801,12],[426,742,11],[418,660,14],[488,608,13],
        [579,620,12],[698,739,15],[810,796,14],[903,745,13,1,'boost'],[903,173,13],
        [908,83,16],[825,-1,19],[690,0,20],[614,80,21],[622,191,17],[591,278,15],[512,317,14],
        [453,252,10],[474,144,11],[482,51,14],[398,-30,13],[267,-82,10],[294,-170,8],[383,-198,9],
        [511,-190,12],[600,-264,10],[559,-357,9,1,'cut'],[-5,-357,9],
        [-137,-292,12],[-151,-189,11],[-57,-138,8],[0,-89,5]],
      jumps:[],pads:[],cells:[]
    }
  ];
  // A tagged straight reserves a straight tangent at either end of a split.
  function layout(def){
    const points=[],gates=[];
    def.points.forEach(([x,n,y,side,type],i)=>{
      points.push(new THREE.Vector3(x,y,-n));
      if(!side)return;
      const [u,v]=def.points[i+1],span=Math.hypot(u-x,v-n);
      const joint=d=>new THREE.Vector3(x+d*(u-x)/span,y,-n-d*(v-n)/span);
      const entry=joint(76),exit=joint(span-76);
      points.push(entry,exit);
      gates.push({entry,exit,side,type});
    });
    return {points,gates};
  }
  function buildTrack(id) {
    const def = routes[id];
    const {points,gates}=layout(def);
    const path = new THREE.CatmullRomCurve3(points,true,'centripetal');
    path.arcLengthDivisions = gates.length?16000:5000;
    const length = path.getLength(), size = Math.ceil(length);
    const pts = path.getSpacedPoints(size);
    function baseAt(s) {
      const pos = ((s / length % 1 + 1) % 1) * size;
      const i = Math.floor(pos), t = pos-i, p = pts[i], q = pts[i+1];
      const a = pts[(i+size-1)%size], b = pts[(i+2)%size];
      const dx = (q.x-a.x)*(1-t) + (b.x-p.x)*t, dz = (q.z-a.z)*(1-t) + (b.z-p.z)*t;
      const inv = 1/Math.hypot(dx,dz), tx=dx*inv,tz=dz*inv;
      return {x:p.x+(q.x-p.x)*t, y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t,
        tx,tz,rx:-tz,rz:tx, yaw:Math.atan2(tx,-tz), slope:((q.y-a.y)*(1-t)+(b.y-p.y)*t)*inv};
    }
    function nearest(point) {
      let best=Infinity,index=0;
      for(let i=0;i<size;i++){
        const ds=point.distanceToSquared(pts[i]);
        if(ds<best){best=ds;index=i;}
      }
      return index*length/size;
    }
    const forks=gates.map(({entry,exit,side,type},index)=>{
      const start=nearest(entry)+3,end=nearest(exit)-3;
      return makeFork(baseAt,start,end,side,type,index,def.width);
    });
    const local=s=>s>=0&&s<length?s:((s%length)+length)%length;
    function forkAt(s){
      const d=local(s);
      return forks.find(f=>d>=f.start&&d<f.end);
    }
    function at(s,branch=0){
      const f=forks.length&&forkAt(s);
      return f?f.at(local(s),branch):baseAt(s);
    }
    function curve(s,d=8,branch=0) {
      const a=at(s-d,branch), b=at(s+d,branch);
      return Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)/(d*((a.metric||1)+(b.metric||1)));
    }
    const track={...def,id,at,baseAt,curve,length,pts,forks,forkAt,mainLength:length,
      pads:def.pads.map(f=>f*length),cells:def.cells.map(f=>f*length),padRoutes:[],cellRoutes:[]};
    if(forks.length)stockLongTrack(track);
    return track;
  }
  // Each driver shares a progress coordinate s. The derivative of the actual
  // road (metric) converts metres driven into progress, so detours cost time.
  function makeFork(base,start,end,side,type,index,width){
    const span=end-start, origin=base(start);
    function road(alternate){
      const dir=alternate?side:-side;
      const cut=alternate&&type==='cut',wide=alternate?type==='boost':type==='cut';
      const peak=cut?9:wide?58:19, lift=cut?2:wide?12:4;
      const full=cut?13:alternate?18:width;
      const count=Math.ceil(span);
      const path=Array.from({length:count+1},(_,i)=>{
        const u=i/count,v=Math.min(1,Math.min(u,1-u)*4);
        const open=v*v*(3-2*v),arc=Math.sin(u*Math.PI)**2;
        const w=width*.5+(full-width*.5)*open;
        const bend=wide?17*Math.sin(u*4*Math.PI+index):0;
        const shift=dir*(w*.5+open*4.4+(peak+bend)*arc);
        return {x:origin.x+origin.tx*span*u+origin.rx*shift,
          y:origin.y+lift*arc,z:origin.z+origin.tz*span*u+origin.rz*shift,width:w};
      });
      let distance=0;
      for(let i=0;i<=count;i++){
        const a=path[Math.max(i-1,0)],b=path[Math.min(count,i+1)],p=path[i];
        const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
        p.tx=dx/len;p.tz=dz/len;p.slope=(b.y-a.y)/len;
        p.metric=Math.hypot(len,b.y-a.y)*count/(span*(i>0&&i<count?2:1));
        if(i===0||i===count){
          p.tx=origin.tx;p.tz=origin.tz;p.slope=0;p.metric=1;
        }
        if(i)distance+=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
        p.distance=distance;
      }
      function sample(s){
        const d=Math.max(0,Math.min(count,(s-start)*count/span));
        const i=Math.min(count-1,Math.floor(d)),a=path[i],b=path[i+1],u=d-i;
        const value=k=>a[k]+u*(b[k]-a[k]);
        const tx=value('tx'),tz=value('tz');
        return {x:value('x'),y:value('y'),z:value('z'),tx,tz,rx:-tz,rz:tx,
          yaw:Math.atan2(tx,-tz),slope:value('slope'),width:value('width'),metric:value('metric'),remaining:distance-value('distance')};
      }
      return {distance,sample};
    }
    const main=road(false),alt=road(true);
    return {index,start,end,side,type,main:main.distance,alt:alt.distance,
      at:(s,branch=0)=>(branch===side?alt:main).sample(s)};
  }
  function stockLongTrack(t){
    const {forks,length}=t;
    const free=(s,pad)=>forks.every(f=>s<f.start-pad||s>f.end+pad);
    t.jumps=[];
    for(let s=78;s<length-60;s+=326)if(free(s,42))t.pads.push(s);
    for(let s=151;s<length-64;s+=198)if(free(s,32))t.cells.push(s);
    for(let s=550;s<length-105;s+=126){
      if(!free(s,115)||Math.abs(t.curve(s+26,30))>.009||
        t.pads.some(x=>Math.abs(x-s)<63)||t.cells.some(x=>Math.abs(x-s)<54))continue;
      t.jumps.push(Math.round(s));s+=575;
    }
    for(const f of forks){
      const span=f.end-f.start;
      t.mainLength+=f.main-span;
      const boost=f.type==='boost';
      for(const u of (boost?[.11,.36,.61,.86]:[.52])){
        t.padRoutes[t.pads.length]=boost?f.side:0;
        t.pads.push(f.start+span*u);
      }
      for(const u of [.24,.65]){
        t.cellRoutes[t.cells.length]=0;
        t.cells.push(f.start+span*u);
      }
    }
  }
  window.routes=routes;
  window.buildTrack=buildTrack;
})();
