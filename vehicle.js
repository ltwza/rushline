// RUSHLINE / 07. The body, lamps, helmet, wheels and exhausts are independent
// batches so the moving pieces don't require a draw call for every detail.
(function () {
  'use strict';
  window.makeKart = function makeKart(T, colorHex = 0x00d8ec, index = 0, variant = 0, driver = 0) {
    const kart = new T.Group(), frame = new T.Group(), head = new T.Group();
    kart.add(frame);
    frame.add(head);
    kart.userData.driverMount = head;
    kart.name = 'Rushline ' + (index + 7);
    const paint = new T.Color(colorHex), tone = f => paint.clone().multiplyScalar(f);
    const blue = tone(.48), edge = paint.clone().lerp(new T.Color(0xffffff), .32);
    const ink = 0x101c37, carbon = 0x111527, black = 0x060918, rubber = 0x1c2130;
    const steel = 0x47546f, chrome = 0xbccfe1, white = 0xf7fcff, yellow = 0xffc020;
    const ice = 0x91faff, red = 0xff284f, pi = Math.PI;
    const trim = [yellow, 0xffd96a, 0xc4ff46, 0xff5de7, 0xffb939, 0x19ecff][variant];
    const metal = [steel, 0x42516c, 0x274451, 0x493075, 0xaa6828, 0x224370][variant];
    const glow = [ice,0xfff3be,0xeaff89,0xffafe8,0xfff2bd,0xb7ffff][variant];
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

    if (driver === 'helmet') {
      makeHelmet();
      head.removeFromParent();
      return head;
    }
    begin();
    if (variant === 0) stockBody();
    else raceBody();

    function stockBody() {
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
    }

    // The upgraded chassis share a race cell and twin boost ports. Their
    // silhouettes, aero elements, lights and wheel designs are model-specific.
    function raceBody() {
      loft([[-1.83,0,.29,.17,.33],[-.92,0,.5,.14,.57],[-.54,0,.69,.13,.69],
        [.41,0,.71,.13,.71],[1.21,0,.66,.16,.78],[1.91,0,.698,.17,.734]],ink,carbon,black,metal);
      loft([[-.65,0,.49,.53,.78],[-.38,0,.56,.54,.746],[.48,0,.54,.55,.78],[.79,0,.47,.65,1.04]],black,ink);
      loft([[.42,0,.37,.53,1.05],[.55,0,.421,.52,1.151],[.78,0,.35,.52,1.104]],ink,black);
      loft([[.72,0,.44,.51,1.09],[1.11,0,.57,.45,1.045],[1.92,0,.62,.59,.824]],paint,blue,ink,edge);
      if (driver<0) {
        loft([[-.35,0,.324,.707,.787],[.323,0,.34,.718,.804],[.44,0,.365,.771,1.103]],rubber,black);
        both(()=>{
          loft([[.18,.3,.053,.71,.806],[.4,.318,.056,.72,1.12],[.51,.311,.057,.751,1.123]],trim,carbon,ink);
          face([[.189,.955,.34],[.289,.955,.34],[.28,1.015,.367],[.19,1.015,.367]],trim);
        });
      }
      both(()=>{
        loft([[-.82,.424,.084,.594,.717],[-.418,.541,.086,.536,.795],[.368,.529,.081,.52,.819],
          [.82,.464,.104,.618,1.056]],edge,paint,blue,paint);
        for (const z of [-1.25,1.242]) {
          rod([.333,.28,z-.264],[.97,.41,z],.045,steel);
          rod([.333,.28,z+.264],[.97,.41,z],.045,steel);
          rod([.32,.495,z+.21],[.97,.45,z],.046,trim);
        }
        for (let j=0;j<4;j++) {
          const z=1.15+j*.142, y=1.047-(z-1.11)*.273;
          face([[.047,y,z],[.409,y,z],[.41,y-.013,z+.062],[.062,y-.013,z+.062]],carbon);
        }
      });
      [null,rally,aero,prism,grandTourer,hyper][variant]();
      loft([[1.649,0,.922,.139,.297],[1.979,0,1.105,.148,.28],[2.124,0,.591,.188,.218]],ink,metal,black);
      both(()=>{
        for (const x of [.109,.732,.906]) {
          plate([[x,.116,1.764],[x,.19,2.156],[x,.312,2.063],[x,.306,1.799]],[.042,0,0],carbon,metal);
        }
        const center=[.452,.515,variant===4?1.944:1.915], n=(variant===3?8:variant===5?6:16);
        ring(center,'z',[[-.15,.265,carbon],[.028,.288,metal],[.083,.271,variant===4?trim:chrome],
          [.112,.249,ink],[.128,.201,black],[.062,.194]],n);
        ring(center,'z',[[.129,.218,trim],[.135,.189,glow],[.084,.124,0x2793e9],
          [.079,.062,white],[.077,0]],n,lights);
      });
    }

    // Raised ribbon following the crest of a changing hood profile.
    function ribbon(rows,material,buf=main){
      for(let i=1;i<rows.length;i++){
        const [z,y,x,w]=rows[i-1], [a,b,c,d]=rows[i];
        face([[x-w,y+.004,z],[x+w,y+.004,z],[c+d,b+.004,a],[c-d,b+.004,a]],material,buf);
      }
    }
    function headlamp(x,y,z,r,back=false) {
      const dir=back?1:-1, n=index?8:16;
      const surface=back?0xff1745:glow;
      const base=[x,y,z];
      ring(base,'z',[[0,r*1.12,black],[dir*.041,r*1.08,variant===4?trim:chrome],
        [dir*.062,r*.883,ink],[dir*.056,r*.81]],n);
      ring(base,'z',[[dir*.061,r*.82,surface],[dir*.064,r*.54,back?0x891326:white],[dir*.071,0]],n,lights);
    }
    // Curved wheel brows with a dark liner and pinstriped outer return.
    function arch(front, colour, stripe, length=1, rise=1) {
      const z=front?-1.25:1.242, y=front?.41:.464;
      const w=(front?.505:.528)*length, h=(front?.49:.53)*rise;
      const n=index?6:12;
      const at=(a,x,k)=>[x,y+Math.sin(a)*h*k,z+Math.cos(a)*w*k];
      const profile=[[.553,1.13,colour],[1.096,1.13,edge],[1.214,1.074,colour],[1.222,1.012,stripe],
        [1.221,.964,carbon],[1.175,.932,black],[.574,.932]];
      for(let i=0;i<n;i++){
        const a=i*pi/n,b=(i+1)*pi/n;
        for(let j=0;j+1<profile.length;j++){
          const [x,p,c]=profile[j], [u,q]=profile[j+1];
          face([at(a,x,p),at(a,u,q),at(b,u,q),at(b,x,p)],c);
        }
      }
    }
    function rally() {
      // Square rally fascia, four deep spotlights and an external bumper bar.
      loft([[-2.136,0,.953,.201,.754,.146],[-1.998,0,1.174,.168,.823,.128],
        [-1.794,0,1.19,.18,.841],[-1.638,0,.686,.2,.856],[-.648,0,.624,.28,.905],[-.477,0,.563,.46,.83]],paint,blue,ink,edge,paint);
      loft([[-2.208,0,1.021,.163,.327],[-2.089,0,1.182,.143,.361],[-1.818,0,1.158,.168,.304]],ink,carbon,black,steel,carbon);
      plate([[-.93,.394,-2.144],[-.99,.566,-2.144],[-.82,.721,-2.144],[.82,.721,-2.144],
        [.99,.566,-2.144],[.93,.394,-2.144]],[0,0,.039],ink,black);
      for(let j=0;j<4;j++){
        const y=.445+.063*j;
        face([[-.389,y,-2.148],[.389,y,-2.148],[.389,y+.023,-2.148],[-.389,y+.023,-2.148]],steel);
      }
      rod([-.448,.348,-2.235],[.448,.348,-2.235],.035,chrome);
      loft([[.63,0,.557,.324,.82],[1.195,0,.611,.37,.981],[1.748,0,1.136,.376,.946],
        [1.929,0,1.12,.427,.918]],paint,blue,ink,edge);
      loft([[1.51,0,1.087,.968,1.011],[1.855,0,1.151,1.046,1.094],[1.944,0,1.141,1.058,1.129]],ink,blue,black,steel,white);
      both(()=>{
        headlamp(.561,.551,-2.155,.123);
        headlamp(.834,.551,-2.151,.133);
        rod([.449,.347,-2.237],[.689,.289,-2.128],.034,steel);
        face([[.804,.218,-2.211],[.969,.218,-2.211],[.945,.294,-2.211],[.79,.294,-2.211]],trim,lights);
        ribbon([[-2.136,.754,.148,.099],[-1.998,.823,.148,.099],[-1.794,.841,.148,.099],
          [-1.638,.856,.148,.099],[-.648,.905,.148,.099]],white);
        arch(true,paint,white);
        arch(false,paint,white);
        loft([[-.832,.833,.208,.186,.721],[-.673,.877,.318,.186,.823],[.619,.877,.318,.186,.879],
          [.842,.793,.257,.212,.866]],paint,blue,ink,edge);
        loft([[-.818,.896,.243,.138,.257],[-.616,.871,.359,.13,.288],[.664,.871,.359,.13,.297],[.74,.878,.273,.169,.248]],rubber,carbon,black);
        face([[1.202,.326,-.581],[1.202,.326,-.327],[1.202,.772,.013],[1.202,.758,-.238]],white);
        face([[1.202,.326,-.25],[1.202,.326,-.152],[1.202,.765,.199],[1.202,.77,.112]],trim);
        for(let j=0;j<3;j++) {
          const z=.164+j*.111;
          face([[1.2,.396,z],[1.2,.396,z+.069],[1.2,.716,z+.196],[1.2,.716,z+.117]],ink);
        }
        loft([[1.534,.831,.14,.885,1.021],[1.815,.829,.143,.903,1.074]],paint,blue,carbon);
        plate([[.649,.539,1.952],[1.088,.539,1.952],[1.079,.901,1.952],[.646,.89,1.952]],[0,0,-.107],ink,metal);
        headlamp(.917,.724,1.957,.126,true);
        headlamp(.721,.763,1.957,.066,true);
      });
      loft([[-1.32,0,.194,.901,.915],[-1.061,0,.267,.881,.967],[-.8,0,.23,.87,.897]],rubber,ink,black,metal);
      face([[-.19,.921,-1.325],[.19,.921,-1.325],[.246,.96,-1.073],[-.246,.96,-1.073]],black);
    }

    // Formula car with a tapered bridge nose, slotted front wing and open
    // suspension. The cylindrical side inlets continue into air ducts aft.
    function aero(){
      loft([[-2.298,0,.114,.274,.427],[-2.139,0,.184,.282,.526],[-1.482,0,.243,.349,.673],
        [-.769,0,.382,.393,.85],[-.586,0,.516,.456,.844],[-.401,0,.541,.48,.741]],paint,blue,ink,edge);
      ribbon([[-2.298,.427,0,.051],[-2.139,.526,0,.079],[-1.482,.673,0,.116],
        [-.769,.85,0,.157],[-.586,.844,0,.186]],carbon);
      ribbon([[-2.299,.435,0,.038],[-2.139,.534,0,.036],[-1.482,.681,0,.027],[-.769,.858,0,.015]],white);
      loft([[-2.28,0,.231,.117,.188],[-2.025,0,.241,.119,.21]],rubber,carbon);
      loft([[.498,0,.178,.889,1.179],[.747,0,.283,.819,1.352],[1.247,0,.192,.784,1.109],
        [1.855,0,.122,.727,.985]],carbon,paint,black,edge);
      loft([[1.59,0,1.086,1.275,1.318],[1.894,0,1.147,1.353,1.43]],carbon,ink,black,edge,paint);
      loft([[1.932,0,1.115,1.407,1.459],[2.043,0,1.117,1.446,1.507]],paint,blue,ink);
      if(!index)decal('RUSHLINE',(u,v)=>[(u-18.3)*.036,1.346+v*.016,1.656+v*.044],white);
      both(()=>{
        plate([[.059,.216,-2.268],[1.058,.187,-2.209],[1.188,.192,-2.072],[1.188,.262,-1.763],[.187,.291,-1.854]],
          [0,-.074,0],carbon,metal);
        plate([[.227,.332,-2.046],[1.17,.258,-2.002],[1.171,.329,-1.838],[.29,.422,-1.839]],
          [0,-.051,0],paint,blue);
        plate([[1.139,.13,-2.172],[1.139,.257,-2.17],[1.139,.462,-1.916],[1.139,.47,-1.761],[1.139,.107,-1.751]],
          [.067,0,0],ink,paint);
        face([[1.209,.2,-2.149],[1.209,.216,-2.149],[1.209,.415,-1.826],[1.209,.314,-1.806]],white);
        rod([.153,.385,-2.1],[.115,.195,-2.047],.061,ink);
        rod([.297,.398,-2.027],[.966,.321,-1.995],.022,glow,6,.022,lights);
        rod([.228,.571,-1.795],[.343,.782,-.862],.026,glow,6,.014,lights);
        loft([[-.778,.787,.134,.261,.696],[-.597,.808,.343,.214,.834],[-.206,.821,.365,.172,.853],
          [.428,.75,.31,.179,.736],[1.12,.594,.133,.229,.652]],paint,blue,carbon,edge);
        ring([.826,.559,-.665],'z',[[-.126,.254,white],[-.133,.204,ink],[-.097,.152,black],[-.08,0]],12);
        loft([[-.799,.854,.157,.095,.174],[-.496,.796,.419,.089,.206],[.628,.783,.412,.103,.195],[.834,.676,.198,.112,.167]],ink,carbon,black,trim);
        plate([[1.207,.197,-.482],[1.207,.265,-.351],[1.207,.637,.419],[1.207,.697,.586],[1.207,.225,.626]],
          [-.059,0,0],ink,paint);
        face([[1.212,.228,-.209],[1.212,.513,.416],[1.212,.558,.588],[1.212,.488,.588]],white);
        rod([.485,.698,-.543],[.801,.898,-.562],.027,carbon);
        loft([[-.648,.825,.121,.839,.914],[-.521,.826,.147,.856,.947],[-.498,.824,.112,.864,.941]],paint,ink,carbon,edge,chrome);
        plate([[.278,.79,1.372],[.278,1.365,1.77],[.278,1.382,1.942],[.278,.807,1.739]],[-.071,0,0],carbon,steel);
        plate([[1.091,1.195,1.461],[1.091,1.397,1.504],[1.091,1.606,2.072],[1.091,1.011,2.067],[1.091,1.014,1.791]],
          [.098,0,0],paint,ink);
        face([[1.194,1.124,1.722],[1.194,1.43,1.712],[1.194,1.523,1.99],[1.194,1.44,1.978]],paint);
        face([[.098,.681,1.963],[.66,.764,1.963],[.661,.84,1.963],[.092,.733,1.963]],red,lights);
      });
      face([[-.08,.363,2.046],[.08,.363,2.046],[.08,.64,2.046],[-.08,.64,2.046]],red,lights);
    }

    // Blade-shaped carbon winglets with thin coloured trailing edges.
    function foil(x,y,z,dx,dy,dz,width,c,lip) {
      const a=[x,y,z],b=[x+dx,y+dy,z+dz],u=[x+dx-.035,y+dy,z+dz+width*.31],
        v=[x,y,z+width];
      plate([a,b,u,v],[0,-.079,0],c,metal);
      face([[x,y+.007,z],[x+dx,y+dy+.007,z+dz],[x+dx-.045,y+dy+.007,z+dz+width*.15],
        [x,y+.007,z+width*.12]],lip,lights);
    }
    function prism(){
      loft([[-2.29,0,.041,.198,.367],[-2.112,0,.33,.151,.525],[-1.795,0,.516,.163,.663],
        [-1.292,0,.568,.226,.702],[-.643,0,.561,.392,.874],[-.431,0,.526,.4,.757]],paint,blue,ink,edge);
      const paths=[[-2.285,.37,.01,.008],[-2.112,.525,.096,.046],[-1.795,.663,.211,.112],[-1.292,.702,.308,.135],[-.643,.874,.371,.085]];
      both(()=>{
        ribbon(paths,ink);
        ribbon(paths.map(([z,y,x,w])=>[z,y+.008,x+w*.56,w*.184]),trim,lights);
        loft([[-2.108,1.127,.068,.173,.372],[-1.999,.884,.315,.147,.568],[-1.819,.783,.447,.154,.684],
          [-1.662,.632,.122,.326,.672]],paint,blue,carbon,edge);
        const v=(pts,k=0)=>pts.map(([x,y])=>[x,y,-2.083-.199*(x-.49)-k]);
        plate(v([[.318,.174],[.51,.545],[1.192,.741],[1.24,.254],[1.106,.18]]),[0,0,.368],ink,blue);
        face(v([[.348,.177],[.5,.469],[1.157,.722],[.974,.484],[.596,.398]],.01),trim,lights);
        face(v([[.512,.466],[.697,.501],[1.097,.662],[.762,.562]],.014),white,lights);
        face(v([[.411,.178],[1.208,.372],[1.21,.285],[1.08,.172]],.012),paint);
        foil(.261,.214,-2.266,.96,.008,.059,.347,carbon,trim);
        plate([[1.213,.21,-2.16],[1.182,.756,-1.854],[1.161,1.004,-.912],[1.212,.843,-1.042],[1.229,.336,-1.825]],
          [-.073,0,0],paint,blue);
        face([[1.222,.32,-2.108],[1.192,.71,-1.844],[1.181,.939,-1.108],[1.206,.651,-1.803]],glow,lights);
        loft([[-.879,.673,.125,.19,.535],[-.675,.85,.298,.21,.783],[-.31,.877,.32,.129,.858],
          [.312,.853,.317,.217,.818],[.911,.663,.083,.367,.806]],paint,blue,ink,edge);
        plate([[1.204,.253,-.542],[1.213,.809,-.24],[1.23,.612,.656],[1.218,.216,.51]],[-.134,0,0],carbon,ink);
        for(let j=0;j<3;j++) {
          const z=-.532+j*.238, h=.74-j*.084;
          plate([[1.21,.176,z],[1.229,h,z+.269],[1.241,h+.288,z+.709],[1.247,.434,z+.442]],
            [-.075,0,0],j===1?edge:paint,blue);
          face([[1.222,.231,z+.018],[1.238,h,z+.259],[1.251,h+.294,z+.717],[1.24,h-.056,z+.288]],trim,lights);
        }
        foil(.65,.179,-.894,.581,.048,.823,.94,carbon,trim);
        loft([[.332,.683,.08,.474,.713],[1.015,.739,.267,.752,1.077],[1.767,.885,.322,.392,1.061],[2.019,.935,.13,.551,.792]],paint,blue,ink,edge);
        plate([[.704,.92,.78],[1.141,1.731,1.97],[1.139,1.04,1.81],[.89,.825,1.503]],
          [-.086,-.03,0],paint,ink);
        rod([.728,.983,.863],[1.148,1.757,2.003],.04,trim,6,.014,lights);
        foil(.147,1.014,1.354,1.119,.41,.371,.514,ink,trim);
        foil(.371,.917,1.676,.878,.201,.36,.383,paint,glow);
        plate([[.113,.819,1.969],[1.189,1.039,2.013],[1.072,.566,2.032],[.681,.353,2.022]],
          [0,0,-.14],ink,metal);
        face([[.261,.799,2.045],[1.158,1.003,2.047],[.981,.636,2.042],[.973,.883,2.042]],trim,lights);
        face([[.348,.81,2.047],[1.029,.943,2.05],[.969,.872,2.05]],white,lights);
      });
    }

    function grandTourer(){
      // Long rounded bonnet with a gilded oval grille, arched fenders, side
      // scallops and a low, integrated trailing lip in place of upright fins.
      loft([[-2.247,0,.357,.191,.541,.155],[-2.19,0,.682,.174,.631,.132],[-2.122,0,.836,.154,.678,.106],
        [-1.97,0,.976,.174,.741],[-1.682,0,.682,.213,.788],[-.743,0,.561,.289,.838],[-.506,0,.532,.343,.829]],
        paint,edge,ink,paint,carbon);
      const oval=(r,a,z)=>[r*.349*Math.cos(a),.371+r*.17*Math.sin(a),z];
      for(let i=0;i<24;i++){
        const a=i*pi/12,b=(i+1)*pi/12;
        face([[0,.371,-2.262],oval(.924,a,-2.262),oval(.924,b,-2.262)],black);
        face([oval(.917,a,-2.269),oval(1.048,a,-2.269),oval(1.048,b,-2.269),oval(.917,b,-2.269)],trim);
      }
      for(let i=-4;i<=4;i++){
        const x=i*.062,h=.151*Math.sqrt(1-(x/.328)**2);
        rod([x,.371-h,-2.272],[x,.371+h,-2.272],.009,metal,4);
      }
      loft([[-2.279,0,.439,.144,.212],[-2.208,0,1.011,.127,.181],[-1.959,0,1.185,.122,.193]],trim,metal,black);
      loft([[.672,0,.575,.36,1.027],[1.349,0,.613,.276,1.078],[1.668,0,1.012,.261,1.053],[1.836,0,1.155,.274,.962],
        [2.009,0,1.052,.383,.883]],paint,edge,carbon,paint,ink);
      loft([[1.772,0,1.061,.985,1.008],[1.908,0,1.184,.981,1.042],[2.053,0,1.092,1.018,1.083]],trim,metal,black,trim);
      ribbon([[-2.247,.541,0,.032],[-2.19,.631,0,.047],[-2.122,.678,0,.089],
        [-1.97,.741,0,.122],[-1.682,.788,0,.137],[-.743,.838,0,.105],[-.506,.829,0,.128]],carbon);
      both(()=>{
        ribbon([[-2.247,.541,.068,.011],[-2.19,.631,.092,.022],[-2.122,.678,.141,.024],
          [-1.97,.741,.172,.024],[-1.682,.788,.198,.024],[-.743,.838,.158,.026],[-.506,.829,.187,.035]],trim);
        arch(true,paint,trim,1.14,1.009);
        arch(false,paint,trim,1.14,1.055);
        loft([[-2.104,.801,.223,.209,.648,.107],[-2.071,.815,.373,.157,.732,.119],
          [-1.815,.883,.343,.175,.759],[-1.645,.815,.302,.482,.817]],paint,paint,ink,edge,paint);
        const sweep=(a,k=0)=>a.map(([x,y])=>[x,y,-2.303+.12*x-k]);
        plate(sweep([[.378,.435],[.521,.636],[.938,.715],[1.129,.639],[1.002,.423],[.61,.362]]),[0,0,.162],ink,paint);
        face(sweep([[.456,.493],[.699,.62],[1.06,.662],[.937,.558],[.618,.467]],.007),glow,lights);
        face(sweep([[.546,.446],[.797,.507],[.982,.51],[.859,.448],[.632,.411]],.007),white,lights);
        face(sweep([[.452,.354],[.919,.339],[1.148,.406],[1.046,.244],[.591,.218]],.008),carbon);
        rod([.524,.345,-2.241],[.983,.322,-2.188],.016,trim);
        loft([[-.877,.692,.168,.213,.593],[-.619,.853,.344,.167,.814],[-.205,.832,.363,.132,.79],
          [.216,.828,.349,.134,.831],[.606,.854,.348,.146,.91],[.892,.732,.244,.358,.957]],paint,paint,carbon,edge);
        loft([[-.753,.911,.226,.139,.191],[-.578,.878,.341,.106,.188],[.588,.894,.318,.12,.201],
          [.748,.813,.208,.154,.262]],trim,metal,carbon,trim);
        const points=[[-.563,.738],[-.125,.694],[.566,.805],[.423,.4],[.241,.258],[-.174,.31],[-.519,.545]];
        plate(points.map(([z,y])=>[1.208,y,z]),[-.094,0,0],trim,metal);
        face(points.map(([z,y])=>[1.218,.53+(y-.53)*.837,z*.881]),ink);
        for(let i=0;i<3;i++){
          const z=-.22+.146*i;
          face([[1.226,.433,z],[1.226,.425,z+.061],[1.226,.647,z+.162],[1.226,.636,z+.134]],trim);
        }
        rod([.571,.764,-.53],[.822,.946,-.635],.03,trim);
        ellipsoid([.863,.941,-.638],[.134,.065,.109],paint);
        headlamp(.849,.665,2.01,.151,true);
        headlamp(.589,.761,2.01,.088,true);
        rod([.033,.838,2.018],[.971,.831,2.018],.017,trim);
      });
    }

    function hyper(){
      // Split nose, floating canards, layered light blades and a delta tail.
      loft([[-2.33,0,.076,.139,.362],[-2.077,0,.417,.124,.526],[-1.656,0,.591,.181,.648],
        [-1.317,0,.537,.199,.766],[-.683,0,.603,.274,.895],[-.418,0,.522,.465,.802]],paint,blue,carbon,edge);
      ribbon([[-2.33,.362,0,.026],[-2.077,.526,0,.037],[-1.656,.648,0,.041],
        [-1.317,.766,0,.068],[-.683,.895,0,.107]],trim,lights);
      both(()=>{
        ribbon([[-2.077,.526,.118,.006],[-1.656,.648,.238,.073],[-1.317,.766,.31,.099],[-.683,.895,.407,.105]],metal);
        ribbon([[-2.077,.532,.118,.006],[-1.656,.656,.164,.013],[-1.317,.774,.21,.021],[-.683,.903,.306,.024]],glow,lights);
        loft([[-2.211,.884,.06,.171,.324],[-2.114,.801,.379,.138,.524],[-1.838,.827,.417,.126,.732],
          [-1.584,.705,.123,.283,.702]],paint,blue,carbon,metal);
        const slash=(pts,k=0)=>pts.map(([x,y])=>[x,y,-2.249-.034*x-k]);
        plate(slash([[.169,.192],[.349,.548],[1.215,.754],[1.176,.241],[.99,.14]]),[0,0,.414],ink,paint);
        face(slash([[.219,.212],[.403,.473],[1.211,.729],[.953,.434],[.494,.293]],.015),metal);
        face(slash([[.27,.251],[.479,.447],[1.144,.695],[.879,.513],[.605,.353]],.022),trim,lights);
        face(slash([[.421,.386],[.623,.483],[1.15,.704],[.775,.48]],.031),white,lights);
        for(let i=0;i<3;i++){
          const x=.648+.123*i;
          face(slash([[x,.218],[x+.075,.234],[x+.219,.379+i*.084],[x+.141,.357+i*.07]],.038),ice,lights);
        }
        foil(.201,.14,-2.314,1.056,.052,-.013,.474,carbon,trim);
        foil(.442,.309,-2.163,.866,.169,-.036,.268,paint,glow);
        arch(true,paint,trim,1.017,.979);
        arch(false,paint,trim,1.13,1.029);
        plate([[.656,.767,-1.669],[1.036,1.112,-1.169],[1.153,.887,-.696],[.897,.698,-.531]],[-.017,-.087,.061],paint,metal);
        rod([.662,.789,-1.677],[1.045,1.133,-1.169],.023,trim,5,.01,lights);
        loft([[-.856,.785,.093,.238,.524],[-.629,.833,.337,.138,.657],[-.168,.825,.367,.145,.954],
          [.463,.883,.314,.242,1.043],[1.06,.652,.199,.762,.923]],paint,blue,carbon,metal);
        loft([[-.787,.885,.265,.125,.212],[-.528,.826,.392,.106,.22],[.671,.821,.421,.118,.281],
          [.913,.832,.204,.226,.343]],metal,carbon,black,trim);
        plate([[1.207,.231,-.522],[1.207,.614,-.526],[1.227,.994,.526],[1.231,.288,.649]],[-.111,0,0],black,ink);
        for(let i=0;i<3;i++){
          const z=-.438+.215*i;
          plate([[1.24,.296,z],[1.24,.507+i*.05,z+.092],[1.241,.672+i*.111,z+.472],[1.241,.458,z+.269]],
            [-.101,0,0],i===2?trim:metal,carbon);
          rod([1.25,.302,z],[1.251,.682+i*.111,z+.475],.023,trim,5,.007,lights);
        }
        rod([1.231,.221,-.616],[1.258,.274,.682],.026,trim,6,.018,lights);
        loft([[.583,.668,.136,.63,.975],[1.382,.743,.301,.805,1.13],[1.827,.826,.389,.317,1.039],
          [2.053,.896,.264,.268,.881]],paint,blue,carbon,metal);
        foil(.112,.994,1.109,1.127,.492,.787,.852,paint,trim);
        foil(.386,.831,1.433,.926,.283,.383,.531,metal,glow);
        plate([[.813,.924,.764],[1.136,1.481,1.711],[1.207,1.701,2.1],[1.123,.871,1.907]],
          [-.077,0,0],paint,metal);
        rod([.823,.938,.773],[1.226,1.727,2.113],.036,ice,6,.014,lights);
        const port=[.926,.564,2.043];
        ring(port,'z',[[-.015,.228,metal],[.07,.213,chrome],[.099,.199,ink],[.078,.163,black],[.076,0]],10);
        ring(port,'z',[[.105,.179,trim],[.107,.145,glow],[.107,.128]],10,lights);
        face([[.142,.794,2.081],[1.167,.937,2.081],[.986,.826,2.08],[.678,.771,2.08]],trim,lights);
        face([[.127,.764,2.084],[.695,.714,2.084],[.569,.752,2.084]],red,lights);
      });
    }
    // Driver, cuffed gloves and steering wheel.
    if (driver >= 0) ellipsoid([0,.829,.099],[.359,.408,.27],ink);
    const wheel = new T.TorusGeometry(.228,.035,6,18);
    primitive(wheel.rotateX(-.45).translate(0,.873,-.375),black);
    rod([0,.752,-.54],[0,.872,-.367],.071,steel);
    rod([0,.872,-.367],[0,.896,-.329],.065,yellow);
    if (driver >= 0) both(() => {
      const sleeve=[paint,0x14a7dc,0xff6ca6,0x865bff,0xffcb4e][driver];
      rod([.244,.995,.054],[.374,.82,-.125],.14,sleeve,9,.111);
      rod([.374,.82,-.125],[.256,.899,-.321],.119,white,8,.089);
      rod([.298,.869,-.235],[.265,.899,-.291],.105,yellow);
      ellipsoid([.242,.897,-.335],[.118,.123,.109],carbon);
    });
    finish(frame);

    // Sculpted helmet. Bands share the shell's curvature, with an extra
    // thick mirrored faceplate and raised ear cups on each side.
    head.position.set(0,1.484,.092);
    if (driver === 0) makeHelmet();
    function makeHelmet() {
    begin();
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
      // Standing pilots get a separate, animated display in pilots.js.
      if(driver!=='helmet'){
        band(.237,.392,-.195,.078,1.087,ice,false,4,3,lights);
        band(.265,.371,-.228,.102,1.089,ice,false,3,3,lights);
      }
      ring([.494,-.056,.015],'x',[[-.055,.191,ink],[.031,.197,steel],[.077,.162,paint],
        [.095,.127,ink],[.096,.093,yellow],[.101,.063,ink],[.102,0]],16*detail);
      plate([[.389,.124,.054],[.422,.349,.253],[.389,.306,.399],[.414,.043,.271]],
        [.085,0,0],paint,blue);
      face([[.513,.127,.111],[.511,.295,.24],[.497,.264,.311],[.514,.089,.193]],yellow);
      // Wing insignia on the rear of the pilot's helmet.
      face([[.001,-.048,.574],[.179,.029,.544],[.126,-.068,.562],[.001,-.136,.561]],white,lights);
    });
    finish(head);
    }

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
      if (variant) {
        const accent=variant===1?white:trim;
        ring([0,0,0],'x',[[.521,.692,accent],[.522,.63]],n,
          variant===3||variant===5?lights:main);
      }
      if (!index) rod([.417,0,0],[.449,0,0],.41,steel,14);
      const spokes = [5,8,6,3,10,5][variant];
      for (let i=0; i<spokes; i++) {
        const angle = i*2*pi/spokes;
        const point = (r,t) => [.526,r*Math.cos(angle+t),r*Math.sin(angle+t)];
        const spoke = variant===0 ? [point(.105,-.394),point(.565,.04),point(.581,.343),point(.198,.536)] :
          [point(.105,-.27),point(.582,.103),point(.594,.103+(variant===3?.621:1.46/spokes)),point(.178,.286)];
        const finishColour=variant===4?trim:variant===2?steel:variant===5?metal:chrome;
        if (index) face(spoke,finishColour);
        else {
          plate(spoke,[-.068,0,0],finishColour,ink);
          if (variant===0) face([point(.222,.23),point(.36,.18),point(.55,.341),point(.403,.345)].map(v=>[.529,v[1],v[2]]),ink);
          if ([2,3,5].includes(variant)) face([point(.182,.091),point(.564,.104),
            point(.578,.187),point(.268,.164)].map(v=>[.531,v[1],v[2]]),trim,lights);
        }
      }
      if (!index) rod([.501,0,0],[.552,0,0],.236,ink,10);
      rod([.552,0,0],[.571,0,0],.153,trim,6);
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
