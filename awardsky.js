// A single, opaque illustration for the horizon behind each 3D podium.
(function () {
  'use strict';
  window.awardSky=function awardSky(id) {
    const canvas=document.createElement('canvas'), W=canvas.width=2160, H=canvas.height=1080, sea=660;
    const c=canvas.getContext('2d',{alpha:false});
    const {PI,cos,sin,abs}=Math;
    let seed=307+id;
    const rand=(lo=0,hi=1)=>lo+(hi-lo)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pick=a=>a[Math.floor(rand(0,a.length))];
    const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function gradient(y,height,...colors){
      const g=c.createLinearGradient(0,y,0,y+height);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function oval(color,x,y,rx,ry=rx,a=0){
      c.beginPath();c.ellipse(x,y,rx,ry,a,0,2*PI);c.fillStyle=color;c.fill();
    }
    function shape(color,points,width=0){
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
      else{c.closePath();c.fillStyle=color;c.fill();}
    }
    function glow(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      rect(g,x-r,y-r,r*2,r*2);
    }
    function spark(x,y,r,color='#fff'){
      shape(color,[x,y-r,x+r*.13,y-.12*r,x+r*.7,y,x+.13*r,y+.12*r,x,y+r,x-.13*r,y+.12*r,x-.7*r,y,x-.13*r,y-.12*r]);
    }
    function hills(y,h,color){
      const points=[0,H];
      for(let x=-24;x<W+64;x+=32)points.push(x,y-h*(.38*sin(x/257+y)+.26*sin(x/95)+rand(.29,.54)));
      shape(color,[...points,W,H]);
    }
    const sunset=id===2||id===6,night=id===4||id===7;
    const palette=[
      ['#1262dc','#2cb6ff','#9bf4ff','#fffdd7'],
      ['#7068db','#a5aefe','#ffdeeb','#fff9dc'],
      ['#5130ab','#df5e98','#ff995c','#ffeb9a'],
      ['#2651bf','#369eff','#b1faff','#fffde6'],
      ['#0e0640','#352084','#8544ca','#ff90ce'],
      ['#007abd','#39c7ff','#a8f5ff','#fffcba'],
      ['#432880','#db5e7a','#ff994c','#ffe38b'],
      ['#040e35','#123370','#4466b4','#84edff']
    ][id];
    rect(gradient(0,sea,...palette),0,0,W,H);
    const sx=[1140,895,1110,865,1140,982,944,1080][id],sy=[187,265,306,203,211,118,216,156][id],sr=[42,90,105,52,79,49,110,62][id];
    glow(sx,sy,480,id===7?'#2cb0e5':night?'#6864ff':sunset?'#ffca57':'#fffdebda');
    glow(sx,sy,2*sr,id===7?'#b1f5ff':night?'#f2b6ff':'#fffbd8');
    oval(gradient(sy-sr,sr*2,'#ffffff',sunset?'#ffdf80':id===7?'#99e2ff':night?'#fa98ec':'#fffed8'),sx,sy,sr);
    if(night){
      for(let i=0;i<550;i++)oval('#fcffffaf',rand(0,W),rand(0,470),rand(.3,1.75));
      for(let i=0;i<32;i++)spark(rand(0,W),rand(0,450),rand(3,10));
      for(let i=0;i<5;i++){
        const x=rand(0,W),y=rand(100,350);
        shape(gradient(y-130,130,'#83ecff00','#aeefff'),[x,y,x+255,y-130,x+2,y-4]);
        glow(x,y,16,'#ffffff');spark(x,y,6);
      }
    }
    // Rim-lit cumulus banks and thin streamers above the horizon.
    const cloud=[['#fff','#bdeaff'],['#fff8ff','#e7c8f7'],['#ffdd98','#e66992'],['#fff','#b3d9ff'],['#ee7cce','#6145c7'],
      ['#fff','#c0f3ff'],['#ffde80','#ed6579'],['#7df0ff','#62b6ff']][id];
    for(let i=0;i<19;i++){
      const x=rand(0,W),y=rand(255,590),r=rand(52,150);
      c.globalAlpha=night ? .3 : .73;
      if(!night&&!sunset){
        const fill=gradient(y-r,r,cloud[0],cloud[0],cloud[1]);
        for(let j=0;j<18;j++){
          const u=rand(-1.8,1.8),h=r*(1.9-abs(u))*rand(.22,.59);
          oval(fill,x+r*u,y-.35*h,r*rand(.3,.7),.7*h);
        }
      }
      for(let j=0;j<7;j++){
        const dx=x+rand(-2,2)*r,dy=y+rand(-.16,.05)*r;
        shape(cloud[j%2],[dx-r,dy,dx+.7*r,dy-r*.085,dx+1.6*r,dy-r*.07,dx+.6*r,dy]);
      }
    }
    c.globalAlpha=1;
    if(!sunset&&!night){
      for(let i=0;i<2;i++)shape('#ffffffb0',[75+i*75,0,118+75*i,0,1180,262-10*i]);
      for(let i=0;i<10;i++){
        const x=rand(880,1390),y=rand(68,244),r=rand(3,12);
        shape('#ffffffed',[x-r*2,y-r,x-r*.6,y-r*.61,x,y,x+r,y-r*.9,x+2*r,y-r,x,y+r*.48]);
      }
    }
    function water(top,bottom){
      rect(gradient(sea,300,top,bottom),0,sea,W,H-sea);
      rect('#fffada',0,sea,W,4);
      for(let i=0;i<350;i++){
        const x=rand(0,W),y=rand(sea,935),r=rand(3,46);
        oval(abs(x-sx)<rand(36,230)?'#fffceac9':'#ffffff56',x,y,r,rand(.4,2.5));
      }
      for(let i=0;i<16;i++)spark(sx+rand(-144,144),rand(sea+5,845),rand(5,16));
    }
    function city(){
      for(let layer=0;layer<2;layer++){
        for(let x=-30;x<W;){
          const w=rand(28,93),h=rand(55,night?278:186)*(.36+.74*abs(sin((x-700)/430)));
          const y=sea-h-layer*8;
          const col=layer?(night?'#302578':'#47b3e5'):(night?'#7152c1':'#a2e6ff');
          const accent=night?pick(['#6dfbff','#fc72dc','#d992ff']):'#fffce1';
          rect(col,x,y,w,h+10);
          rect(col,x+w*.14,y-9,w*.5,10);
          rect(night?'#170e4c7a':'#ffffff85',x,y,w*.34,h);
          rect(accent,x,y,w,4);
          if(layer){
            rect(accent,x+w*.31,y,w*.04,h);
            for(let wy=y+11;wy<sea-6;wy+=12){
              if(night){
                for(let wx=x+8;wx<x+w-5;wx+=10)if(rand()>.56)rect(accent+'ae',wx,wy,5,5);
              }else rect('#ecfcffb8',x,wy,w,4);
            }
          }
          x+=w+rand(0,10);
        }
      }
      if(night){
        for(const [x,y,w] of [[142,197,47],[1308,265,59],[1835,130,55]]){
          const tint=x===142?'#30faff':'#ff79e2';
          shape('#24225c',[x-w,sea,x-w*.32,y+118,x,y,x+w*.32,y+118,x+w,sea]);
          shape(tint,[x,y,x-w*.38,y+130,x-w*.8,sea],5);
          for(let i=0;i<3;i++){
            const cy=y+110+32*i,r=w*(1.6-i*.26);
            oval(tint,x,cy,r,14);
            oval('#341064',x,cy-4,r-4,11);
            rect('#9965ff',x-w*.36,cy-22,w*.72,21);
          }
          glow(x,y,36,'#ff4ab3');spark(x,y,12);
        }
        rect(gradient(460,200,'#ff83dd00','#ff83dd8f'),0,460,W,200);
      }
    }
    function palm(x,y,k,flip){
      c.save();c.translate(x,y);c.scale(k*flip,k);
      for(let i=0;i<39;i++){
        const u=-.17*i*i,v=20*i;
        shape('#46556e',[u-14,v,u+8,v,u+6-.3*i,v+22,u-14-.45*i,v+22]);
        shape('#b97d52',[u-1,v,u+8,v,u+8-.3*i,v+16,u-2-.3*i,v+16]);
      }
      for(let j=0;j<10;j++){
        const angle=j*.6-1.18,r=rand(150,320);
        const x1=cos(angle)*r,y1=sin(angle)*r*.65;
        const points=[0,0];
        for(let i=0;i<=23;i++){
          const t=i/23, f=i%2?.38:1;
          points.push(t*x1,t*y1+150*t*t+sin(PI*t)*54*f);
        }
        for(let i=23;i>=0;i--){
          const t=i/23;points.push(t*x1,t*y1+150*t*t-18*sin(PI*t));
        }
        shape(pick(['#00886e','#14b46f','#009781','#066465']),points);
        shape('#c8ef51',[...points.slice(50)],2);
      }
      c.restore();
    }
    function bay(){
      hills(610,92,'#7ad4ed');city();
      {
        const x=1290,r=124,y=649-r;
        shape('#fff5d2',[x-r*.38,sea,x,y,x+r*.38,sea],11);
        for(let i=0;i<24;i++){
          const a=i*PI/12,dx=x+r*cos(a),dy=y+r*sin(a);
          shape('#ffffffd4',[x,y,dx,dy],2);
          oval(i%2?'#ff775b':'#fff',dx,dy,9);
        }
        c.lineWidth=5;c.strokeStyle='#fff';c.beginPath();c.arc(x,y,r,0,2*PI);c.stroke();
      }
      // A striped lighthouse standing on a small breakwater.
      shape('#217995',[68,660,115,637,171,644,206,621,274,643,318,660]);
      shape('#fffdf3',[157,638,176,432,225,432,245,638]);
      for(const y of [462,544]){
        const w=24+(y-432)*.096;
        shape('#ff5a53',[200-w,y,200+w,y,204+w,y+41,196-w,y+41]);
      }
      shape('#1a518340',[209,434,225,434,245,638,221,638]);
      rect('#285c90',155,425,90,15);rect('#fd7979',174,378,52,45);
      rect('#fff6aa',180,387,40,30);
      shape('#245384',[158,380,200,343,242,380]);
      glow(200,403,59,'#fff981ab');
      water('#53fff9','#048aca');
      for(const [x,y,h] of [[173,747,158],[348,700,80],[1242,727,111],[1441,788,188],[1837,704,100]]){
        shape('#234e8e',[x-.4*h,y,x+.44*h,y,x+.32*h,y+.09*h,x-.35*h,y+.08*h]);
        shape('#fff',[x,y-.08*h,x-.37*h,y-.08*h,x,y-h]);
        shape('#ff5939',[x+h*.03,y-h*.86,x+h*.34,y-.1*h,x+h*.03,y-.1*h]);
        oval('#ffffffaf',x,y+h*.11,h*.62,3);
      }
      palm(152,117,.96,1);palm(2044,170,1.28,-1);
    }
    function peak(x,y,w,h,base,shade,snow){
      const left=[x-w,y+h,x-w*.6,y+h*.69,x-w*.45,y+h*.54,x-w*.21,y+h*.26,x-w*.08,y+.03*h,x,y];
      const right=[x+w*.08,y+h*.03,x+w*.15,y+h*.2,x+w*.51,y+h*.57,x+w*.73,y+h*.81,x+w,y+h];
      shape(base,[...left,...right]);
      shape(shade,[x,y,...right,x+w*.19,y+h,x+w*.09,y+.61*h,x+w*.18,y+.54*h,x+w*.03,y+.32*h]);
      const zig=[];
      for(let i=11;i>=-11;i--){
        const n=abs(i)/11,t=i%2?rand(0,.18):rand(0,.055);
        zig.push(x+w*i*.028,y+h*(.36-.1*sin(n*PI)+n*.11+t));
      }
      shape(snow,[x-.32*w,y+h*.39,...left.slice(6),...right.slice(0,4),x+.33*w,y+h*.39,...zig]);
      shape('#b5d9ff99',[x,y,...right.slice(0,4),x+.33*w,y+h*.39,...zig.slice(0,22)]);
      for(let i=-3;i<=3;i++){
        const u=i*.084;
        shape('#fff9fb56',[x+w*u,y+h*.28,x+w*(u*1.7-.027),y+h*.66,x+w*(u*1.49+.019),y+h*.54]);
      }
    }
    function sakura(){
      peak(1110,215,685,454,'#afa9ec','#848cdd','#fff7f8');
      hills(590,128,'#928bd6');hills(650,92,'#7569b7');
      for(let x=0;x<W;x+=25){
        const y=643+sin(x/91)*19;
        oval('#dd82c3',x,y,41,44);
        for(let i=0;i<7;i++)oval(pick(['#ffa9d5','#ef85bd','#ffcbdf']),x+rand(-25,25),y+rand(-48,22),rand(12,34),rand(8,20));
      }
      water('#f6c7f2','#6b9ae0');
      for(const [x,y,k] of [[182,392,1.1],[1441,448,.78]]){
        c.save();c.translate(x,y);c.scale(k,k);
        for(const s of [-1,1]){
          shape('#db2346',[74*s,0,98*s,0,116*s,304,89*s,304]);
          shape('#ff8a5c',[79*s,0,84*s,0,104*s,304,96*s,304]);
          rect('#322264',102*s-15,260,30,48);
          for(let i=0;i<4;i++)oval('#fff1fdce',102*s+rand(-32,32),rand(304,328),rand(23,57),2);
        }
        rect('#ef4556',-140,43,280,16);rect('#bb1647',-19,0,38,60);
        shape('#e3394b',[-166,-19,-118,-5,118,-5,166,-19,145,11,101,16,-101,16,-145,11]);
        shape('#382366',[-184,-42,-105,-21,104,-21,184,-42,168,-15,106,-2,-106,-2,-168,-15]);
        rect('#ffbd55',-14,6,28,42);rect('#43255e',-10,9,20,36);
        c.restore();
      }
      shape('#4d3069',[-50,664,18,291,87,155,379,41,891,-64,384,10,237,28,0,115,-50,203]);
      for(let j=0;j<74;j++){
        const x=rand(-30,920),y=155-x*.25+rand(-80,74);
        oval('#e067aa',x,y,86,39);
        for(let i=0;i<21;i++){
          const dx=x+rand(-85,85),dy=y+rand(-52,38);
          oval(pick(['#ff9ecf','#ffc4d9','#ffecf8','#ff85bd']),dx,dy,rand(13,32),rand(8,20),rand(-.8,.8));
        }
      }
      for(let i=0;i<95;i++){
        const x=rand(0,W),y=rand(0,735);
        oval(pick(['#fff0f2','#ff8ab5','#ffd2ec']),x,y,rand(4,13),rand(2,6),rand(-1,1));
      }
      for(let i=0;i<64;i++){
        const x=rand(0,781),y=rand(50,200)-x*.21,r=rand(4,17);
        for(let j=0;j<5;j++){
          const a=j*2*PI/5+i;
          oval(i%2?'#fff2fc':'#ffc7e9',x+r*cos(a),y+r*sin(a),r*.98,r*.64,a);
        }
        oval('#ff8eba',x,y,r*.59);oval('#ffeb96',x,y,r*.26);
      }
    }
    function canyon(){
      for(let layer=0;layer<3;layer++){
        const tint=['#ee8886','#bc5370','#703675'][layer],edge=['#ffc479','#ff9665','#ee6253'][layer];
        hills(613+layer*74,120,tint);
        for(let x=-50;x<W;){
          const w=rand(45,205),h=rand(97,260),base=622+layer*74;
          const y=base-h*(x>300&&x<1100 ? .45 : 1.45);
          shape(tint,[x-.65*w,base+95,x,y+99,x+.11*w,y,x+.91*w,y,x+w,y+71,x+1.4*w,base+91]);
          const near=x<sx,dx=near?x+w:x,s=near?-1:1;
          shape(edge,[dx+s*w*.48,y,dx+s*w*.09,y,dx,y+78,dx-s*w*.35,base,dx+s*w*.32,y+129]);
          for(let j=0;j<6;j++)rect(edge,x+w*.09,y+j*9,w*rand(.41,.91),rand(1,5));
          x+=w+rand(55,206);
        }
      }
      for(const [x,y,r] of [[1229,139,52],[1388,105,26],[246,125,37]]){
        rect('#813564',x-.2*r,y+1.38*r,r*.4,r*.32);
        for(const s of [-1,1])shape('#813564',[x+s*.27*r,y+r,x+s*.16*r,y+1.5*r],2);
        for(let j=0;j<3;j++){
          const w=r*(1-j*.34),color=['#f34c49','#fff0a7','#ff7538'][j];
          oval(color,x,y,w,r);
          shape(color,[x-w*.87,y+r*.46,x-w*.22,y+r*1.24,x+w*.22,y+r*1.24,x+w*.87,y+r*.46]);
        }
      }
      c.lineCap='round';c.lineJoin='round';
      for(const [x,y,k] of [[112,492,1.1],[1370,570,.87],[1807,535,.94]]){
        shape('#472c64',[x,820,x,y],36*k);
        shape('#cc5974',[x+7*k,y+139,x+7*k,y+1],4*k);
        for(const s of [-1,1]){
          const bend=y+138*k+s*32;
          shape('#472c64',[x,bend,x+43*s*k,bend-18,x+43*s*k,bend-86],23*k);
        }
      }
      hills(817,98,'#472c64');
    }
    function winter(){
      hills(570,255,'#779dea');
      for(const [x,y,w] of [[225,147,410],[688,319,510],[1136,142,366],[1558,237,471],[1985,122,409]]){
        peak(x,y,w,670-y,'#67a4ec','#3c65bd','#fff');
      }
      hills(660,67,'#d2eaff');hills(748,84,'#fff');
      for(let i=0;i<74;i++){
        const x=rand(-26,W+26),y=rand(656,782),h=rand(89,174)*(x<240||x>1260?1.93:1);
        rect('#234486',x-h*.035,y-h*.75,h*.07,h*.91);
        for(let s=0;s<4;s++){
          const base=y-h*.17*s,r=h*(.24-s*.038);
          shape('#275397',[x-r,base,x,base-h*.49,x+r,base,x,base+h*.07]);
          shape('#f3fdff',[x-r,base-h*.04,x,base-h*.5,x+r,base-h*.05,x+.22*r,base-h*.11,x-r*.44,base-h*.06]);
          shape('#b8edff',[x,base-h*.5,x+r,base-h*.05,x+r*.33,base-h*.09]);
        }
      }
      hills(843,84,'#e6faff');
      shape('#2a4387',[-5,79,1063,342,2171,124],4);
      for(const [x,y] of [[175,124],[454,192],[1401,275]]){
        shape('#254780',[x,y,x,y+36],7);
        shape('#f44264',[x-38,y+35,x+38,y+35,x+48,y+87,x+31,y+109,x-33,y+109,x-48,y+87]);
        for(const s of [-1,1])rect('#243974',x+s*20-16,y+47,32,33);
      }
      for(let i=0;i<165;i++)oval('#ffffffc7',rand(0,W),rand(0,848),rand(.9,4));
      for(let i=0;i<24;i++)spark(rand(0,W),rand(120,766),rand(6,16));
    }
    function circuit(){
      city();water('#803ccd','#160f57');
      for(let i=0;i<33;i++){
        const x=rand(0,W),color=pick(['#f285f9','#646dff','#2bcff9']);
        for(let j=0;j<17;j++)oval(color+'99',x+rand(-11,11),rand(670,910),rand(5,32),2);
      }
      for(const y of [591,613]){
        shape('#211652',[-10,y,2160,y],19);
        shape(y===591?'#ff67ee':'#28ecff',[-10,y,2160,y],5);
      }
      for(const x of [306,1385,1970]){
        shape('#29206c',[x-28,698,x,374,x+28,698],18);
        for(let i=-6;i<=6;i++)shape('#82faffcc',[x,385,x+i*44,588],2);
        glow(x,373,41,'#62ebff');spark(x,373,19);
      }
    }
    function meadow(){
      // A village along the ridge, above ribbons of flowers in the polders.
      hills(518,98,'#88dcdc');hills(558,89,'#50b997');
      const ridge=x=>523+22*cos(x/117)+5*sin(x/71);
      const field=[0,H];
      for(let x=0;x<W+20;x+=20)field.push(x,ridge(x));
      shape('#51b659',[...field,W,H]);
      for(let i=0;i<52;i++){
        const x=rand(0,W),y=ridge(x)-8,r=rand(20,46);
        oval('#268664',x,y,r*.7,r);
        oval('#66bd51',x+4,y-r*.23,r*.61,r*.78);
        if(i%2){
          c.save();c.translate(x+42,ridge(x+42)+8);c.scale(r/38,r/38);
          rect('#f8e6ae',-29,-52,68,52);
          shape('#fff6d0',[-29,0,-29,-52,0,-81,26,-52,26,0]);
          shape(pick(['#ef5b48','#267885','#ef9850']),[-36,-48,-4,-86,26,-86,52,-48,28,-48,-2,-76,-26,-48]);
          for(let j=-1;j<=1;j++)rect('#397179',j*18-7,-37,9,j===0?37:17);
          c.restore();
        }
      }
      hills(593,63,'#98d749');hills(650,63,'#79c448');
      for(const [x,y,k,angle] of [[780,370,.51,.34],[1803,290,.91,.21],[165,295,1.09,.67],[1231,240,1.17,.55]]){
        c.save();c.translate(x,y);c.scale(k,k);
        shape('#fff9db',[-95,326,-48,0,48,0,95,326]);
        shape('#e9ac85',[-95,326,-48,0,-24,0,-53,326]);
        shape('#f05443',[-74,0,-26,-43,24,-43,76,0]);
        rect('#673d48',-75,0,150,9);
        for(const h of [61,122,228,301]){
          oval('#146083',0,h,12,15);
          rect('#146083',-12,h,24,24);
          rect('#ffdb86',-2,h-13,4,37);rect('#ffdb86',-11,h,22,4);
        }
        for(let i=-4;i<=4;i++){
          rect('#693f48',i*23-3,159,6,34);
          shape('#964439',[i*23,189,i*18,216],5);
        }
        rect('#a64439',-100,155,200,6);
        rect('#6b3c47',-101,185,202,12);
        c.rotate(angle);
        for(let i=0;i<4;i++){
          c.rotate(PI/2);
          rect('#704349',-5,-171,10,172);
          shape('#fffde7',[4,-166,33,-166,21,-38,5,-38]);
          for(let j=0;j<8;j++)rect('#c88551',4,-166+16*j,29-j*1.48,2);
          shape('#bb4e40',[32,-166,21,-37],4);
        }
        oval('#92393b',0,0,17);oval('#ffca62',0,0,11);oval('#fff8cf',3,-3,5);
        c.restore();
      }
      hills(646,34,'#469b43');
      const colors=['#f84b63','#ffbb1f','#bc5fd7','#ff794f','#fff5b2','#ff427a'];
      for(let i=-15;i<=14;i++){
        const x=874+i*74;
        shape(colors[(i+18)%6],[x,625,x+70,625,1210+284*i,H,955+284*i,H]);
      }
      for(let i=0;i<1800;i++){
        const y=rand(627,873),t=(y-625)/(H-625),j=Math.floor(rand(-12,18));
        const x=874+81*t+(j+rand(.03,.9))*(74+210*t);
        oval('#fff9b87a',x,y,2+16*t,1+9*t);
      }
      for(let i=0;i<195;i++){
        const x=rand(0,W),y=rand(712,955);
        shape('#167967',[x,y+82,x-20,y+21,x-4,y+45,x,y,x+6,y+41,x+25,y+12,x+8,y+82]);
        const color=pick(colors);
        for(let j=-1;j<=1;j++)oval(color,x+j*8,y,9,15,.34*j);
        oval('#ffffff89',x+7,y-3,3,9,.36);
      }
    }
    function harbor(){
      hills(530,89,'#d48189');hills(556,74,'#9f5f84');
      for(let x=0;x<W;x+=28){
        const h=rand(16,91);
        rect('#7a4d7e',x,sea-h-62,rand(38,85),h+68);
      }
      const cable=x=>211+225*(1-((x-768)/490)**2);
      for(let i=0;i<=54;i++){
        const x=278+i*18;
        shape('#932745',[x,cable(x),x,491],3);
        shape('#c9303d',[x,cable(x),x+18,cable(x+18)],9);
      }
      shape('#962449',[-32,413,278,210],7);
      shape('#962449',[1258,210,1391,312,1770,426],7);
      for(const x of [278,1258]){
        for(let j=0;j<6;j++){
          const y=j*68+202;
          rect('#cd263b',x-36,y,72,14);
          shape('#b42c44',[x-33,y+66,x+36,y+11],6);
        }
        for(const s of [-1,1]){
          const u=x+36*s;
          shape('#bc2544',[u-20,662,u-12,178,u+12,178,u+20,662]);
          rect('#ff7141',u-8,178,8,484);
          rect('#7a2648',u-16,189,31,11);
          rect('#ffc452',u-4,164,8,15);glow(u,161,24,'#fff3ac');spark(u,161,10);
        }
      }
      rect('#671f48',0,480,W,33);
      rect('#ff5436',0,481,W,10);
      for(let x=0;x<W;x+=24)rect('#ffda8c',x,478,7,4);
      water('#4861a4','#092355');
      for(let i=0;i<130;i++)oval('#ffb64ab0',sx+rand(-170,168),rand(sea,904),rand(4,35),1.6);
      // Container cranes, complete with working rail, cable and suspended spreader.
      for(const [x,y,k] of [[1860,669,1.67],[1559,673,1.03],[120,673,1.18],[527,667,.72]]){
        c.save();c.translate(x,y);c.scale(k,k);
        for(const s of [-1,1]){
          shape('#363154',[67*s,0,40*s,-131,26*s,-236],15);
          shape('#eb7254',[65*s-4,0,40*s-4,-131,23*s-4,-236],5);
          rect('#211e43',67*s-21,-9,42,10);
        }
        shape('#433158',[-123,-156,-26,-236,25,-236,185,-156],4);
        shape('#433158',[-14,-232,82,-156],4);
        rect('#4e3552',-126,-160,318,17);rect('#fa7b4e',-126,-160,317,6);
        rect('#353058',-111,-188,55,28);
        rect('#87405a',48,-145,31,25);rect('#ffe05d',53,-141,22,12);
        for(const dx of [120,143])rect('#432d52',dx,-146,2,73);
        rect('#332452',105,-76,52,9);
        c.restore();
      }
      for(const [x,y,k] of [[1102,718,1.23],[1613,817,2.1],[34,748,.95]]){
        c.save();c.translate(x,y);c.scale(k,k);
        oval('#15194984',0,6,204,10);
        shape('#1b2b58',[-185,-46,186,-46,151,0,-159,0]);
        shape('#ce384a',[-165,-10,159,-10,151,0,-159,0]);
        rect('#ffddb3',-143,-98,53,55);rect('#825264',-134,-84,33,9);
        rect('#36325c',-121,-123,9,26);rect('#fe8f42',-122,-123,13,6);
        for(let i=0;i<5;i++)for(let j=0;j<(i%2?2:3);j++)
          rect(pick(['#f36442','#307a97','#ffbe57','#4f4565']),-84+i*47,-67-j*20,44,19);
        for(let i=0;i<14;i++)rect('#fff4a1',i*21-147,-38,7,4);
        c.restore();
      }
      for(let i=0;i<11;i++){
        const x=rand(732,1142),y=rand(82,248),r=rand(6,14);
        shape('#53365d',[x-r*2,y,x-r*.86,y,x,y+.5*r,x+.82*r,y-r*.65,x+2*r,y-r*.89,x,y+r]);
      }
    }
    function skyway(){
      c.save();
      c.globalCompositeOperation='screen';
      // Curved auroral curtains, with a bright lower rim and a feathered upper edge.
      for(let j=0;j<3;j++){
        for(let x=0;x<W;x+=4){
          const y=138+j*78+78*cos(x/193+j*.61)+35*sin(x/88+j*.42);
          const h=rand(136,222)+44*sin(x/143);
          const g=gradient(y-h,h,'#02408000',j===1?'#904bff4d':'#00efaf5d',j===1?'#de93ff':'#56ffbe');
          const slant=14+sin(x/486)*43;
          c.globalAlpha=(.52+.42*cos(x/398+j*1.44))*rand(.59,1);
          shape(g,[x,y,x+5,y,x+5+slant,y-h,x+slant,y-h]);
        }
      }
      c.restore();
      hills(671,132,'#6a99e2');
      for(const [x,y,w] of [[90,469,490],[566,401,474],[1188,495,620],[1782,390,450]])
        peak(x,y,w,757-y,'#5877b9','#35599f','#afe6f9');
      hills(798,122,'#294795');
      function orbit(x,y,r,a,color){
        c.lineWidth=4;c.strokeStyle=color;c.beginPath();
        c.ellipse(x,y,r,r*.23,a,0,2*PI);c.stroke();
      }
      for(const [x,y,k] of [[425,401,.6],[880,317,.38],[1940,442,1.45],[136,345,1.09],[1250,310,1.05]]){
        c.save();c.translate(x,y);c.scale(k,k);
        const ice=gradient(0,190,'#596ecf','#28499a','#28e6ff');
        shape(ice,[-143,-4,134,-6,84,78,47,63,9,181,-49,85,-102,89]);
        shape('#76c1fa',[-132,0,-70,2,-51,81,-101,88]);
        shape('#482c97',[0,9,99,0,45,59,8,171]);
        oval('#8bf8ff',0,0,144,22);
        oval('#e2ffff',0,-8,136,17);
        for(const s of [-1,1]){
          const v=89*s,h=s<0?95:49;
          shape('#2b7bea',[v-22,-4,v-29,-h*.61,v,-h,v+21,-h*.66,v+10,-3]);
          shape('#77ffeb',[v,-h,v+21,-h*.66,v+10,-3]);
          shape('#cafbff',[v-28,-h*.62,v,-h,v-8,-h*.61]);
        }
        orbit(0,89,112,-.11,'#9cd4ff');
        orbit(0,98,92,-.11,'#4fffda');
        glow(-110,101,31,'#5df7ff');spark(-110,101,12);
        if(x===1250||x===475||x===1940){
          // Observatory dome with telescope barrel.
          oval('#13235a',-3,-60,58);
          oval('#80d7f9',-13,-71,48);
          rect('#233b88',-64,-69,128,63);
          rect('#88e7ff',-71,-71,142,8);rect('#60ffff',-65,-15,130,6);
          for(let v=-54;v<62;v+=22)rect('#7bfff7',v,-51,13,15);
          shape('#25236b',[-10,-88,-75,-156],28);
          shape('#83f4ff',[-17,-81,-82,-149],6);
          shape('#332866',[-68,-149,-81,-162],45);
          shape('#55ffdf',[-88,-169,-83,-164],45);
        }else{
          shape('#bedaff',[-34,0,3,-189,35,0]);shape('#164685',[3,-189,36,0,10,0]);
          for(let j=0;j<2;j++)orbit(0,-115-j*31,61-j*13,-.33,'#6bffff');
          glow(3,-194,62,'#52ffe5');spark(3,-194,24);
        }
        c.restore();
      }
      for(let i=0;i<129;i++)spark(rand(0,W),rand(150,742),rand(1,6),'#e5ffffc7');
    }
    [bay,sakura,canyon,winter,circuit,meadow,harbor,skyway][id]();
    glow(710,481,574,night?'#985bff55':sunset?'#ffbd7a40':'#e5faff44');
    return canvas;
  };
})();
