// Original procedural landmarks. Each district is baked into batches by location
// so the renderer can skip the scenery behind the camera and around the bend.
(function () {
  'use strict';
  window.makeScenery = function makeScenery(T, scene, track, id) {
    const {sin, cos, PI, hypot, atan2, floor, max, min} = Math;
    const tau = 2 * PI;
    let seed = 72815 + id * 733;
    function rnd(a = 0, b = 1) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return a + (b - a) * (seed / 4294967296);
    }
    const pick = list => list[floor(rnd(0, list.length))];
    const circle = (x, y, z, r, a, rz = r) => [x + r * cos(a), y, z + rz * sin(a)];
    const colors = new Map(), batches = new Map(), motions = [];
    const paint = new T.MeshLambertMaterial({vertexColors:true, side:T.DoubleSide});
    const light = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide});
    function batch() {
      return {v:[], c:[]};
    }
    function bake(b, material) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(b.v, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
      if (material === paint) geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return new T.Mesh(geo, material);
    }
    let ox, oy, oz, u, v, solid, lit;
    function frame(x, y, z, angle = 0, moving = false) {
      ox = x; oy = y; oz = z; u = cos(angle); v = sin(angle);
      const key = floor(x / 140) + ',' + floor(z / 140);
      if (!batches.has(key)) batches.set(key, [batch(), batch()]);
      [solid, lit] = moving ? [batch(), batch()] : batches.get(key);
    }
    function vertex(b, p, c) {
      b.v.push(ox + u*p[0] - v*p[2], oy + p[1], oz + v*p[0] + u*p[2]);
      b.c.push(c.r, c.g, c.b);
    }
    // Negative colors designate self-lit details.
    function tri(a, b, c, hex) {
      let col = colors.get(hex);
      if (!col) {
        col = new T.Color(Math.abs(hex));
        colors.set(hex, col);
      }
      const buf = hex < 0 ? lit : solid;
      vertex(buf, a, col); vertex(buf, b, col); vertex(buf, c, col);
    }
    function quad(a, b, c, d, color) {
      tri(a, b, c, color);
      tri(a, c, d, color);
    }
    function band(a, b, color) {
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        quad(a[i], b[i], b[j], a[j], Array.isArray(color) ? color[i % color.length] : color);
      }
    }
    function ring(x, y, z, rx, rz, n, phase = 0) {
      return Array.from({length:n}, (_, i) => circle(x, y, z, rx, phase + tau*i/n, rz));
    }
    // Circular and elliptical columns, addressed by their base height.
    function tower(x, y, z, rb, rt, h, color, n = 8, aspect = 1, cap = true) {
      const a = ring(x, y, z, rb, rb*aspect, n);
      if (rt > 0) {
        const b = ring(x, y+h, z, rt, rt*aspect, n);
        band(a, b, color);
        if (cap) for (let i = 1; i < n-1; i++)
          tri(b[0], b[i+1], b[i], Array.isArray(color) ? color[0] : color);
      } else {
        for (let i = 0; i < n; i++)
          tri(a[i], [x, y+h, z], a[(i+1)%n], Array.isArray(color) ? color[i%color.length] : color);
      }
    }
    function box(x, y, z, w, h, d, color) {
      const a = [[x-w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z-d/2],
        [x+w/2,y-h/2,z+d/2],[x-w/2,y-h/2,z+d/2]];
      const b = a.map(p => [p[0],p[1]+h,p[2]]);
      band(a, b, color);
      quad(b[0], b[3], b[2], b[1], color);
      quad(a[0], a[1], a[2], a[3], color);
    }
    function beam(a, b, r, color, rt = r, n = 4) {
      const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2];
      const len = hypot(dx, dy, dz);
      if (len < 1e-5) return;
      const l = hypot(dx, dz), ux = l ? dz/l : 1, uz = l ? -dx/l : 0;
      const vx = -dy*uz/len, vy = (dx*uz-dz*ux)/len, vz = dy*ux/len;
      const first = [], second = [];
      for (let i = 0; i < n; i++) {
        const t = tau*i/n + PI/4, s = sin(t), c = cos(t);
        const x = ux*c + vx*s, y = vy*s, z = uz*c + vz*s;
        first.push([a[0]+r*x, a[1]+r*y, a[2]+r*z]);
        second.push([b[0]+rt*x, b[1]+rt*y, b[2]+rt*z]);
      }
      band(first, second, color);
    }
    // Two staggered rings give the boulders, tree crowns and snowdrifts
    // a natural variation in silhouette without smooth shading.
    function lump(x, y, z, w, h, d, color, n = 6) {
      const phase = rnd(0, tau);
      const a = ring(x,y-h*.31,z,w,d,n,phase);
      const b = ring(x,y+h*.42,z,w*.9,d*.9,n,phase+.46);
      for (let i = 0; i < n; i++) {
        const j = (i+1)%n;
        tri([x,y-h,z],a[i],a[j],color);
        tri(a[i],b[i],a[j],color);
        tri(b[i],b[j],a[j],color);
        tri(b[i],[x,y+h,z],b[j],color);
      }
    }
    const L = track.length, half = track.width/2;
    const nRoad = Math.ceil(L/5);
    const road = Array.from({length:nRoad}, (_, i) => track.at(i*L/nRoad));
    const start = road[0];
    const horizon = atan2(start.rz, start.rx);
    function sideOf(p, off) {
      return {x:p.x+p.rx*off, z:p.z+p.rz*off};
    }
    function clearRoad(x, z, radius) {
      const r2 = (half+radius+1.3)**2;
      for (const p of road) if ((p.x-x)**2 + (p.z-z)**2 < r2) return false;
      return true;
    }
    const spots = [];
    function reserve(x, z, r) {
      if (!clearRoad(x, z, r)) return false;
      for (const p of spots) if ((p.x-x)**2 + (p.z-z)**2 < (r+p.r)**2) return false;
      spots.push({x,z,r});
      return true;
    }
    function place(distance, side, dist, radius, build, facing = null) {
      const p = track.at(distance), {x,z} = sideOf(p, dist*side);
      if (!reserve(x,z,radius)) return false;
      frame(x, p.y-1.1, z, facing ?? atan2(-p.tz*side,-p.tx*side));
      build(p.y+3.15, p, side);
      return true;
    }
    // The opening vista is composed relative to the approach, so it also
    // reads as a landmark when the car returns to the finish line.
    function landmark(d, s, dist, r, build) {
      for (const delta of [0,16,-16,34,-30,55,80]) {
        for (const off of [0,10,25,40]) {
          if (place(d + delta,s,dist + off,r,build,horizon+s*.29)) return;
        }
      }
    }
    const turf = [0x8bce51,0x9cc664,0xe8a45a,0xf4fcff,0x344169][id];
    const earth = [0xf4d598,0x8d8790,0xb65c39,0xa4c2df,0x182649][id];
    const stone = [0xa8876f,0x6c6470,0x893d37,0x778db6,0x151c39][id];
    function island(depth, w, d = w*.9, top = turf) {
      const n = w > 12 ? 10 : 7;
      tower(0,-depth,0,w*1.2,w*.94,depth-.45,stone,n,d/w,false);
      tower(0,-1.4,0,w*1.05,w,.99,earth,n,d/w,false);
      tower(0,-.46,0,w,w*.92,.51,top,n,d/w);
      if (id===0 || id===1) {
        const r = w*1.21;
        // A thin surf line and a second, less regular shoal near the water.
        band(ring(0,.43-depth,0,w,d,n),ring(0,.43-depth,0,r+.5,d*1.21+.5,n),
          id===0?-0xc5fdff:-0xbceddb);
        band(ring(0,.35-depth,0,w,d,n),ring(0,.35-depth,0,r+3,d*1.21+2,n,.08),
          id===0?-0x48e6d5:-0x89dbbd);
      }
    }
    // Bridge openings punctuate the solid embankments. Each side is
    // clipped to the nearest other section of the course before extrusion.
    function shoreProfile(i,s) {
      const p = road[i], phase = i/nRoad*tau;
      let w = [9,16,13,17,3][id] + 5*sin(phase*9+s*3) + 3*cos(phase*21 + s);
      if ((id === 0 && sin(phase*5-s) < -.45 && i*5 > 65) || id === 4) w = .2;
      w = max(.2,w);
      for (let d = 3; d < w; d += 2) {
        const q = sideOf(p,(half+d)*s);
        if (!clearRoad(q.x,q.z,0)) {w = max(.2,d-3); break;}
      }
      function point(dx, y) {
        const q = sideOf(p,(half + dx)*s);
        return [q.x,y,q.z];
      }
      return [point(-.5,p.y-.27),point(w*.81,p.y-.68),point(w*.86,p.y-1.1),
        point(w,p.y-2.45),point(w*.94,-4.4)];
    }
    for (const s of [-1,1]) {
      const sections = road.map((_,i)=>shoreProfile(i,s));
      for (let i = 0; i < nRoad; i++) {
        const a = sections[i], b = sections[(i+1)%nRoad];
        const x = road[i].x, z = road[i].z;
        frame(x,0,z);
        const local = p => [p[0]-x,p[1],p[2]-z];
        const cols = [turf,turf,earth,stone];
        for (let j = 0; j < 4; j++)
          quad(local(a[j]),local(b[j]),local(b[j+1]),local(a[j+1]),cols[j]);
      }
    }
    const white = 0xfffdeb, blue = 0x1f77bd, red = 0xff4e3d, gold = 0xffbd29;
    const candy = [0xff5452,0xffac21,0x30d3af,0x3082e5,0xff7198];
    function palm(x, z, h) {
      const dx = rnd(-.18,.18)*h, dz = rnd(-.17,.17)*h;
      let base = [x,0,z];
      for (let i = 1; i <= 5; i++) {
        const f = i/5, tip = [x+dx*f*f,h*f,z+dz*f*f];
        beam(base,tip,(.051-f*.016)*h,i%2 ? 0xab6834 : 0xc48949,(.046-f*.018)*h,6);
        base = tip;
      }
      const [cx,,cz] = base;
      for (let i = 0; i < 9; i++) {
        const a = i*2.4, len = h*rnd(.38,.58), up = (i%3)*.13;
        const green = pick(i%3 === 0 ? [0x299f64,0x188858] : [0x50bb46,0x63c835,0x86d442]);
        const tip = (f,y,w) => [cx+len*(f*cos(a)-w*sin(a)),h+y*len,cz+len*(f*sin(a)+w*cos(a))];
        let l = base, r = base, c = base;
        for (let j = 1; j <= 3; j++) {
          const f = j/3, y = (.73+up)*f-1.08*f*f, w = j===3?0:.17;
          const left = tip(f,y,w), right = tip(f,y,-w), center = tip(f,y+w*.6,0);
          tri(c,center,left,green); tri(c,right,center,green);
          if (j > 1) {tri(c,left,l,green);tri(c,r,right,green);}
          l = left; r = right; c = center;
        }
      }
      for (let i = 0; i < 3; i++) {
        const p = circle(cx,h-.38,cz,.34,i*tau/3);
        lump(p[0],p[1],p[2],.31,.39,.31,0x915233,4);
      }
    }
    function beachFlag(x,z,h,color) {
      beam([x,0,z],[x,h,z],.105,white,.075);
      const a = [x,h,z], b = [x+1.32,h-.37,z-.6];
      const c = [x+1.56,h*.5,z-.8], d = [x,h*.26,z];
      quad(a,b,c,d,color);
      for (const k of [0,.13]) {
        const sy = h*(.64+k);
        quad([x,sy,z+.03],[x+1.48,sy+.72,z-.66],[x+1.48,sy+.29,z-.66],[x,sy-.43,z+.03],white);
      }
    }
    function parasol(x,z,color) {
      tower(x,0,z,.085,.077,3.25,white,5);
      tower(x,2.9,z,2.3,0,.92,[color,white],10);
      tower(x,2.54,z,2.3,2.3,.36,[color,white],10,1,false);
      tower(x,3.8,z,.105,.1,.23,white,5);
    }
    function wheel(depth) {
      const y = 24, radius = 20;
      island(depth,23,11,0xf1d9b1);
      box(0,.7,0,35,1.36,14,white);
      box(0,1.6,0,29,.48,12,blue);
      for (const s of [-1,1]) {
        for (const j of [-1,1]) {
          beam([j*11,1.8,s*4],[0,y,s*2.2],1.18,white,.71,6);
          beam([j*11,1.8,s*4],[j*8,7.9,s*3.5],1.36,blue,.97,6);
        }
        beam([-6,11,s*3.2],[6,11,s*3.2],.57,blue);
      }
      const px = ox, py = oy, pz = oz;
      const group = new T.Group();
      group.position.set(px,py+y,pz);
      group.rotation.y = -atan2(v,u);
      scene.add(group);
      frame(0,0,0,0,true);
      const wheelPoint = (r,a,z) => [cos(a)*r,sin(a)*r,z];
      for (let i = 0; i < 32; i++) {
        const a = tau*i/32, b = tau*(i+1)/32;
        for (const s of [-1,1]) {
          beam(wheelPoint(radius,a,s),wheelPoint(radius,b,s),.42,white);
          beam(wheelPoint(radius-1.35,a,s),wheelPoint(radius-1.35,b,s),.23,blue);
          beam(wheelPoint(radius,a,s),wheelPoint(radius-1.35,b,s),.14,white);
        }
        if (i%2 === 0) {
          for (const side of [-1,1])
            beam(wheelPoint(2,a+side*.43,.2),wheelPoint(radius,a,.16),.15,white);
          beam(wheelPoint(radius,a,-1),wheelPoint(radius,a,1),.3,blue);
        }
      }
      beam([0,0,-2.6],[0,0,2.6],3.4,blue,3.4,16);
      for (const s of [-1,1]) {
        for (let j=0; j<18; j++) {
          const a = j*tau/18, b = (j+1)*tau/18;
          quad(wheelPoint(3.4,a,2.6*s),wheelPoint(3.4,b,2.6*s),wheelPoint(2.84,b,3.11*s),wheelPoint(2.84,a,3.11*s),white);
          tri(wheelPoint(2.84,a,3.11*s),wheelPoint(2.84,b,3.11*s),[0,0,3.11*s],gold);
        }
        const z = 3.18*s;
        tri([-1.74,.19,z],[1.4,2.3,z],[.42,-.31,z],white);
        tri([1.74,-.19,z],[-1.4,-2.3,z],[-.42,.31,z],white);
      }
      const spinner = bake(solid,paint);
      group.add(spinner);
      const cabins = [];
      for (let i = 0; i < 16; i++) {
        frame(0,0,0,0,true);
        const c = candy[i%candy.length];
        box(0,-.8,0,.38,1.6,.36,blue);
        tower(0,-3.65,0,1.2,1.77,1.35,c,8);
        tower(0,-2.34,0,1.76,1.64,1.36,[0x193979,0x347baa],8);
        tower(0,-1.06,0,1.82,1.11,.62,c,8);
        tower(0,-2.48,0,1.79,1.82,.22,white,8);
        const cabin = bake(solid,paint);
        group.add(cabin);
        cabins.push(cabin);
      }
      function turn(t) {
        const angle = t*.088;
        spinner.rotation.z = angle;
        cabins.forEach((obj,i) => {
          const a = angle + tau*i/16;
          obj.position.set(radius*cos(a),radius*sin(a),0);
        });
      }
      motions.push(turn);
      turn(0);
    }
    function lighthouse(depth) {
      island(depth,15);
      tower(0,0,0,7,6.3,2.6,0xb3c2c7,12);
      for (let i=0; i<5; i++) {
        const r = 5.5-i*.48, y = 2.6+i*5;
        tower(0,y,0,r,r-.48,5,i%2 ? red : white,12);
        box(0,y+2.6,r-.39,1.18,2.1,.51,0x1e4060);
      }
      tower(0,27.6,0,3.1,5.1,1.4,white,14);
      tower(0,29,0,5.1,5.1,.52,blue,14);
      tower(0,29.5,0,3.04,3.04,5,-0xffe788,10);
      tower(0,34.5,0,4.16,4.16,.63,red,12);
      tower(0,35.1,0,4.16,0,3.5,red,12);
      tower(0,38,0,.2,.12,2,blue,6);
      for (let i=0; i<12; i++) {
        const a = i*tau/12;
        beam(circle(0,29.5,0,4.9,a),circle(0,31,0,4.9,a),.1,blue);
        beam(circle(0,31,0,4.9,a),circle(0,31,0,4.9,a+tau/12),.1,blue);
        beam(circle(0,29.5,0,3.1,a),circle(0,34.5,0,3.1,a),.19,blue);
      }
      box(7,2,1,8,4,5.5,white);
      box(7,4,1,9,.7,6.4,red);
      box(7,2,3.8,4,1.2,.2,blue);
      palm(-8,2,8);
    }
    function regatta() {
      // Boats always float on the common water level, even under viaducts.
      oy = -3.92;
      const accent = pick(candy), h = rnd(10,17);
      for (const s of [-1,1]) {
        tri([6.1,0,0],[-10,0,s*4.7],[-8,0,s*3.05],-0xd5fff8);
        tri([5.7,0,0],[-13,0,s*6.14],[-9,0,s*4.03],-0x68efd8);
      }
      tower(0,0,0,5.7,6.8,1.4,white,8,.3);
      tower(0,.5,0,6.4,6.54,.34,accent,8,.3);
      box(-.5,2,0,5,1.44,2.7,white);
      box(-.5,2.4,0,4.3,.59,2.76,blue);
      tower(0,2.4,0,.12,.08,h,white,5);
      const top = h+2;
      tri([.15,3,0],[6,2.5,0],[.15,top-3,0],accent);
      tri([-.15,3,0],[-6.64,3,0],[-.15,top,0],white);
      for (const k of [.23,.34]) {
        const y = top-(top-3)*k;
        quad([-.13,y,.03],[-6.65*k,y,.03],[-6.65*(k+.07),y-(top-3)*.07,.03],[-.13,y-(top-3)*.07,.03],accent);
      }
      tri([0,top+.24,0],[0,top-.7,0],[2.3,top-.11,0],red);
    }
    function hotel(depth) {
      const w = rnd(8,13), n = floor(rnd(5,16));
      island(depth,w*1.37,w*1.16);
      tower(0,0,0,w,w,n*3.4,0x2e98bf,10,.7);
      for (let i=0; i<=n; i++)
        tower(0,i*3.4,0,w+.72,w+.72,1.17,white,10,.73,false);
      tower(0,n*3.4+.9,0,w+.71,w*.85,.82,white,10,.73);
      tower(0,n*3.4+1.7,0,w*.54,w*.54,2.4,0x7ac9da,10,.66);
      box(0,n*1.7,w*.65,w*.26,n*3.5,1.65,white);
      box(0,n*1.7,w*.67,w*.14,n*3.5,1.68,pick(candy));
    }
    function balloon(x,y,z,size,accent) {
      frame(0,0,0,0,true);
      const stripes = [accent,accent,white];
      tower(0,-size,0,.2*size,.83*size,.82*size,stripes,15);
      tower(0,-size*.18,0,.83*size,.94*size,.59*size,stripes,15);
      tower(0,size*.41,0,.94*size,.72*size,.55*size,stripes,15);
      tower(0,size*.96,0,.72*size,.28*size,.2*size,stripes,15);
      tower(0,-1.47*size,0,size*.15,size*.18,size*.23,0xbc6f36,6);
      for (const s of [-1,1])
        beam([size*.16*s,-size*1.25,0],[size*.22*s,-size,0],.067,0x695161);
      const mesh = bake(solid,paint);
      scene.add(mesh);
      mesh.position.set(x,y,z);
      motions.push(t => {
        mesh.position.y = y + 1.2*sin(t*.52+x);
        mesh.rotation.y = .08*t;
      });
    }
    function blossom(x,z,h) {
      const bark = 0x613539;
      const pink = [0xfa8eba,0xffb1cc,0xffc4d6,0xffdae0];
      const lean = rnd(-.12,.12)*h;
      beam([x,0,z],[x+lean,h*.53,z],h*.061,bark,h*.038,6);
      for (let i=0; i<5; i++) {
        const a = i*tau/5 + x, r = h*rnd(.25,.41);
        const tip = circle(x+lean,h*rnd(.59,.82),z,r,a);
        beam([x+lean*.65,h*.32,z],tip,h*.038,bark,h*.017,5);
        lump(tip[0],tip[1],tip[2],.31*h,.245*h,.3*h,pick(pink));
      }
      lump(x+lean,h*.9,z,.41*h,.32*h,.4*h,pink[2],7);
      lump(x+lean*.6,h*1.07,z,.28*h,.22*h,.25*h,pink[3]);
    }
    const lacquer = 0xd63423, tile = 0x3f375a;
    function lantern(x,y,z) {
      tower(x,y,z,.42,.68,.44,lacquer,8);
      tower(x,y+.36,z,.68,.68,.98,-0xff8857,8);
      tower(x,y+1.34,z,.68,.42,.41,lacquer,8);
      tower(x,y+1.72,z,.46,.46,.24,tile,8);
      tower(x,y-.22,z,.44,.44,.23,tile,8);
      tower(x,y-.66,z,.076,.15,.5,gold,5);
    }
    function torii(distance) {
      const p = track.at(distance), r = half + 2.55;
      frame(p.x,p.y,p.z,atan2(p.rz,p.rx));
      for (const s of [-1,1]) {
        tower(r*s,-p.y-4,0,1.4,1.4,p.y+6.1,tile);
        tower(r*s,2.1,0,1.09,.91,10.8,lacquer,10);
        tower(r*s,2.1,0,1.24,1.24,.3,gold);
        tower(r*s,11.73,0,1.36,1.36,.96,tile);
        lantern(s*(r-2.4),7.72,0);
        beam([r*s,12.8,0],[(r+5.7)*s,13.84,0],1.07,lacquer);
        beam([r*s,13.8,0],[(r+5.9)*s,14.96,0],.7,tile);
      }
      box(0,10,0,2*r+6,.95,1.4,lacquer);
      box(0,12.72,0,2*r+1,1.64,2,lacquer);
      box(0,13.82,0,2*r+.14,1.02,2.35,tile);
      box(0,11.05,0,2.8,3.67,2.26,gold);
      box(0,11.04,0,2.35,3.3,2.38,tile);
      for (const s of [-1,1]) {
        beam([-.87,11,1.26],[0,11+1.21*s,1.26],.19,gold);
        beam([.87,11,1.26],[0,11+1.21*s,1.26],.19,gold);
      }
    }
    function pagoda(depth) {
      island(depth,17);
      tower(0,0,0,12.1,10.6,3.7,0x807392,8);
      for (let i=0; i<5; i++) {
        const r = 10.34-i*.89, y = 3.7 + 6.8*i;
        box(0,y+2.7,0,r*1.14,5.44,r*1.14,0xffdfb8);
        for (const s of [-1,1]) {
          for (const k of [-1,-.33,.33,1])
            box(k*r*.582,y+2.8,r*.59*s,.58,5.6,.6,lacquer);
          box(r*.583*s,y+2.7,0,.29,2.5,r*.85,lacquer);
          box(0,y+2.68,r*.575*s,r*1.15,1.92,.17,0xffa448);
        }
        box(0,y+.2,0,r*1.45,.56,r*1.45,lacquer);
        // Swept eaves are higher at each corner.
        const outline = [[-1,-1],[0,-.9],[1,-1],[.9,0],[1,1],[0,.9],[-1,1],[-.9,0]];
        const roof = (w,t,lift) => outline.map(([a,b])=>[r*w*a,y+t+lift*Math.abs(a*b),r*w*b]);
        const lower = roof(1,4.98,1.37), middle = roof(.66,5.94,.65), top = roof(.45,7.65,0);
        band(roof(.98,4.48,1.37),lower,gold);
        band(lower,middle,tile); band(middle,top,tile);
        for (let j=0; j<8; j+=2) {
          beam(lower[j],middle[j],.21,0x81779b);
          beam(middle[j],top[j],.21,0x81779b);
          tri(top[j],top[(j+2)%8],[0,y+10,0],tile);
        }
      }
      tower(0,39,0,.7,.14,9,gold);
      for (let j=0; j<5; j++) tower(0,41+j,0,1.43-j*.14,0,.72,gold);
      blossom(-10,4,9);
    }
    function cactus(x,z,h) {
      const jade = 0x338164;
      tower(x,0,z,.12*h,.087*h,h,jade,7);
      tower(x,h,z,.087*h,0,h*.093,0x50ab70,7);
      for (const s of [-1,1]) {
        const y = h*rnd(.24,.51), w = h*rnd(.23,.38)*s;
        beam([x,y,z],[x+w,y+.54,z],.063*h,jade,.061*h,6);
        tower(x+w,y+.47,z,.062*h,.055*h,h*.25,0x409464,6);
        tower(x+w,y+.46+h*.25,z,.057*h,0,.35,0xf75352,6);
      }
    }
    function mesa(depth, w, h) {
      const n = floor(rnd(7,11)), outline = Array.from({length:n}, (_,i) => {
        const a = tau*i/n;
        return [cos(a)*rnd(.72,1),sin(a)*rnd(.79,1),rnd(-.65,.65)];
      });
      const layer = (y,r) => outline.map(([x,z,dy])=>[x*w*r,y*h-depth+dy,z*w*r]);
      let prev = layer(-.05,1.11);
      for (const [y,r,c] of [[.24,.84,0xa84234],[.32,.76,0xc65532],[.39,.66,0xe27740],
          [.48,.6,0xd55332],[.66,.56,0xaa3627],[.69,.52,0xff9657],
          [.91,.52,0xe95f32],[.99,.43,0xa83a26],[1,.44,0xf2823a]]) {
        const cur = layer(y,r);
        band(prev,cur,c);
        prev = cur;
      }
      for (let i=1; i<n-1; i++) tri(prev[0],prev[i],prev[i+1],0xffaf4a);
    }
    function windPump(depth) {
      island(depth,9);
      const steel = 0x503544;
      for (const s of [-1,1]) {
        for (const j of [-1,1]) {
          beam([s*4.3,0,j*4.3],[s,22,j],.49,steel,.27);
          for (let k=0;k<4;k++) {
            const w = 4.3-.78*k;
            beam([s*w,k*5,w*j],[s*(.78-w),k*5+5,(w-.78)*j],.2,steel);
          }
        }
      }
      box(0,21.5,0,4.5,.53,4.5,steel);
      box(0,23,0,2.45,2.6,6,0xa65437);
      const px = ox, py = oy+23, pz = oz, angle = atan2(v,u);
      frame(0,0,0,0,true);
      const p = (r,a) => [r*cos(a),r*sin(a),3.4];
      for (let i=0; i<16; i++) {
        const a = tau*i/16;
        beam(p(1,a),p(8,a),.12,steel);
        beam(p(6,a),p(6,a+tau/16),.12,steel);
        quad(p(3.8,a),p(8.55,a),p(8.55,a+.31),p(3.82,a+.17),i%4?white:red);
      }
      lump(0,0,3.6,1.38,1.38,1.1,red);
      const fan = bake(solid,paint);
      fan.position.set(px,py,pz);
      fan.rotation.order = 'YZX';
      fan.rotation.y = -angle;
      scene.add(fan);
      motions.push(t=>{fan.rotation.z = t*.57;});
    }
    function pennants(distance) {
      const p = track.at(distance), r = half+4;
      frame(p.x,p.y,p.z,atan2(p.rz,p.rx));
      const wood = 0x6c3c31;
      for (const s of [-1,1]) {
        tower(r*s,-p.y-4.25,0,.52,.34,p.y+16.25,wood,6);
        box(r*s,11.1,0,1.84,.46,.56,wood);
        box(r*s,11.67,0,.91,.3,.9,gold);
      }
      const point = f=>[r*f,8.65+2.57*f*f,0];
      const palette = [red,white,0x2ac9c8,gold];
      for (let i=0; i<15; i++) {
        const a = point(i*2/15-1), b = point((i+1)*2/15-1);
        beam(a,b,.058,wood);
        tri(a,b,[(a[0]+b[0])*.5,a[1]-1.7,-.45],palette[i%4]);
      }
    }
    function pine(x,z,h) {
      tower(x,0,z,h*.057,h*.04,h*.34,0x6b4858,5);
      for (let i=0; i<3; i++) {
        const r = (.263-i*.046)*h, y = (.17+i*.2)*h;
        tower(x,y,z,r,0,h*.31,0x28627c,7);
        tower(x,y+.052*h,z,r*.96,0,h*.383,i===2?0xfffaff:0xd4edff,7);
      }
    }
    function chalet(depth) {
      island(depth,13);
      const timber = 0x713940, shade = pick([0xd93c43,0x2e5d92,0xd07c35]);
      box(0,4,0,14.5,8,12.6,0xe39659);
      box(0,4.4,0,15,.81,13,timber);
      box(0,1.91,6.58,2.8,3.93,.62,timber);
      for (const s of [-1,1]) {
        tri([-7.3,7.84,6.3*s],[7.3,7.84,6.3*s],[0,13.6,6.3*s],timber);
        for (let k=0; k<2; k++) {
          box(4.5*s,2+4*k,0,2.5,2,12.67,-0xffce61);
          box(0,2+4*k,3.6*s,14.61,2,2.42,-0xffce61);
          box(s*6.95,2+4*k,0,.85,4.5,13.02,timber);
        }
        for (const j of [-1,1]) {
          beam([0,13.68,j*8],[s*9.41,6.6,j*8],.83,shade);
          quad([0,13.68,j*8],[s*9.41,6.6,j*8],[s*9.41,7.62,j*8],[0,14.7,j*8],white);
        }
        quad([0,14.7,-8],[0,14.7,8],[s*9.41,7.62,8],[s*9.41,7.62,-8],white);
        box(s*9.4,7.18,0,.35,1.1,16,white);
      }
      box(-4.9,11.65,-3.8,1.75,6.4,2,timber);
      box(-4.9,15,-3.8,2.5,.65,2.65,white);
      box(0,9.64,6.46,2.46,2,.46,-0xffb647);
      pine(-8.9,4.79,9);
    }
    function lift(distance) {
      const p = track.at(distance), a = atan2(p.rz,p.rx), r = half+28;
      frame(p.x,p.y,p.z,a);
      for (const s of [-1,1]) {
        const y = 22 + s*5;
        tower(s*r,-p.y-4.3,0,1.6,.89,y+p.y+4.3,0x355682);
        box(s*r,y,0,3,1.4,9,red);
        beam([-r,17,3*s],[r,27,3*s],.162,0x203558);
      }
      for (let j=0; j<6; j++) {
        frame(0,0,0,0,true);
        const accent = j%2?red:gold;
        box(0,-1,0,.26,2,.26,0x233755);
        box(0,-2.32,0,4.3,1,3.59,accent);
        box(0,-3.55,0,4.21,1.58,3.53,0x224478);
        box(0,-4.86,0,4.3,1.14,3.59,accent);
        box(0,-3.55,0,.4,1.58,3.58,white);
        const cabin = bake(solid,paint);
        cabin.rotation.y = -a;
        scene.add(cabin);
        motions.push(t=>{
          const phase = (t*.18+j*tau/6)%tau;
          const x = 2*r*Math.asin(sin(phase))/PI, z = 3*Math.tanh(cos(phase)*12);
          cabin.position.set(p.x+cos(a)*x-sin(a)*z,p.y+22+5*x/r,p.z+sin(a)*x+cos(a)*z);
        });
      }
    }
    const neon = [-0x29edff,-0x4cbfff,-0xf64aff,-0x9885ff,-0xff437f,-0xffb149];
    function highrise(depth, w, h) {
      const base = pick([0x252253,0x25244d,0x334397,0x353171,0x4b3784]);
      const accent = pick(neon), pane = pick([-0x37a6ff,-0x9478ff,-0xf472fb,-0x69e5ff]);
      const w2 = w*.76, d = w*rnd(.49,.82);
      box(0,h/2-depth,0,w*2,h,d*2,base);
      const top = h-depth;
      box(0,top+1,0,w*2.08,2,d*2.07,0x29214e);
      box(0,top+2.19,0,w*2.08,.4,d*2.07,accent);
      box(0,top+4.8,0,w*1.18,5.4,d*1.06,base);
      if (rnd()<.65) {
        tower(0,top+7.5,0,.59,.19,10,0x5848a0,5);
        tower(0,top+17.5,0,.41,.39,1,-0xff437f,5);
      }
      for (const s of [-1,1]) {
        box(w*.91*s,top*.5,d,.47,max(1,top),.62,accent);
        box(w*s,top*.5,-d*.86,.57,max(1,top),.49,pane);
        // Single quads for lit strips instead of complete floors.
        for (let y=1; y<top-2; y+=3.33) {
          if (rnd()<.24) continue;
          const r = rnd(.33,1), z = (d+.06)*s, x = (w+.06)*s;
          quad([-w2,y,z],[w2*r,y,z],[w2*r,y+.66,z],[-w2,y+.66,z],pane);
          quad([x,y,-d*.73],[x,y,d*.78],[x,y+.62,d*.78],[x,y+.62,-d*.73],pane);
        }
      }
    }
    function needle(depth) {
      const accent = -0xfa369a;
      tower(0,-depth,0,8.2,3.7,88+depth,0x3750a6,9);
      for (let i=0; i<6; i++) {
        const a = i*tau/6;
        beam(circle(0,0,0,8.18,a),circle(0,77,0,4.4,a),.44,-0x64feff);
      }
      for (const y of [45,66]) {
        tower(0,y,0,7,18.4,6,0x3c2b79,16);
        tower(0,y+6,0,18.4,18.4,1.12,accent,16);
        tower(0,y+7.12,0,18.4,14.6,4,0x20204f,16);
        tower(0,y+11.12,0,14.6,14.6,1.11,-0x2dfdff,16);
        tower(0,y+12.23,0,14.6,5,3.8,0x5941a0,16);
      }
      tower(0,86,0,3.8,.77,19,-0x9b74ff);
      tower(0,104,0,.78,.33,11,accent);
    }
    function halo(d, accent) {
      const p = track.at(d);
      frame(p.x,p.y,p.z,atan2(p.rz,p.rx));
      const r = half+3.5;
      const arc = (a,r,z) => [cos(a)*r,sin(a)*r,z];
      for (let i=0; i<12; i++) {
        const a = i*PI/12, b = (i+1)*PI/12;
        beam(arc(a,r,0),arc(b,r,0),1.25,0x352b67);
        beam(arc(a,r,1),arc(b,r,1),.38,accent);
        beam(arc(a,r-1.1,0),arc(b,r-1.1,0),.28,-0xe5ffff);
      }
      for (const s of [-1,1]) tower(s*r,-p.y-4,0,1.8,1.45,p.y+5,0x25204d);
    }
    function airship(distance, accent) {
      const p = track.at(distance);
      frame(0,0,0,0,true);
      const colors = [-0x21236b,accent,-0x534fb1,-0x121641,-0x292780,accent,-0x292780,-0x121641];
      for (const s of [-1,1]) {
        beam([0,0,0],[6*s,0,0],4.4,colors,3.7,8);
        beam([6*s,0,0],[10*s,0,0],3.7,colors,1.5,8);
        beam([10*s,0,0],[10.91*s,0,0],1.5,colors,.04,8);
        beam([5.36*s,0,0],[5.83*s,0,0],3.94,accent,3.94,8);
        tri([-5,0,0],[-11,s*5.4,0],[-10,0,0],-0x8671ff);
        beam([-5,0,0],[-11,s*5.4,0],.23,accent);
        box(0,0,3.84*s,9.85,2.22,.21,-0x101646);
        for (const x of [-2.6,0,2.6]) {
          beam([x-.85,-.87,4*s],[x+.48,0,4*s],.27,accent);
          beam([x-.85,.87,4*s],[x+.48,0,4*s],.27,accent);
        }
      }
      box(0,-4.5,0,4.8,1.46,2.66,-0x1d2b6a);
      box(0,-4.46,0,4.91,.4,2.72,-0xffde85);
      const zeppelin = bake(lit,light);
      zeppelin.rotation.y = -atan2(p.rz,p.rx);
      scene.add(zeppelin);
      motions.push(t=>{
        const off = 7.5*sin(.19*t+distance);
        zeppelin.position.set(p.x+p.rx*off,p.y+28+1.25*cos(t*.43),p.z+p.rz*off);
      });
    }
    function peak(depth, w, h, snowy = false) {
      const n = 9;
      const outline = Array.from({length:n}, (_,i)=> {
        const a = tau*i/n;
        return [w*cos(a)*rnd(.6,.99),w*sin(a)*rnd(.6,.99),rnd(.53,.81)];
      });
      const dx = rnd(-.23,.23)*w;
      const a = outline.map(([x,z])=>[x,-depth-.4,z]);
      const b = outline.map(([x,z,f])=>[x*(1-f*.76)+dx*f,h*f-depth,z*(1-f*.76)]);
      band(a,b,id===0?0x479d83:id===1?0x80699b:0x768cca);
      for (let i=0;i<n;i++)
        tri(b[i],[dx,h-depth,0],b[(i+1)%n],snowy?0xf2f5ff:id===1?0x9d86b7:0x72b565);
    }
    // The distant skyline follows the whole loop, including the interior
    // of broad bends. It is independent of the driver's camera position.
    function farScenery() {
      const step = id===4 ? 38 : 71;
      for (let d=0; d<L; d+=step) {
        for (const s of [-1,1]) {
          const p = track.at(d), w = id===4 ? rnd(10,19) : rnd(28,76);
          const {x,z} = sideOf(p,rnd(132,258)*s);
          if (!reserve(x,z,w*(id===4 ? 1.34 : .82))) continue;
          frame(x,0,z,atan2(-p.tz*s,-p.tx*s));
          if (id===4) highrise(4.25,w,rnd(40,155));
          else if (id===2) mesa(4.6,w,rnd(36,107));
          else peak(4.45,w,id===0?rnd(25,69):rnd(48,128),id===3 || id===1&&rnd()<.24);
        }
      }
    }
    function surfaceDetails() {
      const isWater = id===0 || id===1;
      const colors = [
        [-0x55e6ec,-0x9dfbf9,-0x06b3c8,-0x34d8cc],
        [-0xa4efde,-0x8fddc5,-0x61b5b1,-0x58adab],
        [-0xd57a44,-0xab5537,-0xb95838,-0xdf8146],
        [-0xdbeeff,-0xe2f2ff,-0x9fbae4,-0xb3c9eb]
      ][id];
      if (id===4) return;
      for (let i=0; i<L*1.36; i++) {
        const p = track.at(rnd(0,L)), q = sideOf(p,pick([-1,1])*rnd(16,202));
        frame(q.x,-3.94+rnd(0,.02),q.z,rnd(-.21,.21));
        const w = isWater?rnd(.88,5.87):rnd(1.72,7.6), d=w*rnd(.17,.34);
        quad([-w,0,0],[.07,0,d],[w,0,.04],[.5,0,-d],pick(colors));
        if (isWater && i%3===0)
          quad([-w*.47,0,2*d],[0,0,2.35*d],[w*.53,0,2*d],[.3,0,1.65*d],pick(colors));
      }
    }
    function floaters(snow) {
      const count = Math.round(L*(snow ? 1.46 : .76));
      const pos = new Float32Array(count*3);
      for (let i=0; i<count; i++) {
        const p = track.at(rnd(0,L)), q = sideOf(p,rnd(-half-3,half+3));
        pos.set([q.x,p.y+rnd(-1,18),q.z],3*i);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      const material = new T.PointsMaterial({
        color:snow?0xffffff:0xffbbd2,size:snow?.135:.17,transparent:true,opacity:.83,depthWrite:false
      });
      const flakes = new T.Points(geometry,material);
      scene.add(flakes);
      motions.push(t=>{
        const dst = geometry.attributes.position;
        for (let i=0;i<count;i++) {
          dst.array[i*3] = pos[i*3]+.91*sin(t*.81 + i);
          dst.array[i*3+1] = pos[i*3+1]+(t*.34+i*.1667)%1*-5;
        }
        dst.needsUpdate = true;
      });
    }
    if (id===0) {
      landmark(105,1,43,23,wheel);
      landmark(122,-1,40,17,lighthouse);
      landmark(198,-1,46,16,hotel);
      landmark(176,1,66,16,hotel);
      for (const s of [-1,1]) {
        for (const d of [12,32,60,88]) {
          place(d+(s>0?4:0),s,half+6,4.6,depth=>{
            island(depth,5);
            palm(.6,0,rnd(8.6,11.9));
            if (d<60) beachFlag(-2,2,6.7,s>0?red:blue);
            else parasol(-2,1,pick(candy));
          });
        }
      }
      for (let d=20; d<L; d+=rnd(30,66)) {
        for (const s of [-1,1]) {
          const r = rnd();
          if (r<.43) place(d,s,rnd(42,102),16,hotel);
          else if (r<.82) place(d,s,rnd(42,88),9,regatta);
          else place(d,s,rnd(46,117),19,depth=>{
            island(depth,18,13,0xf9dfad);
            for (const x of [-8,-1,6]) palm(x,rnd(-5,5),rnd(8,15));
          });
        }
      }
      for (let d=5;d<L;d+=rnd(16,29)) for (const s of [-1,1]) {
        if (rnd()<.22) continue;
        place(d,s,half+rnd(5.6,11),4.8,depth=>{
          island(depth,5.6);
          if (rnd()<.71) palm(-1,0,rnd(7.3,12.5));
          else parasol(0,0,pick(candy));
          lump(2,.48,1,2.43,1.8,1.92,pick([0x45ae58,0x76bd3d,0x3faf86]));
        });
      }
    } else if (id===1) {
      landmark(107,1,45,18,pagoda);
      landmark(161,-1,51,18,pagoda);
      for (const f of [.2,.51,.79]) place(f*L,f<.5?-1:1,57,18,pagoda);
      for (const f of [.046,.26,.274,.288,.63,.895]) torii(f*L);
      for (let d=6; d<L; d+=rnd(11,18)) for (const s of [-1,1]) {
        place(d,s,half+rnd(8.4,13),5.56,depth=>{
          island(depth,6.46);
          blossom(0,0,rnd(7,13));
          lump(1.81,.44,2.85,2.5,1.76,2.1,pick([0x95ba51,0x6c9166,0xe17696]));
        });
        if (rnd()<.37) place(d+2,s,half+2.5,.73,depth=>{
          tower(0,-depth,0,.44,.27,depth+4.9,tile,6);
          beam([-.2,4.93,-.25],[.2,4.93,1.2],.17,lacquer);
          lantern(.14,3,1);
        });
      }
      floaters(false);
    } else if (id===2) {
      landmark(88,1,36,10,windPump);
      landmark(121,-1,39,21,depth=>mesa(depth,20,63));
      for (const f of [.032,.26,.56,.84]) {
        pennants(f*L);
        pennants(f*L+17);
      }
      for (let d=18; d<L; d+=rnd(39,76)) for (const s of [-1,1]) {
        const w = rnd(12,27);
        if (rnd()<.12) place(d,s,half+17,10,windPump);
        else place(d,s,half+w+rnd(6,31),w,depth=>mesa(depth,w,depth+rnd(14,71)));
      }
      for (let d=8;d<L;d+=rnd(12,24)) for (const s of [-1,1]) {
        place(d,s,half+rnd(5.8,13),4.9,depth=>{
          island(depth,5.6);
          if (rnd()<.71) cactus(-1.3,0,rnd(3.45,7.3));
          lump(1.64,.3,0,2.64,rnd(2,4.6),2.49,pick([0xc25a32,0xd76b3a,0x943831]));
          lump(.4,.35,2.55,1.5,1.25,1.28,0xf49548);
        });
      }
    } else if (id===3) {
      for (const d of [58,.41*L,.77*L]) lift(d);
      landmark(86,1,31,13,chalet);
      landmark(101,-1,37,13,chalet);
      for (let d=15;d<L;d+=rnd(60,143)) place(d,pick([-1,1]),rnd(38,71),13,chalet);
      for (let d=4;d<L;d+=rnd(11,21)) for (const s of [-1,1]) {
        place(d,s,half+rnd(7.3,19),6,depth=>{
          island(depth,8);
          pine(-2.8,1,rnd(6,12));
          pine(2,-1,rnd(10,17));
          lump(1,.38,3.4,4.79,2,3.25,0xffffff);
        });
      }
      floaters(true);
    } else {
      landmark(133,1,51,19,needle);
      landmark(190,-1,61,19,needle);
      for (const f of [.03,.34,.59,.92]) for (let i=0;i<4;i++) halo(f*L+i*11,i%2?neon[0]:neon[2]);
      for (const f of [.05,.29,.54,.78]) airship(f*L,f<.4?neon[0]:neon[2]);
      for (let d=12;d<L;d+=rnd(16,33)) for (const s of [-1,1]) {
        const w = rnd(6,15);
        place(d,s,half+w+rnd(7,53),w*1.3,depth=>highrise(depth,w,rnd(19,98)));
      }
    }
    if (id===0 || id===2 || id===3) {
      for (let d=125;d<L;d+=rnd(258,450)) {
        const p = track.at(d), {x,z} = sideOf(p,d===125?-18:rnd(-94,94));
        balloon(x,p.y+rnd(38,61),z,rnd(5.6,10),pick(candy));
      }
    }
    farScenery();
    surfaceDetails();
    for (const [solidBatch,litBatch] of batches.values()) {
      if (solidBatch.v.length) scene.add(bake(solidBatch,paint));
      if (litBatch.v.length) scene.add(bake(litBatch,light));
    }
    batches.clear();
    const update = time => motions.forEach(fn=>fn(time));
    update(0);
    return update;
  };
})();
