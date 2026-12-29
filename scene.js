// Vitrine de collection : cinq cases éclairées, une par catégorie, chacune ouvre sa page.
// Sert aussi à produire les images des pages de Réalisations.
(() => {
  const box = document.getElementById('scene');
  if (!window.THREE || !box) return;
  const T = THREE, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  T.ColorManagement.enabled = true;
  let gl;
  try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); } catch { return; }
  gl.outputEncoding = T.sRGBEncoding;
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.05;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  box.prepend(gl.domElement);

  const cases = [...box.querySelectorAll('.case')], glass = cases.map(c => c.querySelector('.glass'));
  const A = 1.25, B = 1, D = 2.3, EYE = 5.4; // demi-largeur, demi-hauteur, profondeur d'une case, distance de l'œil

  // Reflets de studio
  const studio = new T.Scene();
  studio.background = new T.Color(0x0c1022);
  [[0, 6, 0, 7, 7, 1.6], [-7, 2, 3, 3, 6, 2], [7, 2, 2, 2, 6, 1.3], [0, 2, 8, 7, 1.5, .8]].forEach(([x, y, z, w, h, p]) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(p, p, p), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  });
  const env = new T.PMREMGenerator(gl).fromScene(studio, .03).texture;

  // ---- outils
  const mat = (color, roughness = .4, metalness = 0, o = {}) => new T[o.clearcoat ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color, roughness, metalness, envMapIntensity: .7, ...o });
  const flat = (o) => new T.MeshBasicMaterial({ toneMapped: false, ...o });
  const add = (g, geo, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o;
  };
  const group = (g, x = 0, y = 0, z = 0) => { const o = new T.Group(); o.position.set(x, y, z); g.add(o); return o; };
  const rshape = (w, h, r) => {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  };
  const slab = (w, h, d, r, b = .02) => {
    const g = new T.ExtrudeGeometry(rshape(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 });
    g.translate(0, 0, -d / 2 + b); return g;
  };
  const tex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  };
  const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };
  const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const lathe = (pts, n = 32) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
  // Membre galbé entre deux points
  const limb = (g, a, b, r1, r2, m, bulge = 0) => {
    const p = V(...a), q = V(...b), d = q.clone().sub(p), L = d.length(), pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([r1 + (r2 - r1) * t + bulge * Math.sin(Math.PI * Math.pow(t, .75)), t * L]); }
    const o = add(g, lathe(pts, 18), m); o.position.copy(p); o.quaternion.setFromUnitVectors(UP, d.normalize());
    add(g, new T.SphereGeometry(r1, 18, 12), m, ...a); add(g, new T.SphereGeometry(r2, 18, 12), m, ...b);
  };
  const halo = (color, w, h, o = .5) => new T.Mesh(new T.PlaneGeometry(w, h), flat({
    color, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending,
    map: tex(128, 128, (c, n) => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, n, n); })
  }));

  // ---- une case : fond, sol brillant, côtés, bandeau lumineux, socle
  const rooms = [];
  const room = (wall, accent, plinth = .62) => {
    const s = new T.Scene(); s.environment = env;
    const back = tex(256, 256, (c, w, h) => {
      const col = new T.Color(wall), css = k => '#' + col.clone().multiplyScalar(k).getHexString();
      const g = c.createRadialGradient(w / 2, h * .42, 10, w / 2, h * .5, w * .75); g.addColorStop(0, css(1.5)); g.addColorStop(.5, css(.8)); g.addColorStop(1, css(.28));
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    const put = (w, h, m, x, y, z, rx, ry) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true; s.add(o); return o; };
    put(2 * A, 2 * B, new T.MeshStandardMaterial({ map: back, emissiveMap: back, emissive: 0xffffff, emissiveIntensity: .55, roughness: .9, envMapIntensity: .15 }), 0, 0, -D, 0, 0);
    const sideM = new T.MeshStandardMaterial({ color: wall, roughness: .95, envMapIntensity: .12 }); sideM.color.multiplyScalar(.5);
    put(D, 2 * B, sideM, -A, 0, -D / 2, 0, Math.PI / 2); put(D, 2 * B, sideM, A, 0, -D / 2, 0, -Math.PI / 2);
    const floorM = mat(wall, .4, .1, { clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .25 }); floorM.color.multiplyScalar(.55);
    put(2 * A, D, floorM, 0, -B, -D / 2, -Math.PI / 2, 0);
    put(2 * A, D, sideM, 0, B, -D / 2, Math.PI / 2, 0).receiveShadow = false;
    const led = new T.Mesh(new T.BoxGeometry(2 * A - .3, .025, .05), flat({ color: 0xffffff })); led.position.set(0, B - .03, -.5); s.add(led);
    [-1, 1].forEach(k => { const l = new T.Mesh(new T.BoxGeometry(.018, 2 * B, .018), flat({ color: accent })); l.position.set(k * (A - .012), 0, -D + .02); s.add(l); });
    const key = new T.SpotLight(0xfff1de, 2.4, 0, .62, .7); key.position.set(-1.1, 3.4, 2); key.target.position.set(0, -.55, -1.15);
    key.castShadow = true; key.shadow.mapSize.set(innerWidth < 700 ? 512 : 1024, innerWidth < 700 ? 512 : 1024); key.shadow.radius = 5; key.shadow.bias = -.0005; key.shadow.normalBias = .02; key.shadow.camera.near = 1; key.shadow.camera.far = 8;
    const rim = new T.PointLight(accent, .4, 3.2); rim.position.set(.15, .35, -1.75);
    const fill = new T.PointLight(0xbfd0ff, .5, 6); fill.position.set(.6, .2, 1.4);
    s.add(key, key.target, rim, fill);
    const o = group(s, 0, -B, -1.12);
    if (plinth) {
      add(o, new T.CylinderGeometry(plinth, plinth + .03, .14, 72), mat(0xeef1fb, .3, .05, { clearcoat: .7 }), 0, .07);
      const ring = new T.Mesh(new T.TorusGeometry(plinth + .012, .01, 10, 100), flat({ color: accent })); ring.rotation.x = Math.PI / 2; ring.position.y = .135; o.add(ring);
      o.userData.top = .14;
    }
    const r = { s, o, key, rim, h: 0, t: 0, tick: () => {} }; rooms.push(r); return r;
  };

  // ---- statue neutre : un guerrier à capuche, épée levée
  const hero = m => {
    const g = new T.Group();
    limb(g, [-.07, .56, 0], [-.21, .33, .15], .078, .058, m.cloth, .016); limb(g, [-.21, .33, .15], [-.27, .05, .07], .056, .04, m.metal, .016);
    limb(g, [.09, .56, 0], [.23, .32, .03], .078, .058, m.cloth, .016); limb(g, [.23, .32, .03], [.33, .05, -.13], .056, .04, m.metal, .016);
    [[-.28, .03, .11, .25], [.35, .03, -.1, -.5]].forEach(([x, y, z, r]) => { const f = add(g, new T.SphereGeometry(.062, 20, 12), m.metal, x, y, z); f.scale.set(.8, .6, 1.7); f.rotation.y = -r; });
    const torso = add(g, lathe([[.001, .5], [.115, .52], [.118, .58], [.098, .66], [.12, .76], [.155, .87], [.15, .94], [.09, .99], [.05, 1.03], [.001, 1.04]], 36), m.body); torso.scale.set(1.12, 1, .78); torso.rotation.z = -.03;
    const plate = add(g, new T.SphereGeometry(.15, 28, 18, 0, Math.PI, .5, 1.5), m.metal, .01, .85, .015); plate.scale.set(1.08, 1, .82);
    const skirt = add(g, lathe([[.112, .6], [.135, .54], [.17, .44], [.21, .34], [.2, .335], [.12, .53]], 36), m.cloth); skirt.scale.set(1.15, 1, .95);
    const belt = add(g, new T.TorusGeometry(.12, .02, 10, 40), m.gold, 0, .585); belt.rotation.x = Math.PI / 2; belt.scale.set(1.12, .82, 1);
    [[-.18, .945, 0], [.2, .95, 0]].forEach(p => { const s = add(g, new T.SphereGeometry(.082, 24, 14, 0, 7, 0, 1.75), m.metal, ...p); s.rotation.z = p[0] < 0 ? .55 : -.55; const e = add(g, new T.TorusGeometry(.079, .01, 8, 30), m.gold, ...p); e.rotation.set(Math.PI / 2, p[0] < 0 ? .55 : -.55, 0); });
    limb(g, [-.19, .92, 0], [-.33, .72, -.04], .054, .044, m.cloth, .012); limb(g, [-.33, .72, -.04], [-.25, .56, .13], .046, .034, m.metal, .012);
    add(g, new T.SphereGeometry(.048, 18, 12), m.dark, -.235, .535, .155);
    limb(g, [.21, .93, 0], [.37, 1.02, .08], .054, .044, m.cloth, .012); limb(g, [.37, 1.02, .08], [.33, 1.24, .15], .046, .034, m.metal, .012);
    const sw = group(g, .325, 1.275, .16); sw.rotation.set(.1, .5, .32);
    add(sw, new T.SphereGeometry(.05, 18, 12), m.dark); add(sw, new T.CylinderGeometry(.015, .015, .22, 12), m.dark, 0, -.02);
    add(sw, new T.SphereGeometry(.026, 14, 10), m.gold, 0, -.14); add(sw, slab(.24, .035, .045, .012, .008), m.gold, 0, .1);
    const bl = new T.Shape(); bl.moveTo(-.034, 0); bl.lineTo(-.03, .6); bl.lineTo(0, .72); bl.lineTo(.03, .6); bl.lineTo(.034, 0);
    const blade = new T.ExtrudeGeometry(bl, { depth: .006, bevelSize: .006, bevelThickness: .008, bevelSegments: 2 }); add(sw, blade, m.blade, 0, .115, -.003);
    // tête et capuche
    const hd = group(g, .03, 1.1, .03); hd.rotation.set(.12, .12, 0);
    const face = add(hd, new T.SphereGeometry(.082, 24, 18), m.dark, 0, 0, .012); face.scale.set(.92, 1.08, 1);
    [-1, 1].forEach(k => { const e = new T.Mesh(new T.SphereGeometry(.0115, 10, 8), m.eye); e.scale.set(1.5, .6, .6); e.position.set(k * .03, .012, .09); hd.add(e); });
    const hood = add(hd, new T.SphereGeometry(.112, 36, 26, Math.PI * .5 + .82, Math.PI * 2 - 1.64, 0, 2.5), m.cape); hood.scale.set(.98, 1.16, 1.12);
    const tip = add(hd, new T.ConeGeometry(.07, .17, 20), m.cape, 0, .075, -.095); tip.rotation.x = -1.05;
    const scarf = add(g, new T.TorusGeometry(.085, .038, 12, 36), m.cape, .015, 1.0, .01); scarf.rotation.x = Math.PI / 2 - .12; scarf.scale.set(1.15, .95, .8);
    // cape au vent
    const cg = new T.PlaneGeometry(1, 1, 26, 26), p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + .5, v = .5 - p.getY(i);
      p.setXYZ(i, -.17 + .37 * u + (u - .5) * v * .42 - .34 * v * v, .97 - .8 * v + .12 * v * v * (1 - u), -.1 - .3 * v - .05 * Math.sin(u * 11 + v * 4) * (v + .15) - .06 * Math.sin(v * 6));
    }
    cg.computeVertexNormals(); add(g, cg, m.cape);
    return g;
  };

  // ---- 1. Collaborations : une platine vinyle, la pochette, et quatre figurines qui tournent dessus
  {
    const r = room(0x1a2f6e, 0xff9a4a, 0), o = r.o;
    const deck = group(o, .06, 0, .12);
    const top = add(deck, slab(1.62, 1.16, .17, .09, .02), mat(0xf3ede2, .35, .02, { clearcoat: .7 }), 0, .14); top.rotation.x = -Math.PI / 2;
    [[-.68, .44], [.68, .44], [-.68, -.44], [.68, -.44]].forEach(([x, z]) => add(deck, new T.CylinderGeometry(.06, .07, .06, 24), mat(0x15171f, .5), x, .03, z));
    add(deck, new T.CylinderGeometry(.535, .535, .035, 80), mat(0xb9c0cf, .25, .9), -.2, .24);
    const spin = group(deck, -.2, .262, 0);
    add(spin, new T.CylinderGeometry(.51, .51, .018, 90), mat(0x0b0c11, .25, .2, { clearcoat: 1 }));
    for (let q = .2; q < .5; q += .034) { const t = add(spin, new T.TorusGeometry(q, .0028, 6, 90), mat(0x3a3f50, .3, .6), 0, .0095); t.rotation.x = Math.PI / 2; }
    add(spin, new T.CylinderGeometry(.16, .16, .022, 48), mat(0xff7a2f, .5), 0, .001);
    add(spin, new T.CylinderGeometry(.012, .012, .08, 12), mat(0xdfe5f5, .2, .9), 0, .04);
    // bras de lecture
    const arm = group(deck, .56, .225, -.34);
    add(arm, new T.CylinderGeometry(.1, .11, .06, 36), mat(0x15171f, .35, .4), 0, .03); add(arm, new T.CylinderGeometry(.045, .045, .14, 24), mat(0xc9d0e0, .22, .9), 0, .1);
    const tube = new T.CatmullRomCurve3([V(0, .15, -.1), V(0, .15, .1), V(.01, .15, .46), V(-.06, .12, .62)]); add(arm, new T.TubeGeometry(tube, 40, .013, 10), mat(0xdfe5f5, .18, .95));
    add(arm, new T.CylinderGeometry(.04, .04, .09, 24), mat(0x15171f, .3, .5), 0, .15, -.13).rotation.x = Math.PI / 2;
    const hs = add(arm, slab(.06, .13, .035, .01, .006), mat(0xff7a2f, .4), -.075, .11, .67); hs.rotation.set(-Math.PI / 2, 0, -.5);
    [0, .13].forEach(x => add(deck, new T.CylinderGeometry(.035, .035, .03, 24), mat(0xff7a2f, .35), .5 + x, .235, .44));
    deck.scale.setScalar(1.12);
    // figurines « art toy »
    [0x3d6bff, 0xf4f6fb, 0xffb400, 0x2b3040].forEach((col, i) => {
      const a = i * Math.PI / 2 + .6, f = group(spin, Math.sin(a) * .335, .012, Math.cos(a) * .335); f.rotation.y = a; f.scale.setScalar(1.02);
      const m = mat(col, .28, .02, { clearcoat: 1, clearcoatRoughness: .12 }), k = mat(i === 3 ? 0xff7a2f : 0x15171f, .35, .1, { clearcoat: .6 });
      [-1, 1].forEach(s => {
        const leg = add(f, new T.CapsuleGeometry(.042, .05, 6, 16), m, s * .05, .066); leg.scale.z = 1.15;
        const ar = add(f, new T.CapsuleGeometry(.03, .085, 6, 16), m, s * .115, .205, .01); ar.rotation.z = s * .42;
        add(f, new T.SphereGeometry(.034, 16, 12), m, s * .062, .485, 0);
      });
      add(f, lathe([[.001, .1], [.075, .105], [.095, .14], [.092, .2], [.066, .27], [.03, .3], [.001, .305]], 28), m);
      const hd = add(f, new T.SphereGeometry(.128, 32, 24), m, 0, .385, 0); hd.scale.set(1.06, .92, .98);
      if (i === 0) { const c = add(f, new T.SphereGeometry(.134, 32, 16, 0, 7, 0, 1.35), k, 0, .392); c.scale.set(1.06, .95, 1); const v = add(f, new T.CylinderGeometry(.09, .09, .014, 30), k, 0, .42, .1); v.scale.z = .9; }
      if (i === 1 || i === 3) { const b = add(f, new T.TorusGeometry(.135, .013, 10, 40, Math.PI), k, 0, .395); [-1, 1].forEach(s => { const e = add(f, new T.CylinderGeometry(.046, .046, .035, 24), k, s * .14, .385); e.rotation.z = Math.PI / 2; }); b.scale.set(1.04, .98, 1); }
      if (i === 2) { const b = add(f, new T.TorusGeometry(.124, .02, 10, 40), k, 0, .42); b.rotation.x = Math.PI / 2 - .12; }
    });
    // pochette
    const cover = tex(512, 512, (c, w) => {
      const g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, '#ff6a24'); g.addColorStop(1, '#ffb45e'); c.fillStyle = g; c.fillRect(0, 0, w, w);
      ['#ffe3bd', '#ffd09a', '#ffbd78'].reverse().forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(300, 210, 150 - i * 34, 0, 7); c.fill(); });
      c.fillStyle = '#b83a12'; c.beginPath(); c.moveTo(0, 512); c.lineTo(0, 350); c.lineTo(150, 240); c.lineTo(290, 390); c.lineTo(390, 310); c.lineTo(512, 420); c.lineTo(512, 512); c.fill();
      c.fillStyle = '#5c1b0c'; c.beginPath(); c.moveTo(0, 512); c.lineTo(0, 450); c.lineTo(220, 380); c.lineTo(512, 490); c.lineTo(512, 512); c.fill();
    });
    const sl = group(o, -.42, .66, -.74); sl.scale.setScalar(1.08); sl.rotation.set(-.13, .2, 0);
    add(sl, new T.BoxGeometry(1.2, 1.2, .045), [0, 0, 0, 0, 1, 0].map(f => f ? new T.MeshStandardMaterial({ map: cover, roughness: .5, envMapIntensity: .4 }) : mat(0xe9692a, .6)));
    const d2 = add(sl, new T.CylinderGeometry(.56, .56, .02, 80), mat(0x0b0c11, .25, .2, { clearcoat: 1 }), .42, 0, -.035); d2.rotation.x = Math.PI / 2;
    r.t = 0; r.tick = (dt, t) => { spin.rotation.y -= dt * (.00035 + r.h * .0016); };
  }

  // ---- 2. Sorties produits : le dévoilement d'une statue derrière un rideau
  {
    const r = room(0x13265e, 0xffc15a, .56), o = r.o;
    const st = group(o, 0, .14, 0);
    const rock = mat(0x59617a, .9, 0, { flatShading: true });
    [[0, .07, 0, .36, .42], [-.2, .05, .12, .2, .5], [.22, .06, -.08, .22, .55], [.12, .04, .2, .15, .5]].forEach(([x, y, z, s, k], i) => { const q = add(st, new T.IcosahedronGeometry(s, 1), rock, x, y - .02, z); q.scale.y = k; q.rotation.set(i, i * 2, 0); });
    const h = hero({
      body: mat(0xe8ebf5, .35, .1, { clearcoat: .5 }), cloth: mat(0x27315a, .6), metal: mat(0xd5dbea, .22, .75), gold: mat(0xffb834, .25, .85),
      dark: mat(0x0d1020, .5), eye: flat({ color: 0xbfe0ff }), blade: mat(0xf2f6ff, .12, .9), cape: mat(0x2f5cf0, .5, 0, { side: T.DoubleSide, clearcoat: .2 })
    });
    h.scale.setScalar(.8); h.position.set(-.02, .12, 0); st.add(h);
    // souffle d'énergie autour de la statue
    const pts = []; for (let i = 0; i <= 90; i++) { const q = i / 90, a = q * Math.PI * 3.3; pts.push(V(Math.cos(a) * (.5 - q * .2), .1 + q * 1.02, Math.sin(a) * (.42 - q * .16))); }
    const sg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 220, .02, 8), sp = sg.attributes.position, path = new T.CatmullRomCurve3(pts);
    for (let i = 0; i <= 220; i++) { const c = path.getPointAt(i / 220), k = Math.sin(Math.PI * i / 220); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; sp.setXYZ(n, c.x + (sp.getX(n) - c.x) * k, c.y + (sp.getY(n) - c.y) * k * 2.2, c.z + (sp.getZ(n) - c.z) * k); } }
    const swirl = new T.Mesh(sg, flat({ color: 0x7fb0ff, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); st.add(swirl);
    // faisceau
    const cone = new T.Mesh(new T.CylinderGeometry(.16, .62, 1.86, 48, 1, true), flat({ color: 0xffe2b0, transparent: true, opacity: .07, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); cone.position.y = 1.07; o.add(cone);
    const back = halo(0xffc98a, 2, 1.9, .3); back.position.set(0, .95, -1.05); o.add(back);
    // rideaux
    const velvet = new T.MeshStandardMaterial({ color: 0x0f2690, roughness: .85, side: T.DoubleSide, envMapIntensity: .2 });
    const drape = side => {
      const g = new T.PlaneGeometry(1, 2 * B, 90, 36), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + .5, y = p.getY(i), pinch = 1 - .42 * Math.exp(-Math.pow((y + .22) / .34, 2));
        p.setXYZ(i, side * -u * pinch, y, .055 * Math.sin(u * 30 + Math.sin(y * 2) * .5) * (.55 + .45 * pinch) + .05 * u);
      }
      g.computeVertexNormals();
      const c = add(r.s, g, velvet, side * A, 0, -.52);
      const tie = add(r.s, new T.TorusGeometry(.07, .022, 10, 30), mat(0xffb834, .3, .8), side * (A - .13), -.22, -.46); tie.scale.set(2.3, .6, 1.2);
      return { c, tie, side };
    };
    const dr = [drape(-1), drape(1)];
    const vg = new T.PlaneGeometry(2 * A, .34, 140, 10), vp = vg.attributes.position;
    for (let i = 0; i < vp.count; i++) { const x = vp.getX(i), v = .5 - vp.getY(i) / .34; vp.setXYZ(i, x, B - v * (.17 + .06 * Math.abs(Math.sin(x * Math.PI / (A / 2)))), .04 * Math.sin(x * 26)); }
    vg.computeVertexNormals(); add(r.s, vg, velvet, 0, 0, -.44);
    r.tick = (dt, t) => {
      const w = .74 - r.h * .24;
      dr.forEach(d => { d.c.scale.x = w; d.tie.position.x = d.side * (A - .27 * w - .02); d.tie.scale.x = 3.3 * w + .3; });
      h.rotation.y = Math.sin(t / 2600) * .22 + r.t; swirl.rotation.y = t / 1500; swirl.material.opacity = .34 + r.h * .4; cone.material.opacity = .06 + r.h * .07;
      r.t += ((r.h > .5 ? Math.sin(t / 900) * .3 : 0) - r.t) * .04;
    };
  }

  // ---- 3. Moselle TV : micro de studio, enseigne EN DIRECT et niveaux du son
  {
    const r = room(0x172c66, 0xff8a3a, .5), o = r.o;
    const sign = group(o, 0, 1.5, -.82);
    add(sign, slab(1.42, .46, .13, .09, .02), mat(0x0c0f1a, .35, .4));
    const face = tex(1024, 320, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff5a2a'); g.addColorStop(1, '#e8330c'); rr(c, 0, 0, w, h, 60, g); c.fillStyle = '#fff'; c.font = '800 148px Sora, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EN DIRECT', w / 2 + 44, h / 2 + 8); c.beginPath(); c.arc(92, h / 2, 34, 0, 7); c.fill(); });
    const lit = new T.Mesh(new T.PlaneGeometry(1.3, .36), flat({ map: face, transparent: true })); lit.position.z = .068; sign.add(lit);
    const glow = halo(0xff5a24, 2.5, 1.5, .45); glow.position.set(0, 1.5, -1.0); o.add(glow);
    const red = new T.PointLight(0xff6a30, .9, 3); red.position.set(0, .45, -1.5); r.s.add(red);
    const bars = []; for (let i = 0; i < 17; i++) { const m = flat({ color: new T.Color(0xff8a3a).lerp(new T.Color(0x7fa6ff), Math.abs(i - 8) / 8) }), b = new T.Mesh(new T.BoxGeometry(.065, 1, .03), m); b.position.set((i - 8) * .135, .62, -1.08); o.add(b); bars.push(b); }
    const mic = group(o, 0, .14, .06); mic.rotation.y = -.42;
    const chrome = mat(0xe6eaf4, .14, 1, { envMapIntensity: 1.5 }), dark = mat(0x0f121c, .6, .3);
    add(mic, lathe([[.001, 0], [.3, 0], [.31, .02], [.29, .05], [.1, .08], [.05, .12], [.001, .12]], 60), chrome);
    add(mic, new T.CylinderGeometry(.028, .028, .3, 20), chrome, 0, .24); add(mic, new T.SphereGeometry(.05, 24, 16), chrome, 0, .4);
    const hd = group(mic, 0, .84, 0); hd.rotation.x = -.16;
    const yoke = add(hd, new T.TorusGeometry(.37, .02, 12, 50, Math.PI), chrome, 0, -.06); yoke.rotation.z = Math.PI;
    [-1, 1].forEach(s => { const k = add(hd, new T.CylinderGeometry(.045, .045, .07, 24), chrome, s * .36, -.05); k.rotation.z = Math.PI / 2; });
    const core = add(hd, new T.CapsuleGeometry(.27, .24, 14, 40), dark); core.scale.z = .82;
    const prof = y => { const e = Math.abs(y) - .12; return e < 0 ? .276 : Math.sqrt(Math.max(0, .276 * .276 - e * e)); };
    for (let y = -.32; y <= .33; y += .064) { const q = prof(y); if (q < .06) continue; const t = add(hd, new T.TorusGeometry(q, .0125, 10, 60), chrome, 0, y); t.rotation.x = Math.PI / 2; t.scale.y = .82; }
    [0, .5, -.5].forEach(a => { const c = []; for (let i = 0; i <= 40; i++) { const y = -.39 + i * .78 / 40, q = prof(y) + .008; c.push(V(Math.sin(a) * q, y, Math.cos(a) * q * .82)); } add(hd, new T.TubeGeometry(new T.CatmullRomCurve3(c), 60, a ? .012 : .024, 10), chrome); });
    const band = add(hd, new T.TorusGeometry(.284, .03, 12, 60), mat(0xff7a2f, .3, .3, { clearcoat: .8 }), 0, 0); band.rotation.x = Math.PI / 2; band.scale.set(1, .83, 1.1);
    r.tick = (dt, t) => {
      bars.forEach((b, i) => { const k = .5 + .5 * Math.sin(t / (210 + i * 13) + i * 1.7) * Math.sin(t / 530 + i * .6); b.scale.y = .1 + k * (.34 + r.h * .4) * (1 - Math.abs(i - 8) / 14); });
      mic.rotation.y = -.42 + Math.sin(t / 2400) * .14 + r.h * .3; const p = .86 + .14 * Math.sin(t / 420); lit.material.opacity = .82 + .18 * p; glow.material.opacity = .32 * p + r.h * .25; red.intensity = .7 * p + r.h * .6;
    };
  }

  // ---- 4. Maquette du site : l'ordinateur projette la figurine choisie à l'écran
  {
    const r = room(0x123050, 0x6fd3ff, 0), o = r.o;
    const alu = mat(0xc9d0de, .28, .85), lap = group(o, 0, .06, .02); lap.scale.setScalar(1.1);
    const base = add(lap, slab(1.7, 1.08, .06, .08, .015), alu); base.rotation.x = -Math.PI / 2;
    const keys = tex(512, 320, (c, w, h) => { c.fillStyle = '#aab3c6'; c.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) rr(c, 12 + x * 38, 10 + y * 36, 32, 30, 5, '#141a2c'); rr(c, 156, 200, 200, 108, 10, '#98a2b8'); });
    const kb = add(lap, new T.PlaneGeometry(1.46, .88), new T.MeshStandardMaterial({ map: keys, roughness: .5 }), 0, .032, .01); kb.rotation.x = -Math.PI / 2; kb.castShadow = false;
    const lid = group(lap, 0, .03, -.52); lid.rotation.x = -.2; add(lid, slab(1.7, 1.12, .05, .08, .012), alu, 0, .56);
    const man = (c, x, y, k, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y - 34 * k, 15 * k, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 15 * k, y - 14 * k); c.lineTo(x + 15 * k, y - 14 * k); c.lineTo(x + 27 * k, y + 40 * k); c.lineTo(x - 27 * k, y + 40 * k); c.fill(); };
    const site = tex(1024, 640, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0d1c46'); g.addColorStop(1, '#0a1024'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      rr(c, 40, 30, 130, 26, 13, '#fff'); [640, 750, 860].forEach(x => rr(c, x, 34, 84, 18, 9, '#4a5678'));
      for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { const X = 40 + x * 160, Y = 96 + y * 176, on = x === 3 && y === 1; rr(c, X, Y, 144, 160, 20, on ? '#3d6bff' : '#1a2750'); man(c, X + 72, Y + 84, 1.25, on ? '#fff' : ['#ff9a4a', '#a9c1ff', '#ffd27a', '#6fd3ff'][(x + y * 2) % 4]); }
      c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.roundRect ? c.roundRect(514, 266, 156, 172, 24) : c.rect(514, 266, 156, 172); c.stroke();
    });
    const scr = new T.Mesh(new T.PlaneGeometry(1.6, 1.02), flat({ map: site })); scr.position.set(0, .56, .027); lid.add(scr);
    const ice = o => flat({ color: 0x8fe0ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, ...o });
    const g1 = ice({ opacity: .2 }), g2 = ice({ opacity: .32 }), g3 = ice({ opacity: .95 }), holo = group(lap, 0, .1, .1);
    const fig = hero({ body: g1, cloth: g1, metal: g2, gold: g2, dark: g1, eye: g3, blade: g2, cape: ice({ opacity: .2 }) }); fig.scale.setScalar(.72); holo.add(fig);
    fig.traverse(m => { m.castShadow = m.receiveShadow = false; });
    const veil = new T.Mesh(new T.CylinderGeometry(.46, .3, 1.2, 60, 1, true), ice({ opacity: .1 })); veil.position.y = .56; holo.add(veil);
    const rings = [.3, .37, .44].map((q, i) => { const t = new T.Mesh(new T.TorusGeometry(q, .006, 8, 80), ice({ opacity: .9 - i * .25 })); t.rotation.x = Math.PI / 2; t.position.y = -.02 + i * .012; holo.add(t); return t; });
    const scan = new T.Mesh(new T.TorusGeometry(.4, .007, 8, 80), ice({ opacity: .9 })); scan.rotation.x = Math.PI / 2; holo.add(scan);
    const cy = new T.PointLight(0x6fd3ff, 1.1, 2.4); cy.position.set(0, -.55, -.7); r.s.add(cy);
    r.tick = (dt, t) => {
      fig.rotation.y += dt * (.0004 + r.h * .0014); const k = (t / 2600) % 1; scan.position.y = k * 1.12; scan.scale.setScalar(.78 + k * .36); scan.material.opacity = .8 * Math.sin(Math.PI * k);
      g1.opacity = .19 + r.h * .12 + .03 * Math.sin(t / 130); cy.intensity = 1 + r.h * .9; rings.forEach((q, i) => q.scale.setScalar(1 + .03 * Math.sin(t / 500 + i)));
    };
  }

  // ---- 5. Projets indépendants : une carte dépliée, ses repères, et une manette
  {
    const r = room(0x14365a, 0x5fe0a0, 0), o = r.o;
    const land = [[180, 200], [300, 110], [470, 130], [560, 80], [730, 120], [860, 220], [830, 330], [900, 440], [780, 540], [610, 500], [500, 560], [330, 520], [250, 420], [130, 350]];
    const chart = tex(1024, 640, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1a4fc4'); g.addColorStop(1, '#0f3596'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const shore = k => { c.beginPath(); land.forEach(([x, y], i) => { const n = land[(i + 1) % land.length], f = (a, m) => m + (a - m) * k, X = f(x, 512), Y = f(y, 320), nx = f(n[0], 512), ny = f(n[1], 320); if (!i) c.moveTo((X + f(land[land.length - 1][0], 512)) / 2, (Y + f(land[land.length - 1][1], 320)) / 2); c.quadraticCurveTo(X, Y, (X + nx) / 2, (Y + ny) / 2); }); c.closePath(); };
      shore(1.16); c.fillStyle = '#2f6fe0'; c.fill(); shore(1); c.fillStyle = '#f2c37a'; c.fill(); shore(.88); c.fillStyle = '#3fa56c'; c.fill();
      c.fillStyle = '#237a4b'; [[330, 230, 62], [410, 270, 44], [700, 420, 58], [640, 455, 38]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); });
      c.fillStyle = '#2f6fe0'; c.beginPath(); c.ellipse(560, 240, 70, 34, .3, 0, 7); c.fill();
      c.lineCap = 'round'; c.strokeStyle = '#fff'; c.lineWidth = 15; c.beginPath(); c.moveTo(250, 330); c.bezierCurveTo(400, 420, 480, 330, 560, 380); c.bezierCurveTo(660, 440, 720, 280, 800, 260); c.stroke();
      c.strokeStyle = '#ff5a14'; c.lineWidth = 15; c.setLineDash([2, 27]); c.beginPath(); c.moveTo(300, 455); c.bezierCurveTo(420, 520, 520, 440, 520, 330); c.bezierCurveTo(520, 180, 640, 150, 740, 190); c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40);
    });
    // la carte, pliée en accordéon, posée debout au fond
    const W = 1.98, H = 1.24, flatMap = new T.PlaneGeometry(W, H, 6, 1), fp = flatMap.attributes.position;
    for (let i = 0; i < fp.count; i++) fp.setZ(i, (i % 7) % 2 ? .1 : 0);
    const mg = flatMap.toNonIndexed(); mg.computeVertexNormals();
    const map = group(o, 0, .74, -.62); map.rotation.x = -.16;
    add(map, mg, new T.MeshStandardMaterial({ map: chart, roughness: .7, side: T.DoubleSide, envMapIntensity: .35, emissive: 0xffffff, emissiveMap: chart, emissiveIntensity: .1 }));
    // repères
    const pinG = lathe([[.001, 0], [.02, .05], [.075, .17], [.115, .27], [.125, .34], [.11, .41], [.07, .46], [.001, .48]], 40);
    const pins = [[-.4, -.2, .85, 0x1f4fff], [.46, .24, 1.12, 0xff4a0c]].map(([x, y, k, col]) => {
      const g = group(map, x, y, .15); g.scale.setScalar(k); add(g, pinG, mat(col, .4, 0, { clearcoat: .6, envMapIntensity: .35 }));
      const e = add(g, new T.SphereGeometry(.056, 24, 16), mat(0xffffff, .3), 0, .335, .1); e.scale.z = .6; e.castShadow = false; g.userData.y = y; return g;
    });
    // manette
    const pad = group(o, -.02, .36, .32), sh = new T.Shape();
    sh.moveTo(-.28, .27); sh.lineTo(.28, .27);
    sh.bezierCurveTo(.5, .29, .55, .14, .6, -.06); sh.bezierCurveTo(.68, -.34, .64, -.44, .53, -.44); sh.bezierCurveTo(.41, -.44, .36, -.19, .23, -.16);
    sh.lineTo(-.23, -.16); sh.bezierCurveTo(-.36, -.19, -.41, -.44, -.53, -.44); sh.bezierCurveTo(-.64, -.44, -.68, -.34, -.6, -.06); sh.bezierCurveTo(-.55, .14, -.5, .29, -.28, .27);
    const shell = new T.ExtrudeGeometry(sh, { depth: .07, bevelSize: .055, bevelThickness: .065, bevelSegments: 8, curveSegments: 20 }); shell.translate(0, 0, -.035);
    add(pad, shell, mat(0xdfe3ee, .35, .02, { clearcoat: .7 }));
    const ink = mat(0x141a2c, .4, .1, { clearcoat: .5 }), F = .1;
    add(pad, slab(.34, .19, .03, .035, .008), ink, 0, .17, F + .004);
    [-1, 1].forEach(k => {
      const base = add(pad, new T.CylinderGeometry(.105, .11, .03, 36), ink, k * .2, -.07, F + .01); base.rotation.x = Math.PI / 2;
      const cap = add(pad, new T.CylinderGeometry(.078, .062, .075, 32), mat(0x2b3350, .45, .1, { clearcoat: .4 }), k * .2, -.07, F + .055); cap.rotation.x = Math.PI / 2;
      const sho = add(pad, slab(.26, .1, .1, .035, .015), ink, k * .4, .28, -.03); sho.rotation.z = -k * .1;
    });
    [[.17, .055], [.055, .17]].forEach(([w, h]) => add(pad, slab(w, h, .035, .012, .006), ink, -.41, .1, F + .014));
    [[0, .075, 0xffa000], [.075, 0, 0xff4a0c], [0, -.075, 0x1f4fff], [-.075, 0, 0x12a05e]].forEach(([x, y, col]) => { const b = add(pad, new T.CylinderGeometry(.034, .034, .035, 24), mat(col, .3, 0, { clearcoat: 1 }), .41 + x, .1 + y, F + .014); b.rotation.x = Math.PI / 2; });
    r.tick = (dt, t) => {
      pins.forEach((g, i) => { g.position.y = g.userData.y + Math.abs(Math.sin(t / 620 + i * 1.3)) * (.03 + r.h * .09); });
      pad.rotation.set(-.62 + r.h * .16, Math.sin(t / 2300) * .16 + r.h * .22, Math.sin(t / 1900) * .035); pad.position.y = .4 + .025 * Math.sin(t / 900) + r.h * .05;
    };
  }

  // ---- caméra « fenêtre » : la façade de la case reste fixe, l'intérieur bouge en profondeur
  const cam = new T.PerspectiveCamera(30, A, .1, 30);
  const look = (x, y) => {
    const n = .5, k = n / EYE;
    cam.position.set(x, y, EYE);
    cam.projectionMatrix.makePerspective((-A - x) * k, (A - x) * k, (B - y) * k, (-B - y) * k, n, 20);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };
  let mx = 0, my = 0, cx = 0, cy = 0, visible = true, raf = 0, last = 0, shot = false, rects = [], hot = -1, ratio = Math.min(devicePixelRatio, 1.75), slow = 0, turn = 0, per = 2;
  const size = () => {
    const b = box.getBoundingClientRect();
    if (!b.width || !b.height) return false;
    gl.setPixelRatio(ratio); gl.setSize(b.width, b.height, false);
    rects = glass.map(e => { const q = e.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height, H: b.height }; });
    const R = 20; // le verre suit l'arrondi des cases
    gl.domElement.style.clipPath = `path("${rects.map(q => `M${q.x} ${q.y + q.h}V${q.y + R}Q${q.x} ${q.y} ${q.x + R} ${q.y}H${q.x + q.w - R}Q${q.x + q.w} ${q.y} ${q.x + q.w} ${q.y + R}V${q.y + q.h}Z`).join('')}")`;
    return true;
  };
  // Deux cases redessinées à chaque image, à tour de rôle, plus celle survolée : deux fois moins de calcul.
  const draw = (t, all) => {
    gl.setScissorTest(true);
    rooms.forEach((r, i) => {
      const q = rects[i]; if (!q || !(all || i === hot || (i - turn + rooms.length) % rooms.length < per)) return;
      gl.setViewport(q.x, q.H - q.y - q.h, q.w, q.h); gl.setScissor(q.x, q.H - q.y - q.h, q.w, q.h);
      const sway = still ? 0 : Math.sin(t / 2800 + i * 1.4) * .22;
      look(cx * 1.5 + sway, .42 - cy * .7); gl.render(r.s, cam);
    });
    gl.setScissorTest(false); turn = (turn + per) % rooms.length;
  };
  const step = (dt, t) => rooms.forEach((r, i) => { r.h += ((i === hot ? 1 : 0) - r.h) * (1 - Math.exp(-dt / 180)); r.key.intensity = 2.3 + r.h * 1.1; r.tick(dt, t); });
  const frame = t => {
    raf = 0;
    if (!visible || document.hidden || !box.clientWidth) { last = 0; return; }
    const raw = t - (last || t), dt = Math.min(60, raw), k = 1 - Math.exp(-dt / 240); last = t;
    cx += (mx - cx) * k; cy += (my - cy) * k;
    step(dt, t); draw(t);
    // Appareil lent : on allège l'image plutôt que de saccader.
    slow = raw > 34 ? slow + 1 : Math.max(0, slow - 1); if (slow > 30 && (ratio > 1 || per > 1)) { if (ratio > 1) { ratio = 1; if (size()) draw(t, true); } else per = 1; slow = 0; }
    if (!still) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

  // Images des pages de Réalisations, prises avec les mêmes cases.
  const shots = () => {
    if (shot) return; shot = true;
    gl.setPixelRatio(1); gl.setSize(1000, 800, false); gl.setViewport(0, 0, 1000, 800);
    document.querySelectorAll('.pic img').forEach(im => { look(.7, .5); gl.render(rooms[+im.dataset.i].s, cam); im.src = gl.domElement.toDataURL('image/jpeg', .92); });
    if (size()) { draw(last || 900, true); wake(); }
  };
  step(16, 900);
  if (size()) { draw(900, true); box.classList.add('on'); wake(); }
  const need = () => { if (document.querySelector('.view:not([hidden]) .pic')) setTimeout(shots, 30); };
  addEventListener('hashchange', need); need();

  new ResizeObserver(() => { if (size()) { box.classList.add('on'); draw(last || 900, true); wake(); } }).observe(box);
  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }).observe(box);
  document.addEventListener('visibilitychange', wake);
  cases.forEach((c, i) => {
    ['pointerenter', 'focus'].forEach(e => c.addEventListener(e, () => { hot = i; wake(); }));
    ['pointerleave', 'blur'].forEach(e => c.addEventListener(e, () => { if (hot === i) hot = -1; wake(); }));
  });
  if (!still) box.closest('.hero').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  });
})();
