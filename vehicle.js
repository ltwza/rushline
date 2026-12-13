// RUSHLINE / 07. The body, lamps, helmet, wheels and exhausts are independent
// batches so the moving pieces don't require a draw call for every detail.
(function () {
  'use strict';
  window.makeKart = function makeKart(T, colorHex = 0x00d8ec, index = 0) {
    const kart = new T.Group(), frame = new T.Group(), head = new T.Group();
    kart.add(frame);
    frame.add(head);
    kart.name = 'Rushline ' + (index + 7);
    const paint = new T.Color(colorHex), tone = f => paint.clone().multiplyScalar(f);
    const blue = tone(.48), edge = paint.clone().lerp(new T.Color(0xffffff), .32);
    const ink = 0x101c37, carbon = 0x111527, black = 0x060918, rubber = 0x1c2130;
    const steel = 0x47546f, chrome = 0xbccfe1, white = 0xf7fcff, yellow = 0xffc020;
    const ice = 0x91faff, red = 0xff284f, pi = Math.PI;
    const detail = index === 0 ? 1 : .5;
    const enamel = new T.MeshPhongMaterial({
      vertexColors: true, specular: 0x556886, shininess: 36, side: T.DoubleSide
    });
    const unlit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const p = a => V(...a);
    const rgb = new T.Color();
    let main, lights, side = 1;
    function batch() { return { positions: [], normals: [], colors: [] }; }
    function begin() { main = batch(); lights = batch(); }
    function build(parent, buffer, material) {
      if (!buffer.positions.length) return;
      const geom = new T.BufferGeometry();
      for (const [name, values] of [['position', buffer.positions], ['normal', buffer.normals], ['color', buffer.colors]]) {
        geom.setAttribute(name, new T.Float32BufferAttribute(values, 3));
      }
      const mesh = new T.Mesh(geom, material);
      parent.add(mesh);
      return mesh;
    }
    function finish(parent) { build(parent, main, enamel); build(parent, lights, unlit); }
    function vertex(buf, pos, normal, c) {
      buf.positions.push(side * pos[0], pos[1], pos[2]);
      // Geometry is mirrored directly, including winding. DoubleSide accounts
      // for the winding reversal in the fragment shader.
      buf.normals.push(normal.x, side * normal.y, side * normal.z);
      rgb.set(c);
      buf.colors.push(rgb.r, rgb.g, rgb.b);
    }
    function face(points, color, buf = main) {
      const normal = p(points[1]).sub(p(points[0])).cross(p(points[2]).sub(p(points[0]))).normalize();
      for (let i = 1; i + 1 < points.length; ++i) {
        for (const j of [0, i, i + 1]) vertex(buf, points[j], normal, color);
      }
    }
    function plate(points, delta, color, rim = color) {
      const back = points.map(a => a.map((x, i) => x + delta[i]));
      face(points, color);
      face(back, rim);
      points.forEach((a, i) => {
        const j = (i + 1) % points.length;
        face([a, points[j], back[j], back[i]], rim);
      });
    }
    // Cross sections run from nose to tail. Each row holds Z, X, half-width,
    // lower and upper heights, and the chamfer at each of the four corners.
    function loft(rows, top, flank, lower = carbon, bevel = flank, ends = flank) {
      const sections = rows.map(([z, x, w, lo, hi, radius = .06]) => {
        const b = Math.min(radius, w * .65, (hi - lo) * .45);
        return [[x-w+b,hi,z],[x+w-b,hi,z],[x+w,hi-b,z],[x+w,lo+b,z],
          [x+w-b,lo,z],[x-w+b,lo,z],[x-w,lo+b,z],[x-w,hi-b,z]];
      });
      const cols = [top, bevel, flank, lower, lower, lower, flank, bevel];
      face(sections[0], ends);
      for (let j = 1; j < sections.length; ++j) {
        const a = sections[j-1], b = sections[j];
        cols.forEach((c, i) => {
          const k = (i+1) % 8;
          face([a[i], a[k], b[k], b[i]], c);
        });
      }
      face(sections[sections.length-1], ends);
    }
    function primitive(g, c, buf = main) {
      const { position, normal } = g.attributes;
      for (let i = 0; i < (g.index ? g.index.count : position.count); ++i) {
        const n = g.index ? g.index.getX(i) : i;
        vertex(buf, [position.getX(n),position.getY(n),position.getZ(n)], V().fromBufferAttribute(normal,n), c);
      }
      g.dispose();
    }
    function rod(a, b, r, c, segments = 8, end = r, buf = main) {
      const dir = p(b).sub(p(a)), mid = p(a).lerp(p(b), .5);
      if (index) segments = Math.max(4,Math.round(segments*.6));
      const g = new T.CylinderGeometry(end, r, dir.length(), segments);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0), dir.normalize()));
      primitive(g.translate(...mid.toArray()), c, buf);
    }
    function ellipsoid(pos, scale, c, slices = 12) {
      const n = Math.ceil(slices * detail);
      primitive(new T.SphereGeometry(1, n, Math.max(6, n / 2)).scale(...scale).translate(...pos), c);
    }
    function both(fn) { for (side of [1,-1]) fn(); side = 1; }
    function ring(center, axis, rows, n, buf = main) {
      function at([d,r], angle) {
        const u = r * Math.cos(angle), v = r * Math.sin(angle);
        const offset = axis === 'x' ? [d, u, v] : [u, v, d];
        return center.map((c,k) => c + offset[k]);
      }
      for (let j = 0; j + 1 < rows.length; ++j) {
        const a = rows[j], b = rows[j+1];
        for (let i = 0; i < n; ++i) {
          const t = 2*pi*i/n, u = 2*pi*(i+1)/n;
          face([at(a,t),at(a,u),at(b,u),at(b,t)], a[2], buf);
        }
      }
    }
    // Small vector decals, projected directly onto individual body panels.
    const glyphs = {
      R:'1110/1001/1110/1010/1001', U:'1001/1001/1001/1001/1111',
      S:'1111/1000/1111/0001/1111', H:'1001/1001/1111/1001/1001',
      L:'1000/1000/1000/1000/1111', I:'11/11/11/11/11',
      N:'10001/11001/10101/10011/10001', E:'1111/1000/1110/1000/1111'
    };
    function decal(word, xy, c, buf = main) {
      let left = 0;
      for (const letter of word) {
        const rows = glyphs[letter].split('/');
        rows.forEach((line, j) => {
          const pt = (i, k) => xy(left + i - .26*k, k);
          for (const m of line.matchAll(/1+/g)) {
            const x = m.index, y = x + m[0].length;
            face([pt(x,j),pt(y,j),pt(y,j+1.03),pt(x,j+1.03)], c, buf);
          }
        });
        left += rows[0].length + 1;
      }
    }

    begin();
    // Main tub, cockpit and the rising spine behind the driver.
    loft([[-2.12,0,.35,.21,.39],[-1.35,0,.59,.16,.54],[-.7,0,.76,.14,.58],
      [.61,0,.77,.14,.62],[1.47,0,.72,.16,.79],[1.94,0,.71,.17,.65]], ink, carbon, black, steel);
    loft([[-.68,0,.51,.5,.68],[-.21,0,.61,.5,.71],[.52,0,.58,.5,.79],[.89,0,.5,.5,1.04]],
      black, ink, carbon, rubber);
    loft([[.52,0,.37,.54,1.04],[.78,0,.52,.5,1.12],[1.43,0,.53,.48,1.02],[1.81,0,.43,.64,.96]], paint, blue, ink, edge);
    loft([[.41,0,.38,.55,1.05],[.57,0,.42,.58,1.14],[.73,0,.37,.59,1.02]], ink, black);
    // Front splitter, nose, inset air intake, and luminous headlight blades.
    loft([[-2.245,0,.57,.17,.24],[-2.12,0,1.16,.16,.26],[-1.88,0,1.24,.15,.26],[-1.7,0,.97,.19,.28]],
      steel, carbon, black);
    loft([[-2.18,0,.38,.26,.5],[-2.04,0,.68,.24,.58],[-1.63,0,.61,.28,.67],
      [-.85,0,.53,.35,.82],[-.55,0,.6,.39,.81],[-.37,0,.49,.54,.7]], paint, blue, ink, edge);
    face([[-.32,.29,-2.183],[.32,.29,-2.183],[.245,.442,-2.183],[-.245,.442,-2.183]], black);
    for (let i=-2; i<=2; i++) {
      face([[i*.1-.016,.31,-2.186],[i*.1+.016,.31,-2.186],[i*.1+.016,.409,-2.186],[i*.1-.016,.409,-2.186]], steel);
    }
    const hood = [[-2.182,.504,.11],[-2.04,.584,.166],[-1.63,.674,.196],[-.85,.824,.24],[-.55,.814,.24]];
    for (let i=1; i<hood.length; i++) {
      const [z,y,w] = hood[i-1], [z1,y1,w1] = hood[i];
      face([[-w,y,z],[w,y,z],[w1,y1,z1],[-w1,y1,z1]], ink);
      both(() => face([[w+.024,y,z],[w+.067,y,z],[w1+.067,y1,z1],[w1+.024,y1,z1]], yellow));
    }
    if (!index) {
      const number = pts => face(pts.map(([x,y]) => {
        const z = -1.062-y*.09;
        return [(4-x+.26*y)*.038,.831+(z+.85)*.15/.78,z];
      }),white);
      number([[.62,0],[3.4,0],[4,.63],[4,1],[0,1],[0,.63]]);
      number([[0,.87],[1.16,.87],[1.16,4.15],[0,4.15]]);
      number([[2.84,.87],[4,.87],[4,4.15],[2.84,4.15]]);
      number([[0,4],[4,4],[4,4.37],[3.4,5],[.62,5],[0,4.37]]);
      number([[4.77,0],[8.89,0],[8.89,1.03],[4.77,1.03]]);
      number([[7.56,1],[8.89,1],[6.772,5],[5.339,5]]);
    }
    both(() => {
      loft([[-2.12,.623,.206,.25,.483],[-2.018,.782,.37,.24,.59],
        [-1.842,.827,.39,.22,.614],[-1.69,.678,.218,.27,.544]], paint, blue, ink, edge);
      // Coplanar front quarter panels support the stacked running lights.
      const fascia = (points,d=0) => points.map(([x,y]) => [x,y,-2.198+.121*(x-.34)-d]);
      plate(fascia([[.344,.251],[.414,.495],[1.157,.636],[1.181,.317],[1.117,.241]]),
        [0,0,.219],paint,blue);
      face(fascia([[.375,.262],[.438,.477],[1.145,.601],[1.133,.339],[1.05,.272]],.003),ink);
      face(fascia([[.415,.273],[.732,.352],[1.12,.388],[1.09,.324],[1.021,.277]],.006),black);
      face(fascia([[.461,.464],[1.113,.574],[1.05,.46],[.666,.398]],.008),ice,lights);
      face(fascia([[.483,.466],[1.09,.565],[.984,.508],[.581,.443]],.012),white,lights);
      face(fascia([[.667,.361],[1.038,.421],[.976,.382],[.741,.343]],.011),0x53bfff,lights);
      face(fascia([[.662,.265],[1.054,.278],[1.145,.319],[1.123,.259],[.716,.239]],.008),yellow);
      plate([[1.182,.211,-2.109],[1.223,.19,-1.794],[1.226,.574,-1.821],[1.174,.629,-2.087]],[-.047,0,0],paint,blue);
      face([[1.19,.593,-2.077],[1.231,.541,-1.825],[1.232,.474,-1.825],[1.203,.514,-2.04]],ink);
      // Swept side intakes and carbon side skirts.
      loft([[-.937,.636,.08,.208,.481],[-.71,.729,.356,.21,.734],[-.41,.826,.38,.195,.806],
        [.479,.849,.342,.207,.867],[.92,.652,.096,.31,.79]], paint, blue, ink, edge);
      loft([[-.794,.763,.264,.121,.21],[-.63,.822,.398,.109,.25],[.653,.817,.397,.127,.247],
        [.811,.703,.208,.19,.265]], carbon, ink, black, steel);
      face([[1.216,.236,-.614],[1.219,.288,-.474],[1.215,.292,.453],[1.214,.225,.634]], yellow);
      plate([[1.211,.713,-.447],[1.201,.767,.468],[1.213,.351,.25],[1.219,.32,-.349]],
        [-.08,0,0], ink, black);
      face([[1.22,.398,-.33],[1.225,.329,-.206],[1.217,.68,.079],[1.216,.675,-.05]], edge);
      face([[1.222,.507,-.354],[1.221,.451,-.342],[1.218,.676,-.106],[1.218,.677,-.186]], yellow);
      for (let j=0;j<3;j++) {
        const z = .024+j*.124;
        face([[1.221,.4,z],[1.222,.402,z+.044],[1.218,.69,z+.174],[1.218,.691,z+.101]], steel);
      }
      for (let j=0;j<3;j++) {
        const z = -.35+j*.159, y = .819+j*.011;
        face([[.739,y,z],[1.069,y,z-.017],[1.044,y+.006,z+.062],[.746,y+.006,z+.082]], ink);
      }
      loft([[-.761,.496,.081,.567,.746],[-.409,.526,.109,.597,.81],[.545,.54,.106,.54,.87],
        [.87,.492,.11,.65,1.01]], white, paint, blue, chrome);
      // Rear cowling, upturned tail and integrated V-shaped brake lights.
      loft([[.632,.626,.084,.525,.87],[1.17,.632,.13,.55,1.107],[1.682,.804,.37,.47,1.036],
        [1.884,.834,.294,.484,.962]], paint, blue, carbon, edge);
      plate([[.122,.942,1.86],[.97,1.01,1.904],[1.158,.95,1.849],[1.067,.693,1.896],[.61,.694,1.951]],
        [0,0,-.128],ink,blue);
      face([[.197,.916,1.898],[.961,.971,1.927],[1.118,.925,1.886],[.92,.841,1.957],[.505,.814,1.958]], red, lights);
      face([[.382,.905,1.93],[.94,.94,1.953],[1.048,.923,1.927],[.866,.903,1.967],[.531,.864,1.964]], 0xffdee1, lights);
      face([[.725,.756,1.966],[1.07,.847,1.919],[1.02,.78,1.947],[.852,.732,1.98]],red,lights);
      // Suspension links.
      for (const z of [-1.245,1.238]) {
        rod([.386,.28,z-.285],[.996,.43,z],.049,steel);
        rod([.392,.283,z+.24],[.996,.43,z],.047,steel);
        rod([.42,.573,z+.21],[.974,.46,z],.059,yellow);
      }
      // High rear wing perched on two swept pylons.
      plate([[.513,.821,1.217],[.513,1.25,1.65],[.513,1.256,1.895],[.513,.826,1.642]],[-.102,0,0],carbon,steel);
      plate([[1.243,1.058,1.383],[1.24,1.356,1.606],[1.245,1.385,2.032],
        [1.244,1.037,1.937]],[-.084,0,0],ink,paint);
      face([[1.249,1.077,1.414],[1.248,1.321,1.642],[1.25,1.336,1.813],[1.25,1.088,1.581]], yellow);
      // Exhausts are nested rings so they read as recessed jet nozzles.
      const center = [.452,.515,1.915];
      ring(center,'z',[[-.18,.26,carbon],[.032,.303,steel],[.092,.292,chrome],
        [.124,.257,ink],[.125,.211,black],[.054,.19]],Math.round(16*detail));
      ring(center,'z',[[.123,.216,0x1cc4ff],[.132,.18,ice],[.078,.127,0x2793e9],[.077,.036,white],[.073,0]],16*detail,lights);
    });
    loft([[1.475,0,1.035,1.146,1.244],[1.648,0,1.211,1.15,1.253],[1.93,0,1.21,1.197,1.302]],
      ink,blue,carbon,steel);
    loft([[1.916,0,1.204,1.246,1.304],[1.966,0,1.22,1.265,1.311]],paint,blue,ink,edge);
    both(() => {
      face([[.672,1.248,1.486],[.868,1.249,1.486],[1.15,1.308,1.901],[.897,1.307,1.901]],paint);
      face([[.91,1.249,1.486],[.976,1.249,1.486],[1.21,1.301,1.81],[1.21,1.309,1.9]],yellow);
      face([[.692,1.248,1.936],[1.09,1.256,1.936],[1.082,1.212,1.936],[.734,1.211,1.936]],yellow);
    });
    if (!index) decal('RUSHLINE',(u,v) => {
      const z = 1.664+v*.036;
      return [(u-18.3)*.032,1.26+(z-1.648)*.049/.282,z];
    },white);
    loft([[1.704,0,1.062,.15,.385],[1.972,0,1.113,.158,.32],[2.093,0,.776,.21,.278]],carbon,ink,black);
    for (const x of [-.89,-.711,-.186,.186,.711,.89]) {
      plate([[x,.107,1.876],[x,.204,2.128],[x,.355,2.066],[x,.36,1.821]],[.038,0,0],ink,steel);
    }
    face([[-.136,.77,1.967],[0,.85,1.967],[.136,.77,1.967],[0,.64,1.967]],yellow,lights);
    // Driver, cuffed gloves and steering wheel.
    ellipsoid([0,.829,.099],[.359,.408,.27],ink);
    const wheel = new T.TorusGeometry(.228,.035,6,18);
    primitive(wheel.rotateX(-.45).translate(0,.873,-.375),black);
    rod([0,.752,-.54],[0,.872,-.367],.071,steel);
    rod([0,.872,-.367],[0,.896,-.329],.065,yellow);
    both(() => {
      rod([.244,.995,.054],[.374,.82,-.125],.14,paint,9,.111);
      rod([.374,.82,-.125],[.256,.899,-.321],.119,white,8,.089);
      rod([.298,.869,-.235],[.265,.899,-.291],.105,yellow);
      ellipsoid([.242,.897,-.335],[.118,.123,.109],carbon);
    });
    finish(frame);

    // Sculpted helmet. Bands share the shell's curvature, with an extra
    // thick mirrored faceplate and raised ear cups on each side.
    begin();
    head.position.set(0,1.484,.092);
    const shell = [.542,.518,.531];
    ellipsoid([0,0,0],shell,white,34);
    function surface(th, lat, scale, crown = false) {
      const a = Math.cos(lat), b = Math.sin(lat), s = Math.sin(th), c = Math.cos(th);
      const n = crown ? [b,a*c,-a*s] : [a*s,b,-a*c];
      return n.map((x,i) => x*scale*shell[i]);
    }
    function band(start,end,lo,hi,scale,c,crown=false,segments=16,steps=2,buf=main) {
      const count = Math.max(2,Math.ceil(segments*detail));
      if (index) steps = Math.max(1,Math.ceil(steps*.58));
      function point(i,j) {
        const t = start+(end-start)*i/count, h = typeof lo === 'function' ? lo(t) : lo;
        const lat = h + ((typeof hi === 'function' ? hi(t) : hi) - h)*j/steps;
        return surface(t,lat,scale,crown);
      }
      for (let i=0;i<count;i++) for(let j=0;j<steps;j++) {
        const pts = [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)];
        const dir = p(pts[1]).sub(p(pts[0])).cross(p(pts[2]).sub(p(pts[0]))).dot(p(pts[0])) < 0 ? -1:1;
        for (const k of [0,1,2,0,2,3]) vertex(buf,pts[k],p(pts[k]).normalize().multiplyScalar(dir),c);
      }
    }
    band(-pi,pi,-1.12,-.593,1.016,ink,false,34,4);
    band(-pi,pi,-.77,-.655,1.024,paint,false,34);
    band(-2.04,1.236,-.405,.405,1.018,paint,true,24,7);
    band(-2.04,1.236,-.144,.144,1.03,ink,true,24,4);
    band(-2.04,1.236,-.061,.061,1.038,yellow,true,24);
    const low = t => -.409+.172*Math.sin(t)**2;
    const high = t => .369-.129*Math.sin(t)**2;
    band(-1.484,1.484,t=>low(t)-.073,t=>high(t)+.089,1.055,ink,false,26,9);
    band(-1.448,1.448,low,high,1.068,0x081a3e,false,26,8);
    band(-1.426,1.426,t=>high(t)-.193,high,1.078,0x285698,false,26,3);
    band(-1.402,1.402,t=>high(t)-.047,high,1.089,ice,false,24,1,lights);
    band(-1.226,-.496,t=>high(t)-.136,t=>high(t)-.08,1.088,white,false,8,1,lights);
    band(.676,.894,t=>high(t)-.139,t=>high(t)-.084,1.089,white,false,4,1,lights);
    band(1.64,4.644,-.332,-.02,1.054,ink,false,26,3);
    band(1.72,4.562,-.234,-.179,1.067,paint,false,26,1,lights);
    both(() => {
      // Cyan digital eyes are part of the visor HUD.
      band(.237,.392,-.195,.078,1.087,ice,false,4,3,lights);
      band(.265,.371,-.228,.102,1.089,ice,false,3,3,lights);
      ring([.494,-.056,.015],'x',[[-.055,.191,ink],[.031,.197,steel],[.077,.162,paint],
        [.095,.127,ink],[.096,.093,yellow],[.101,.063,ink],[.102,0]],16*detail);
      plate([[.389,.124,.054],[.422,.349,.253],[.389,.306,.399],[.414,.043,.271]],
        [.085,0,0],paint,blue);
      face([[.513,.127,.111],[.511,.295,.24],[.497,.264,.311],[.514,.089,.193]],yellow);
      // Wing insignia on the rear of the pilot's helmet.
      face([[.001,-.048,.574],[.179,.029,.544],[.126,-.068,.562],[.001,-.136,.561]],white,lights);
    });
    finish(head);

    const wheels = [];
    for (const front of [true,false]) {
      const radius = front ? .41 : .464;
      const hub = new T.Group(), n = index ? 10 : 22;
      begin();
      const profile = index ? [[-.48,.7,carbon],[-.48,.882,rubber],[-.338,1,rubber],
        [.338,1,rubber],[.48,.882,carbon],[.48,.69,paint],[.5,.558,ink],[.45,0]]
        : [[-.48,.693,carbon],[-.48,.868,rubber],[-.416,.963,0x252838],
        [-.286,1,rubber],[-.189,1,black],[-.164,.972,black],[-.139,1,rubber],
        [.139,1,black],[.164,.972,black],[.189,1,rubber],[.286,1,0x252838],
        [.416,.963,rubber],[.48,.868,carbon],[.48,.704,steel],[.5,.664,chrome],
        [.513,.621,paint],[.513,.562,ink],[.45,.5,black],[.432,0]];
      ring([0,0,0],'x',profile,n);
      if (!index) rod([.417,0,0],[.449,0,0],.41,steel,14);
      for (let i=0; i<5; i++) {
        const angle = i*2*pi/5;
        const point = (r,t) => [.526,r*Math.cos(angle+t),r*Math.sin(angle+t)];
        const spoke = [point(.105,-.394),point(.565,.04),point(.581,.343),point(.198,.536)];
        if (index) face(spoke,chrome);
        else {
          plate(spoke,[-.068,0,0],chrome,ink);
          face([point(.222,.23),point(.36,.18),point(.55,.341),point(.403,.345)].map(v=>[.529,v[1],v[2]]),ink);
        }
      }
      if (!index) rod([.501,0,0],[.552,0,0],.236,ink,10);
      rod([.552,0,0],[.571,0,0],.153,yellow,6);
      if (!index) rod([.571,0,0],[.579,0,0],.071,carbon,6);
      finish(hub);
      for (const dir of [-1,1]) {
        const wheel = hub.clone();
        wheel.position.set(dir*(front ? .952 : .933),radius,front ? -1.25 : 1.242);
        wheel.scale.setScalar(radius);
        wheel.rotation.order = 'YXZ';
        kart.add(wheel);
        wheels.push({ wheel, front, dir, radius });
      }
    }
    // Soft contact shadow, with rounded corners and no texture requests.
    const size = 64, data = new Uint8Array(size*size*4);
    for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
      const d = ((x/31.5-1)**4+(y/31.5-1)**4)**.25;
      const i=4*(y*size+x);
      data[i]=data[i+1]=data[i+2]=255;
      data[i+3]=255 * Math.max(0,Math.min(1,(1-d)*3.5))**2;
    }
    const shadowMap = new T.DataTexture(data,size,size);
    shadowMap.magFilter = shadowMap.minFilter = T.LinearFilter;
    shadowMap.needsUpdate=true;
    const shadow = new T.Mesh(new T.PlaneGeometry(3.72,5.99),new T.MeshBasicMaterial({
      color:0x070b22,map:shadowMap,transparent:true,opacity:.78,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2
    }));
    shadow.rotation.x = -pi/2; shadow.position.y=.021;
    kart.add(shadow);
    kart.userData.shadow=shadow;
    begin();
    both(() => {
      ring([.452,0,0],'z',[[0,.173,0x3cbfff],[.17,.147,0x1363ac],[1,.003]],9);
      ring([.452,0,0],'z',[[0,.139,white],[.116,.101,ice],[.637,.002]],8);
      for (let i=0;i<4;i++) {
        const a=i*pi/2;
        const dot=(r,s,z)=>[.452+r*Math.cos(a+s),r*Math.sin(a+s),z];
        face([dot(.159,-.19,.026),dot(.16,.19,.026),dot(.208,0,.74)],ice);
      }
    });
    const jets = build(frame,main,new T.MeshBasicMaterial({
      vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }));
    jets.position.set(0,.515,2.022);
    jets.visible=false;
    let travel=0;
    kart.userData.update = (dt=0,speed=0,steer=0,drift=0,boost=0,time=0) => {
      travel += speed*dt;
      const wheelAngle = T.MathUtils.clamp(-.39*steer + .46*drift,-.43,.43);
      for(const { wheel,front,dir,radius } of wheels) {
        wheel.rotation.x = -dir*travel/radius;
        wheel.rotation.y = (dir<0 ? pi : 0) + (front ? wheelAngle : 0);
      }
      frame.rotation.z = .037*steer + .052*drift;
      frame.rotation.x = .019*boost;
      frame.position.y = .008*Math.sin(time*22)*Math.min(1,Math.abs(speed)*.035);
      head.rotation.y = -.26*steer -.135*drift;
      head.rotation.z = -.114*steer -.118*drift;
      head.position.y = 1.484 + .011*Math.sin(time*4.7+index);
      jets.visible = boost>.01;
      jets.scale.z = boost*(1.71+.174*Math.sin(time*47)+.23*Math.sin(time*29));
      jets.material.opacity = .77*boost;
    };
    kart.userData.update();
    return kart;
  };
})();
