// Vitrine 3D de l'accueil : quatre socles sur un plateau tournant.
// Sert aussi à produire les images des projets de la page Réalisations.
(() => {
  const box = document.getElementById('scene');
  if (!window.THREE || !box) { if (box) box.hidden = true; return; }
  const T = THREE, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  T.ColorManagement.enabled = true;
  let gl;
  try { gl = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { box.hidden = true; return; }
  gl.outputEncoding = T.sRGBEncoding;
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = .95;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  box.append(gl.domElement);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(32, 1, .1, 60);

  // Reflets de studio : quelques panneaux lumineux autour des objets.
  const studio = new T.Scene();
  studio.background = new T.Color(0x141a30);
  [[0, 6, 0, 7, 7, 1.5], [-7, 2, 3, 3, 6, 2.2], [7, 2, 2, 2, 6, 1.4], [0, 2, 8, 7, 1.5, .8]].forEach(([x, y, z, w, h, p]) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(p, p, p), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  });
  const pm = new T.PMREMGenerator(gl);
  scene.environment = pm.fromScene(studio, .03).texture;

  const key = new T.DirectionalLight(0xfff0dc, 1.5);
  key.position.set(-3.5, 7, 5.5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5 });
  const rim = new T.DirectionalLight(0x5f8bff, 1.6);
  rim.position.set(4, 3, -5);
  scene.add(key, rim);

  const mat = (color, roughness = .4, metalness = 0, o = {}) => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...o });
  const add = (g, geo, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o;
  };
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
  const screen = map => new T.MeshBasicMaterial({ map, toneMapped: false });
  const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };

  const table = new T.Group(), R = 2.05, N = 4, step = Math.PI * 2 / N, items = [];
  scene.add(table);
  const floor = add(scene, new T.CylinderGeometry(3.3, 3.36, .16, 96), mat(0x1a2550, .3, .3), 0, -.08);
  floor.castShadow = false;
  const edge = new T.Mesh(new T.TorusGeometry(3.32, .018, 12, 160), new T.MeshBasicMaterial({ color: 0x6f95ff, toneMapped: false }));
  edge.rotation.x = Math.PI / 2; scene.add(edge);

  for (let i = 0; i < N; i++) {
    const a = i * step, g = new T.Group();
    g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); g.rotation.y = a;
    add(g, new T.CylinderGeometry(1.12, 1.18, .3, 72), mat(0xe9eefc, .32, .05, { clearcoat: .6 }), 0, .15);
    const ring = new T.Mesh(new T.TorusGeometry(1.14, .014, 10, 100), new T.MeshBasicMaterial({ color: 0x3d6bff, toneMapped: false }));
    ring.rotation.x = Math.PI / 2; ring.position.y = .3; g.add(ring);
    const o = new T.Group(); o.position.y = .3; g.add(o);
    table.add(g); items.push({ g, o });
  }

  // 1. Pochette, vinyle et quatre figurines neutres
  {
    const o = items[0].o, back = new T.Group(); back.position.set(-.12, .8, -.42); back.rotation.x = -.12; o.add(back);
    const cover = tex(512, 512, (c, w) => {
      c.fillStyle = '#ff7a2f'; c.fillRect(0, 0, w, w);
      c.fillStyle = '#ffd9a8'; c.beginPath(); c.arc(330, 190, 105, 0, 7); c.fill();
      c.fillStyle = '#b83a12'; c.beginPath(); c.moveTo(0, 512); c.lineTo(0, 350); c.lineTo(150, 240); c.lineTo(290, 390); c.lineTo(390, 310); c.lineTo(512, 420); c.lineTo(512, 512); c.fill();
      c.fillStyle = '#5c1b0c'; c.beginPath(); c.moveTo(0, 512); c.lineTo(0, 450); c.lineTo(220, 380); c.lineTo(512, 490); c.lineTo(512, 512); c.fill();
    });
    add(back, new T.BoxGeometry(1.42, 1.42, .06), [0, 0, 0, 0, 1, 0].map(f => f ? new T.MeshStandardMaterial({ map: cover, roughness: .55 }) : mat(0xe9692a, .6)));
    const disc = new T.Group(); disc.position.set(.5, .02, -.06); disc.rotation.x = Math.PI / 2; back.add(disc);
    add(disc, new T.CylinderGeometry(.68, .68, .03, 96), mat(0x0c0d12, .28, .3, { clearcoat: 1 }));
    for (let r = .3; r < .66; r += .045) { const t = add(disc, new T.TorusGeometry(r, .004, 6, 90), mat(0x3a3f50, .3, .6), 0, .016); t.rotation.x = Math.PI / 2; }
    add(disc, new T.CylinderGeometry(.22, .22, .034, 48), mat(0xff7a2f, .5));
    [[-.6, 0x3d6bff, 1], [-.2, 0xf4f6fb, 1.25], [.22, 0xffb400, 1.25], [.62, 0x23293a, 1]].forEach(([x, col, k], i) => {
      const f = new T.Group(); f.position.set(x, 0, .42 + (i % 3 ? .14 : 0)); f.scale.setScalar(.78); o.add(f);
      const m = mat(col, .3, .05, { clearcoat: .8 }), skin = mat(0xe9b48e, .5);
      add(f, new T.CylinderGeometry(.2, .22, .05, 36), mat(0x10131c, .3, .4), 0, .025);
      [-1, 1].forEach(s => {
        add(f, new T.CapsuleGeometry(.055, .14, 6, 14), mat(0x1a2033, .5), s * .07, .17);
        const arm = add(f, new T.CapsuleGeometry(.042, .16, 6, 14), m, s * .17, .38, .02); arm.rotation.z = s * .35;
      });
      add(f, new T.CapsuleGeometry(.12, .12, 8, 20), m, 0, .38);
      add(f, new T.SphereGeometry(.135 * k, 32, 24), skin, 0, .58 + .1 * k);
      const cap = add(f, new T.SphereGeometry(.145 * k, 32, 16, 0, 7, 0, 1.5), mat(0x1a120e, .7), 0, .6 + .1 * k); cap.rotation.x = -.25;
    });
  }

  // 2. Statue neutre et sa boîte
  {
    const o = items[1].o, pack = new T.Group(); pack.position.set(-.46, .66, -.34); pack.rotation.y = .22; o.add(pack);
    const face = tex(512, 700, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f5cf0'); g.addColorStop(1, '#0f1a48'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(256, 270, 150, 0, 7); c.fill();
      c.fillStyle = '#0b1020'; c.beginPath(); c.arc(256, 212, 46, 0, 7); c.fill();
      c.beginPath(); c.moveTo(206, 262); c.lineTo(306, 262); c.lineTo(372, 520); c.lineTo(140, 520); c.fill();
      rr(c, 96, 566, 320, 78, 18, '#fff'); c.fillStyle = '#1a3ab4'; c.font = '800 46px Sora, sans-serif'; c.textAlign = 'center'; c.fillText('NOUVEAU', 256, 622);
    });
    const side = mat(0x1a2f86, .5);
    add(pack, new T.BoxGeometry(.96, 1.32, .52), [side, side, side, side, new T.MeshStandardMaterial({ map: face, roughness: .5 }), side]);
    const st = new T.Group(); st.position.set(.42, 0, .2); o.add(st);
    add(st, new T.CylinderGeometry(.42, .46, .09, 48), mat(0x10131c, .25, .5, { clearcoat: .8 }), 0, .045);
    const rock = add(st, new T.DodecahedronGeometry(.32, 0), mat(0x6b7690, .85), 0, .16); rock.scale.set(1, .5, .9);
    const h = new T.Group(); h.position.y = .3; st.add(h);
    const suit = mat(0xf4f6fb, .3, .05, { clearcoat: .8 }), gold = mat(0xffb400, .28, .6), skin = mat(0xe9b48e, .5);
    [-1, 1].forEach(s => {
      const leg = add(h, new T.CapsuleGeometry(.068, .3, 6, 16), mat(0x23336e, .45), s * .11, .2); leg.rotation.z = s * .16;
      add(h, new T.SphereGeometry(.085, 24, 16), gold, s * .2, .72, 0);
    });
    const torso = add(h, new T.CapsuleGeometry(.145, .22, 8, 24), suit, 0, .58); torso.scale.z = .8;
    const belt = add(h, new T.TorusGeometry(.132, .026, 10, 40), gold, 0, .43); belt.rotation.x = Math.PI / 2; belt.scale.y = .85;
    const up = add(h, new T.CapsuleGeometry(.05, .32, 6, 14), suit, .3, .92); up.rotation.z = -.42;
    add(h, new T.SphereGeometry(.068, 20, 14), skin, .39, 1.14);
    const down = add(h, new T.CapsuleGeometry(.05, .24, 6, 14), suit, -.27, .56, .03); down.rotation.z = -.5;
    add(h, new T.SphereGeometry(.15, 32, 24), skin, 0, .95);
    const hair = add(h, new T.SphereGeometry(.162, 32, 16, 0, 7, 0, 1.5), mat(0x1a120e, .7), 0, .975); hair.rotation.x = -.25;
    const cg = new T.PlaneGeometry(.62, .92, 14, 14), v = cg.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i), y = v.getY(i), d = .46 - y;
      v.setXYZ(i, x * (.55 + d * .75), y, -.12 - d * .24 + Math.sin(x * 16) * .03 * d);
    }
    cg.computeVertexNormals();
    add(h, cg, mat(0x3d6bff, .55, 0, { side: T.DoubleSide }), 0, .3, -.03);
  }

  // 3. Télévision et micro
  {
    const o = items[2].o, tv = new T.Group(); tv.position.set(-.1, .78, -.2); tv.rotation.x = -.04; o.add(tv);
    add(tv, slab(1.62, 1.12, .62, .16, .05), mat(0x2f5cf0, .3, .05, { clearcoat: .9 }));
    add(tv, slab(1.3, .84, .06, .1, .02), mat(0x0a0d16, .25, .2), 0, .04, .31);
    const scr = tex(768, 480, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ffcf8a'); g.addColorStop(1, '#ff7a2f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#5c1b0c'; c.beginPath(); c.arc(w / 2, 205, 72, 0, 7); c.fill(); c.beginPath(); c.ellipse(w / 2, 420, 170, 130, 0, 0, 7); c.fill();
      rr(c, 40, 366, 282, 76, 14, '#0b1020'); c.fillStyle = '#fff'; c.font = '700 40px Sora, sans-serif'; c.fillText('EN DIRECT', 66, 418);
    });
    add(tv, new T.PlaneGeometry(1.16, .725), screen(scr), 0, .04, .345).castShadow = false;
    [-.45, .45].forEach(x => add(tv, new T.CylinderGeometry(.04, .03, .2, 16), mat(0xe9eefc, .3, .6), x, -.66, 0));
    [-1, 1].forEach(s => { const p = add(tv, new T.CylinderGeometry(.012, .012, .62, 10), mat(0xdfe5f5, .2, .9), s * .17, .84, -.05); p.rotation.z = -s * .5; add(tv, new T.SphereGeometry(.035, 16, 12), mat(0xff7a2f, .3), s * .32, 1.11, -.05); });
    const mic = new T.Group(); mic.position.set(.78, 0, .52); o.add(mic);
    add(mic, new T.CylinderGeometry(.17, .19, .05, 40), mat(0x10131c, .3, .5), 0, .025);
    add(mic, new T.CylinderGeometry(.018, .018, .42, 14), mat(0xdfe5f5, .2, .9), 0, .25);
    const head = new T.Group(); head.position.set(0, .52, 0); head.rotation.set(.35, 0, .25); mic.add(head);
    add(head, new T.CylinderGeometry(.065, .045, .34, 28), mat(0x141826, .35, .4), 0, -.02);
    add(head, new T.SphereGeometry(.115, 32, 24), mat(0xc9d0e0, .35, .9), 0, .22);
    add(head, new T.CylinderGeometry(.095, .075, .05, 28), mat(0xff7a2f, .4), 0, .13);
  }

  // 4. Ordinateur et téléphone
  {
    const o = items[3].o, alu = mat(0xc4ccdc, .3, .85), lap = new T.Group(); lap.position.set(-.1, .03, -.02); o.add(lap);
    const base = add(lap, slab(1.7, 1.08, .06, .08, .015), alu, 0, 0, 0); base.rotation.x = -Math.PI / 2;
    const keys = tex(512, 320, (c, w, h) => { c.fillStyle = '#aab3c6'; c.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 13; x++) rr(c, 12 + x * 38, 10 + y * 36, 32, 30, 5, '#1a2033'); rr(c, 156, 200, 200, 108, 10, '#98a2b8'); });
    const kb = add(lap, new T.PlaneGeometry(1.46, .88), new T.MeshStandardMaterial({ map: keys, roughness: .5 }), 0, .032, .01); kb.rotation.x = -Math.PI / 2; kb.castShadow = false;
    const lid = new T.Group(); lid.position.set(0, .03, -.52); lid.rotation.x = -.26; lap.add(lid);
    add(lid, slab(1.7, 1.1, .05, .08, .012), alu, 0, .55);
    const site = tex(1024, 640, (c, w, h) => {
      c.fillStyle = '#0b1020'; c.fillRect(0, 0, w, h);
      rr(c, 40, 30, 130, 26, 13, '#fff'); [640, 750, 860].forEach(x => rr(c, x, 34, 84, 18, 9, '#4a5678'));
      rr(c, 40, 84, 944, 316, 28, '#2f5cf0'); rr(c, 84, 150, 370, 40, 12, '#fff'); rr(c, 84, 208, 280, 40, 12, '#fff'); rr(c, 84, 300, 180, 54, 16, '#ff7a2f');
      c.fillStyle = '#a9c1ff'; c.beginPath(); c.ellipse(760, 372, 150, 28, 0, 0, 7); c.fill();
      c.fillStyle = '#ffb27a'; c.beginPath(); c.arc(760, 168, 48, 0, 7); c.fill(); rr(c, 700, 222, 120, 146, 44, '#fff');
      [0, 1, 2, 3].forEach(i => { rr(c, 40 + i * 240, 428, 224, 180, 22, '#1b2238'); rr(c, 112 + i * 240, 456, 80, 80, 40, ['#ff7a2f', '#a9c1ff', '#ffd9a8', '#3d6bff'][i]); rr(c, 72 + i * 240, 560, 160, 16, 8, '#5a688f'); });
    });
    add(lid, new T.PlaneGeometry(1.6, 1), screen(site), 0, .55, .027).castShadow = false;
    const ph = new T.Group(); ph.position.set(.74, .4, .58); ph.rotation.set(-.2, -.3, 0); o.add(ph);
    add(ph, slab(.4, .8, .05, .07, .014), mat(0x10131c, .2, .7));
    const mob = tex(320, 660, (c, w, h) => { c.fillStyle = '#0b1020'; c.fillRect(0, 0, w, h); rr(c, 20, 70, 280, 280, 28, '#ff7a2f'); c.fillStyle = '#ffd9a8'; c.beginPath(); c.arc(160, 170, 46, 0, 7); c.fill(); rr(c, 106, 222, 108, 110, 40, '#fff'); rr(c, 20, 380, 200, 30, 10, '#fff'); rr(c, 20, 426, 260, 18, 9, '#5a688f'); rr(c, 20, 456, 220, 18, 9, '#5a688f'); rr(c, 20, 540, 280, 70, 22, '#3d6bff'); });
    add(ph, new T.PlaneGeometry(.35, .72), screen(mob), 0, 0, .027).castShadow = false;
  }

  let target = 0, rot = 0, mx = 0, my = 0, cx = 0, cy = 0, drag = null, visible = true, raf = 0, cur = 0, last = 0, shot = false;
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return false;
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.75)); gl.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix(); return true;
  };
  const place = t => {
    const far = Math.max(10.4, 12.6 / Math.min(cam.aspect, 1.3));
    table.rotation.y = rot + (still || drag ? 0 : Math.sin(t / 1700) * .06);
    cam.position.set(cx * .9, 3 - cy * .5, far); cam.lookAt(0, .5, .3);
  };
  const frame = t => {
    raf = 0;
    if (!visible || document.hidden || !box.clientWidth) return;
    const dt = Math.min(100, t - (last || t)); last = t;
    const k = still ? 1 : 1 - Math.exp(-dt / 170), k2 = 1 - Math.exp(-dt / 260);
    rot += (target - rot) * k; cx += (mx - cx) * k2; cy += (my - cy) * k2;
    place(t); gl.render(scene, cam);
    if (!still) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  window.turnTo = i => {
    let to = -i * step;
    while (to - target > Math.PI) to -= 2 * Math.PI;
    while (to - target < -Math.PI) to += 2 * Math.PI;
    target = to; cur = i; wake();
  };

  // Images de la page Réalisations, prises avec la même scène.
  const shots = () => {
    if (shot) return;
    shot = true;
    const pics = document.querySelectorAll('.pic img');
    gl.setPixelRatio(1); gl.setSize(1000, 800, false);
    const c2 = new T.PerspectiveCamera(26, 1.25, .1, 60); c2.position.set(1.1, 2.1, 8.4); c2.lookAt(0, .92, R);
    const keep = table.rotation.y;
    pics.forEach(im => {
      const i = +im.dataset.i;
      items.forEach((x, j) => { x.g.visible = i === j; });
      table.rotation.y = -i * step; gl.render(scene, c2); im.src = gl.domElement.toDataURL('image/png');
    });
    items.forEach(x => { x.g.visible = true; }); table.rotation.y = keep;
    if (size()) wake();
  };
  // La vitrine d'abord ; les images attendent la page Réalisations.
  if (size()) { place(0); gl.render(scene, cam); wake(); }
  const need = () => { if (!document.querySelector('[data-view=realisations]').hidden) setTimeout(shots, 30); };
  addEventListener('hashchange', need); need();

  const sizer = new ResizeObserver(() => { if (size()) wake(); }); sizer.observe(box);
  const seen = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }); seen.observe(box);
  document.addEventListener('visibilitychange', wake);
  if (!still) box.closest('.hero').addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1;
  });
  box.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: target }; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (drag) { target = drag.r + (e.clientX - drag.x) * .009; wake(); } });
  const drop = () => {
    if (!drag) return;
    drag = null;
    const k = Math.round(-target / step); target = -k * step;
    const i = (k % N + N) % N; if (i !== cur) { cur = i; window.pickProject(i, true); }
    wake();
  };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
})();
