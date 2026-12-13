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
    }
  ];
  function buildTrack(id) {
    const def = routes[id];
    const path = new THREE.CatmullRomCurve3(def.points.map(([x,n,y]) => new THREE.Vector3(x,y,-n)),true,'centripetal');
    path.arcLengthDivisions = 5000;
    const length = path.getLength(), size = Math.ceil(length);
    const pts = path.getSpacedPoints(size);
    function at(s) {
      const pos = ((s / length % 1 + 1) % 1) * size;
      const i = Math.floor(pos), t = pos-i, p = pts[i], q = pts[i+1];
      const a = pts[(i+size-1)%size], b = pts[(i+2)%size];
      const dx = (q.x-a.x)*(1-t) + (b.x-p.x)*t, dz = (q.z-a.z)*(1-t) + (b.z-p.z)*t;
      const inv = 1/Math.hypot(dx,dz), tx=dx*inv,tz=dz*inv;
      return {x:p.x+(q.x-p.x)*t, y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t,
        tx,tz,rx:-tz,rz:tx, yaw:Math.atan2(tx,-tz), slope:((q.y-a.y)*(1-t)+(b.y-p.y)*t)*inv};
    }
    function curve(s,d=8) {
      const a=at(s-d), b=at(s+d);
      return Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)/(2*d);
    }
    return {...def,id,at,curve,length,pts, pads:def.pads.map(f=>f*length),cells:def.cells.map(f=>f*length)};
  }
  window.routes=routes;
  window.buildTrack=buildTrack;
})();
