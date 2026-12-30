'use strict';
/* BONKSTORM 3D — js4: WebGL-рендер, viewmodel, оверлей, UI, главный цикл */
(() => {
const D = B.DATA, BAL = D.BAL, G = B.game;
const $ = id => document.getElementById(id);
const fatal = msg => { const f = $('fatal'); if (f) { f.classList.remove('hidden'); $('fataltext').textContent = msg; } };
if (!window.THREE) { fatal('Не удалось загрузить Three.js. Проверьте интернет-соединение и обновите страницу.'); return; }
const T = window.THREE;
const setSRGB = tex => { if ('colorSpace' in tex && T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; else if ('encoding' in tex && T.sRGBEncoding) tex.encoding = T.sRGBEncoding; return tex; };

/* ============================ РЕНДЕР ============================ */
const R = B.render = {
  ok: false, renderer: null, scene: null, camera: null, vscene: null, vcam: null,
  sky: null, ground: null, border: null, arena: null, arenaRing: null, props: [], stars: null,
  hemi: null, key: null, rim: null, portalLight: null, bossLight: null, echoMesh: null,
  pools: {}, inst: {}, tex: {}, geo: {}, mat: {}, bosses: {}, vmCache: {},
  vmRoot: null, vm: null, vmId: '', portal: null, bossObj: null,
  tmpM: null, tmpV: null, tmpS: null, tmpQ: null, tmpE: null, tmpC: null, proj: null,
  axY: null, axX: null, axGem: null,
  loc: null, menuCritters: [],

  init() {
    const v = B.view;
    try { this.renderer = new T.WebGLRenderer({ canvas: v.canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { fatal('WebGL недоступен в этом браузере.'); return false; }
    if (!this.renderer) { fatal('WebGL недоступен.'); return false; }
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x05030c, 1);
    if ('outputColorSpace' in this.renderer && T.SRGBColorSpace) this.renderer.outputColorSpace = T.SRGBColorSpace;
    else if ('outputEncoding' in this.renderer && T.sRGBEncoding) this.renderer.outputEncoding = T.sRGBEncoding;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(75, v.w / v.h, .08, 260);
    this.camera.rotation.order = 'YXZ';
    this.vscene = new T.Scene();
    this.vcam = new T.PerspectiveCamera(58, v.w / v.h, .01, 12);
    this.tmpM = new T.Matrix4(); this.tmpV = new T.Vector3(); this.tmpS = new T.Vector3();
    this.tmpQ = new T.Quaternion(); this.tmpE = new T.Euler(); this.tmpC = new T.Color(); this.proj = new T.Vector3();
    this.axY = new T.Vector3(0, 1, 0); this.axX = new T.Vector3(1, 0, 0); this.axGem = new T.Vector3(.4, 1, .2).normalize();
    this.buildGeo(); this.buildLights(); this.buildWorld(); this.buildPools(); this.buildView(); this.buildMenu();
    this.ok = true; this.onResize();
    return true;
  },
  buildGeo() {
    const g = this.geo;
    g.sphere = new T.SphereGeometry(1, 14, 10);
    g.ico = new T.IcosahedronGeometry(1, 0);
    g.box = new T.BoxGeometry(1, 1, 1);
    g.cone = new T.ConeGeometry(1, 1, 12);
    g.cyl = new T.CylinderGeometry(1, 1, 1, 14);
    g.oct = new T.OctahedronGeometry(1, 0);
    g.dod = new T.DodecahedronGeometry(1, 0);
    g.torus = new T.TorusGeometry(1, .1, 8, 26);
    g.ring = new T.RingGeometry(.82, 1, 40);
    g.disc = new T.CircleGeometry(1, 32);
    g.plane = new T.PlaneGeometry(1, 1);
    g.cap = new T.CapsuleGeometry(.42, .8, 4, 10);
    g.tetra = new T.TetrahedronGeometry(1, 0);
    g.slash = {};
    this.mat.shadow = new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .34, depthWrite: false, fog: false });
    this.mat.eye = new T.MeshBasicMaterial({ color: 0xffffff, fog: false });
    this.mat.pupil = new T.MeshBasicMaterial({ color: 0x0a0a12, fog: false });
    this.mat.wing = new T.MeshStandardMaterial({ color: 0x2a1a3a, emissive: 0x4c1d95, emissiveIntensity: .5, side: T.DoubleSide, roughness: .7 });
    const soft = B.makeCanvas(64, 64, c => {
      const gr = c.createRadialGradient(32, 32, 1, 32, 32, 31);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    });
    this.tex.soft = new T.CanvasTexture(soft);
    this.mat.spark = new T.PointsMaterial({ size: .17, map: this.tex.soft, transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexColors: true, sizeAttenuation: true, fog: false });
    this.mat.glowP = new T.PointsMaterial({ size: .9, map: this.tex.soft, transparent: true, blending: T.AdditiveBlending, depthWrite: false, vertexColors: true, sizeAttenuation: true, opacity: .85, fog: false });
    this.mat.sprite = new T.SpriteMaterial({ map: this.tex.soft, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  },
  fxMat(color, opacity) {
    return new T.MeshBasicMaterial({ color: new T.Color(color), transparent: true, opacity: opacity === undefined ? 1 : opacity, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false });
  },
  slashGeo(arc) {
    const k = arc.toFixed(1);
    if (!this.geo.slash[k]) {
      const gg = new T.RingGeometry(.52, 1, 30, 1, -arc / 2, arc);
      gg.rotateX(-Math.PI / 2);
      this.geo.slash[k] = gg;
    }
    return this.geo.slash[k];
  },
  buildLights() {
    this.hemi = new T.HemisphereLight(0xffffff, 0x222233, .85); this.scene.add(this.hemi);
    this.key = new T.DirectionalLight(0xffffff, 1.1); this.key.position.set(14, 26, 10); this.scene.add(this.key);
    this.rim = new T.DirectionalLight(0x8b5cf6, .8); this.rim.position.set(-16, 9, -18); this.scene.add(this.rim);
    this.portalLight = new T.PointLight(0x3fd9ff, 0, 26); this.scene.add(this.portalLight);
    this.bossLight = new T.PointLight(0xff3fa4, 0, 34); this.scene.add(this.bossLight);
    this.vscene.add(new T.HemisphereLight(0xffffff, 0x30203f, 1.15));
    const vk = new T.DirectionalLight(0xffffff, 1.5); vk.position.set(1.4, 2.2, 1.6); this.vscene.add(vk);
    const vr = new T.DirectionalLight(0x8b5cf6, .9); vr.position.set(-1.6, .6, -1.2); this.vscene.add(vr);
  },
  buildWorld() {
    this.sky = new T.Mesh(new T.SphereGeometry(220, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false }));
    this.scene.add(this.sky);
    this.ground = new T.Mesh(new T.PlaneGeometry(BAL.worldR * 2 + 24, BAL.worldR * 2 + 24), new T.MeshStandardMaterial({ roughness: .96, metalness: .04 }));
    this.ground.rotation.x = -Math.PI / 2; this.scene.add(this.ground);
    this.border = new T.Mesh(new T.TorusGeometry(BAL.worldR, .5, 6, 90), new T.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: .5, fog: false }));
    this.border.rotation.x = -Math.PI / 2; this.border.position.y = .4; this.scene.add(this.border);
    this.arena = new T.Mesh(new T.CircleGeometry(BAL.arenaR + 3, 64), new T.MeshStandardMaterial({ roughness: .9, metalness: .08 }));
    this.arena.rotation.x = -Math.PI / 2; this.arena.visible = false; this.scene.add(this.arena);
    this.arenaRing = new T.Mesh(new T.TorusGeometry(BAL.arenaR, .35, 8, 80), this.fxMat('#ffffff', .75));
    this.arenaRing.rotation.x = -Math.PI / 2; this.arenaRing.position.y = .3; this.arenaRing.visible = false; this.scene.add(this.arenaRing);
    this.props = [this.geo.cyl, this.geo.cone, this.geo.dod].map(g => {
      const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .8, metalness: .15 }), 110);
      m.count = 0; m.frustumCulled = false; this.scene.add(m); return m;
    });
    const sg = new T.BufferGeometry();
    sg.setAttribute('position', new T.BufferAttribute(new Float32Array(320 * 3), 3));
    this.stars = new T.Points(sg, new T.PointsMaterial({ size: 1.1, map: this.tex.soft, transparent: true, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true, color: 0xffffff, opacity: .8, fog: false }));
    this.stars.frustumCulled = false; this.scene.add(this.stars);
    this.echoMesh = new T.Mesh(this.geo.ring, this.fxMat('#8b5cf6', .4));
    this.echoMesh.rotation.x = -Math.PI / 2; this.echoMesh.visible = false; this.scene.add(this.echoMesh);
    this.scene.fog = new T.FogExp2(0x101d15, .018);
  },
  mkInst(geo, mat, n) {
    const m = new T.InstancedMesh(geo, mat, n);
    m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.scene.add(m); return m;
  },
  buildPools() {
    const I = this.inst;
    I.gem = this.mkInst(this.geo.oct, new T.MeshStandardMaterial({ roughness: .25, metalness: .5, emissive: 0xffffff, emissiveIntensity: .55 }), BAL.gemCap);
    I.coin = this.mkInst(this.geo.cyl, new T.MeshStandardMaterial({ color: 0xffd166, roughness: .3, metalness: .85, emissive: 0x6b4a00, emissiveIntensity: .5 }), BAL.coinCap);
    I.bullet = this.mkInst(this.geo.sphere, new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), BAL.bulletCap);
    I.fire = this.mkInst(this.geo.ico, new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), BAL.shotCap);
    I.arrow = this.mkInst(this.geo.oct, new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), BAL.shotCap);
    I.shadow = this.mkInst(this.geo.disc, this.mat.shadow, 260);
    I.shadow.renderOrder = 1;
    for (const key of ['spark', 'glowP']) {
      const n = key === 'spark' ? 780 : 300;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
      const p = new T.Points(g, this.mat[key]);
      p.frustumCulled = false; g.setDrawRange(0, 0); this.scene.add(p);
      I[key] = p;
    }
    this.pools = { enemy: { slime: [], imp: [], brute: [], shaman: [] }, ring: [], slash: [], nova: [], zap: [],
      tele: [], bot: [], minion: [], turret: [], drop: [], blade: [] };
    this.portal = this.makePortal(); this.scene.add(this.portal.group); this.portal.group.visible = false;
  },
  stdMat(color, emis, rough) {
    return new T.MeshStandardMaterial({ color: new T.Color(color), emissive: new T.Color(emis || color), emissiveIntensity: .28, roughness: rough === undefined ? .62 : rough, metalness: .18 });
  },
  makeEnemy(type) {
    const g = new T.Group();
    const mat = this.stdMat('#4ade80');
    const o = { group: g, mat };
    if (type === 'slime') {
      const b = new T.Mesh(this.geo.sphere, mat); b.scale.set(1, .82, 1); b.position.y = .8; g.add(b); o.body = b;
      for (const s of [-1, 1]) {
        const e = new T.Mesh(this.geo.sphere, this.mat.eye); e.scale.setScalar(.2); e.position.set(s * .34, 1.02, .78); g.add(e);
        const p = new T.Mesh(this.geo.sphere, this.mat.pupil); p.scale.setScalar(.1); p.position.set(s * .34, 1.02, .93); g.add(p);
      }
    } else if (type === 'imp') {
      const b = new T.Mesh(this.geo.ico, mat); b.scale.setScalar(.8); b.position.y = .2; g.add(b);
      o.wings = [];
      for (const s of [-1, 1]) {
        const w = new T.Mesh(this.geo.plane, this.mat.wing); w.scale.set(1.5, .9, 1); w.position.set(s * .9, .3, -.1);
        w.rotation.y = s * .5; g.add(w); o.wings.push(w);
      }
      const e = new T.Mesh(this.geo.sphere, new T.MeshBasicMaterial({ color: 0xffe066, fog: false })); e.scale.set(.42, .16, .16); e.position.set(0, .28, .66); g.add(e);
    } else if (type === 'brute') {
      const b = new T.Mesh(this.geo.box, mat); b.scale.set(1.7, 1.9, 1.4); b.position.y = 1.05; g.add(b);
      const h = new T.Mesh(this.geo.box, mat); h.scale.set(1.05, .7, 1); h.position.y = 2.3; g.add(h);
      const e = new T.Mesh(this.geo.box, new T.MeshBasicMaterial({ color: 0xffe066, fog: false })); e.scale.set(1, .17, .1); e.position.set(0, 2.34, .52); g.add(e);
    } else {
      const b = new T.Mesh(this.geo.cone, mat); b.scale.set(1, 2.3, 1); b.position.y = 1.15; g.add(b);
      const h = new T.Mesh(this.geo.sphere, this.mat.pupil); h.scale.setScalar(.34); h.position.set(0, 1.62, .34); g.add(h);
      const st = new T.Mesh(this.geo.cyl, new T.MeshStandardMaterial({ color: 0x7a5230, roughness: .9 })); st.scale.set(.07, 2.4, .07); st.position.set(.85, 1.2, 0); g.add(st);
      const orb = new T.Mesh(this.geo.sphere, new T.MeshBasicMaterial({ color: 0xff4655, fog: false })); orb.scale.setScalar(.2); orb.position.set(.85, 2.45, 0); g.add(orb); o.orb = orb;
    }
    const aura = new T.Sprite(this.mat.sprite.clone()); aura.scale.setScalar(5); aura.position.y = 1.1; aura.visible = false; g.add(aura); o.aura = aura;
    g.visible = false; this.scene.add(g);
    return o;
  },
  makePortal() {
    const group = new T.Group(), rings = [];
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(this.geo.torus, this.fxMat(i === 1 ? '#8b5cf6' : '#3fd9ff', .9));
      m.scale.setScalar(2.4 - i * .5); m.position.y = 2.6; group.add(m); rings.push(m);
    }
    const beam = new T.Mesh(this.geo.cyl, this.fxMat('#3fd9ff', .18));
    beam.scale.set(1.5, 16, 1.5); beam.position.y = 8; group.add(beam);
    const gl = new T.Sprite(this.mat.sprite.clone()); gl.material.color.set(0x3fd9ff); gl.scale.setScalar(11); gl.position.y = 2.6; group.add(gl);
    const base = new T.Mesh(this.geo.ring, this.fxMat('#3fd9ff', .6));
    base.rotation.x = -Math.PI / 2; base.position.y = .06; base.scale.setScalar(3.4); group.add(base);
    return { group, rings, gl, base };
  },
  makeBoss(kind, color, color2, r) {
    const g = new T.Group(), mat = this.stdMat(color, color, .5), c2 = new T.MeshBasicMaterial({ color: new T.Color(color2), fog: false });
    const o = { group: g, mat, spin: [] };
    if (kind === 'root') {
      const b = new T.Mesh(this.geo.sphere, mat); b.scale.setScalar(r); b.position.y = r; g.add(b);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * B.TAU;
        const arm = new T.Mesh(this.geo.cyl, mat); arm.scale.set(.28, r * 2.1, .28);
        arm.position.set(Math.cos(a) * r * 1.2, r * .7, Math.sin(a) * r * 1.2);
        arm.rotation.z = Math.cos(a) * .7; arm.rotation.x = -Math.sin(a) * .7; g.add(arm); o.spin.push(arm);
      }
    } else if (kind === 'titan' || kind === 'mech') {
      const b = new T.Mesh(this.geo.box, mat); b.scale.set(r * 1.9, r * 2.1, r * 1.5); b.position.y = r * 1.15; g.add(b);
      for (const s of [-1, 1]) {
        const arm = new T.Mesh(this.geo.box, mat); arm.scale.set(r * .55, r * 1.5, r * .55); arm.position.set(s * r * 1.35, r * 1.1, 0); g.add(arm);
        const horn = new T.Mesh(this.geo.cone, c2); horn.scale.set(r * .3, r * .9, r * .3); horn.position.set(s * r * .6, r * 2.5, 0); horn.rotation.z = s * .3; g.add(horn);
      }
      if (kind === 'mech') { const ring = new T.Mesh(this.geo.torus, c2); ring.scale.setScalar(r * 1.1); ring.position.y = r * 1.3; ring.rotation.x = Math.PI / 2; g.add(ring); o.spin.push(ring); }
    } else if (kind === 'queen' || kind === 'void') {
      const b = new T.Mesh(this.geo.cone, mat); b.scale.set(r * 1.2, r * 2.6, r * 1.2); b.position.y = r * 1.4; g.add(b);
      const h = new T.Mesh(this.geo.sphere, new T.MeshStandardMaterial({ color: 0xe0f2fe, roughness: .4, emissive: 0x123044, emissiveIntensity: .4 }));
      h.scale.setScalar(r * .5); h.position.y = r * 2.6; g.add(h);
      for (let i = -2; i <= 2; i++) {
        const sp = new T.Mesh(this.geo.cone, c2); sp.scale.set(r * .16, r * (1 + (2 - Math.abs(i)) * .2), r * .16);
        sp.position.set(i * r * .3, r * 3.2, 0); g.add(sp);
      }
      for (let i = 0; i < 3; i++) { const sh = new T.Mesh(this.geo.tetra, c2); sh.scale.setScalar(r * .3); g.add(sh); o.spin.push(sh); }
    } else {
      const b = new T.Mesh(this.geo.sphere, mat); b.scale.setScalar(r); b.position.y = r * 1.3; g.add(b);
      const halo = new T.Mesh(this.geo.torus, c2); halo.scale.setScalar(r * 1.6); halo.position.y = r * 1.3; g.add(halo); o.spin.push(halo);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * B.TAU;
        const ray = new T.Mesh(this.geo.cone, c2); ray.scale.set(r * .13, r * .9, r * .13);
        ray.position.set(Math.cos(a) * r * 1.9, r * 1.3 + Math.sin(a) * r * 1.9, 0);
        ray.rotation.z = -a + Math.PI / 2; g.add(ray);
      }
    }
    const eye = new T.Mesh(this.geo.sphere, this.mat.eye); eye.scale.setScalar(r * .3); eye.position.set(0, r * 1.5, r * .92); g.add(eye);
    const pu = new T.Mesh(this.geo.sphere, this.mat.pupil); pu.scale.setScalar(r * .14); pu.position.set(0, r * 1.5, r * 1.14); g.add(pu);
    const gl = new T.Sprite(this.mat.sprite.clone()); gl.material.color.set(color); gl.scale.setScalar(r * 5); gl.position.y = r * 1.3; g.add(gl); o.gl = gl;
    g.visible = false; this.scene.add(g);
    return o;
  },
  makeBot(color) {
    const g = new T.Group(), mat = this.stdMat(color, color, .5);
    const body = new T.Mesh(this.geo.cap, mat); body.position.y = 1; g.add(body);
    const head = new T.Mesh(this.geo.sphere, this.stdMat('#ffd9b3', '#3a2a1a', .7)); head.scale.setScalar(.32); head.position.y = 1.85; g.add(head);
    const visor = new T.Mesh(this.geo.box, new T.MeshBasicMaterial({ color: new T.Color(color), fog: false })); visor.scale.set(.5, .1, .1); visor.position.set(0, 1.88, .3); g.add(visor);
    const pack = new T.Mesh(this.geo.box, mat); pack.scale.set(.4, .55, .25); pack.position.set(0, 1.15, -.4); g.add(pack);
    const ring = new T.Mesh(this.geo.ring, this.fxMat(color, .55)); ring.rotation.x = -Math.PI / 2; ring.position.y = .05; ring.scale.setScalar(1.1); g.add(ring);
    const down = new T.Mesh(this.geo.torus, this.fxMat('#ff4655', 1)); down.scale.setScalar(1.3); down.position.y = 1; down.rotation.x = Math.PI / 2; down.visible = false; g.add(down);
    g.visible = false; this.scene.add(g);
    return { group: g, mat, ring, down };
  },
  makeMinion() {
    const g = new T.Group(), mat = this.stdMat('#d1d5db', '#10b981', .7);
    const b = new T.Mesh(this.geo.cap, mat); b.scale.set(.7, .7, .7); b.position.y = .8; g.add(b);
    const h = new T.Mesh(this.geo.sphere, mat); h.scale.setScalar(.28); h.position.y = 1.5; g.add(h);
    const e = new T.Mesh(this.geo.box, new T.MeshBasicMaterial({ color: 0x10b981, fog: false })); e.scale.set(.34, .08, .06); e.position.set(0, 1.53, .25); g.add(e);
    g.visible = false; this.scene.add(g);
    return { group: g };
  },
  makeTurret() {
    const g = new T.Group();
    const base = new T.Mesh(this.geo.cyl, this.stdMat('#4b5563', '#111827', .6)); base.scale.set(.55, .5, .55); base.position.y = .25; g.add(base);
    const head = new T.Mesh(this.geo.sphere, this.stdMat('#f59e0b', '#7c2d12', .4)); head.scale.setScalar(.4); head.position.y = .75; g.add(head);
    const barrel = new T.Mesh(this.geo.cyl, new T.MeshStandardMaterial({ color: 0x3fd9ff, emissive: 0x0e7490, emissiveIntensity: .8 }));
    barrel.scale.set(.1, .9, .1); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, .78, .5); g.add(barrel);
    g.visible = false; this.scene.add(g);
    return { group: g };
  },
  makeDrop() {
    const g = new T.Group();
    const heart = new T.Mesh(this.geo.ico, new T.MeshBasicMaterial({ color: 0xff4d6d, fog: false })); heart.scale.setScalar(.42); heart.position.y = .7; g.add(heart);
    const chest = new T.Mesh(this.geo.box, this.stdMat('#d97706', '#7c2d12', .5)); chest.scale.set(.9, .7, .7); chest.position.y = .45; chest.visible = false; g.add(chest);
    const gl = new T.Sprite(this.mat.sprite.clone()); gl.material.color.set(0xffb02e); gl.scale.setScalar(3.4); gl.position.y = .7; g.add(gl);
    g.visible = false; this.scene.add(g);
    return { group: g, heart, chest, gl };
  },
  makeTele() {
    const g = new T.Group();
    const disc = new T.Mesh(this.geo.disc, new T.MeshBasicMaterial({ color: 0xff4655, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false, fog: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = .05; g.add(disc);
    const ring = new T.Mesh(this.geo.ring, this.fxMat('#ffb02e', .85)); ring.rotation.x = -Math.PI / 2; ring.position.y = .07; g.add(ring);
    const line = new T.Mesh(this.geo.plane, new T.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false, fog: false }));
    line.rotation.x = -Math.PI / 2; line.position.y = .05; line.visible = false; g.add(line);
    g.visible = false; this.scene.add(g);
    return { group: g, disc, ring, line };
  },
  makeRing() { const m = new T.Mesh(this.geo.ring, this.fxMat('#ffffff', 1)); m.rotation.x = -Math.PI / 2; m.visible = false; this.scene.add(m); return m; },
  makeNova() {
    const g = new T.Group();
    const ring = new T.Mesh(this.geo.ring, this.fxMat('#7dd3fc', 1)); ring.rotation.x = -Math.PI / 2; ring.position.y = .12; g.add(ring);
    const disc = new T.Mesh(this.geo.disc, new T.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: .12, side: T.DoubleSide, depthWrite: false, fog: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = .09; g.add(disc);
    g.visible = false; this.scene.add(g);
    return { group: g, ring, disc };
  },
  makeZap() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(48 * 3), 3));
    const l = new T.Line(g, new T.LineBasicMaterial({ color: 0xffe066, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    l.frustumCulled = false; l.visible = false; this.scene.add(l); return l;
  },
  makeBlade() { const m = new T.Mesh(this.geo.torus, this.fxMat('#bff1ff', .95)); m.scale.set(.55, .55, .18); m.visible = false; this.scene.add(m); return m; },
  pool(arr, maker, i) { while (arr.length <= i) arr.push(maker()); return arr[i]; },
  buildMenu() {
    this.menuCritters = [];
    for (let i = 0; i < 9; i++) {
      const imp = i % 3 === 0;
      this.menuCritters.push({ type: imp ? 'imp' : 'slime', seed: i * 1.7, r: imp ? .68 : .85,
        x: 0, y: 0, z: 0, face: 0, flash: 0, elite: false, mini: false, shootT: 9, dir: i % 2 ? 1 : -1, rad: 9 + (i % 4) * 4.5 });
    }
  },
  buildView() { this.vmRoot = new T.Group(); this.vscene.add(this.vmRoot); },
  vmFor(id) {
    if (this.vmCache[id]) return this.vmCache[id];
    const g = new T.Group(), G2 = this.geo;
    const steel = new T.MeshStandardMaterial({ color: 0xd7e3f2, roughness: .3, metalness: .85 });
    const gold = new T.MeshStandardMaterial({ color: 0xffb02e, roughness: .35, metalness: .7, emissive: 0x4a2c00, emissiveIntensity: .4 });
    const wood = new T.MeshStandardMaterial({ color: 0x7a5230, roughness: .85 });
    const dark = new T.MeshStandardMaterial({ color: 0x2a2140, roughness: .6, metalness: .3 });
    const glowMat = c => new T.MeshBasicMaterial({ color: new T.Color(c) });
    const add = (geo, mat, sx, sy, sz, px, py, pz, rx, ry, rz) => {
      const m = new T.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(px, py, pz);
      m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m;
    };
    if (id === 'sword' || id === 'scythe') {
      add(G2.cyl, wood, .035, .3, .035, 0, -.1, 0);
      add(G2.box, gold, .22, .04, .06, 0, .06, 0);
      if (id === 'sword') { add(G2.box, steel, .07, .82, .022, 0, .5, 0); add(G2.cone, steel, .05, .14, .02, 0, .96, 0); }
      else {
        add(G2.cyl, wood, .03, 1.0, .03, 0, .4, 0);
        const bl = new T.Mesh(new T.TorusGeometry(.34, .035, 6, 18, 2.1), steel);
        bl.position.set(.16, .88, 0); bl.rotation.set(Math.PI / 2, 0, .4); g.add(bl);
      }
      add(G2.sphere, gold, .05, .05, .05, 0, -.26, 0);
      g.rotation.set(.18, -.28, .16); g.position.set(.3, -.34, -.62);
    } else if (id === 'fireball' || id === 'lightning' || id === 'summon') {
      add(G2.cyl, wood, .032, 1.1, .032, 0, .1, 0);
      const col = id === 'fireball' ? '#ff9f43' : id === 'lightning' ? '#ffe066' : '#10b981';
      add(G2.sphere, glowMat(col), .11, .11, .11, 0, .74, 0);
      const gl = new T.Sprite(this.mat.sprite.clone()); gl.material.color.set(col); gl.scale.setScalar(.85); gl.position.set(0, .74, 0); g.add(gl);
      if (id === 'summon') add(G2.sphere, new T.MeshStandardMaterial({ color: 0xd1d5db, roughness: .7 }), .13, .15, .13, 0, .58, .04);
      add(G2.torus, gold, .1, .1, .1, 0, .58, 0, Math.PI / 2);
      g.rotation.set(.1, -.2, .12); g.position.set(.34, -.5, -.6);
    } else if (id === 'arrows' || id === 'daggers') {
      if (id === 'arrows') {
        const bow = new T.Mesh(new T.TorusGeometry(.34, .028, 6, 20, 2.5), wood);
        bow.rotation.set(0, Math.PI / 2, -.35); bow.position.set(0, .1, 0); g.add(bow);
        add(G2.box, new T.MeshBasicMaterial({ color: 0xe8faff }), .006, .62, .006, .09, .1, 0);
        add(G2.box, steel, .012, .5, .012, .02, .1, .12, 0, 0, .04);
      } else {
        for (const s of [-1, 1]) {
          add(G2.box, steel, .035, .34, .012, s * .12, .18, s * .04, .1, 0, s * .22);
          add(G2.cyl, dark, .028, .13, .028, s * .12, -.04, s * .04);
        }
      }
      g.rotation.set(.1, -.3, .1); g.position.set(.3, -.4, -.6);
    } else if (id === 'frost' || id === 'aura') {
      const col = id === 'frost' ? '#7dd3fc' : '#10b981';
      add(G2.cyl, dark, .09, .3, .09, 0, -.05, 0);
      add(G2.oct, glowMat(col), .13, .2, .13, 0, .26, 0);
      const gl = new T.Sprite(this.mat.sprite.clone()); gl.material.color.set(col); gl.scale.setScalar(.8); gl.position.set(0, .26, 0); g.add(gl);
      add(G2.torus, gold, .11, .11, .11, 0, .1, 0, Math.PI / 2);
      g.rotation.set(.16, -.24, .1); g.position.set(.32, -.42, -.6);
    } else if (id === 'orbit') {
      for (let i = 0; i < 3; i++) add(G2.torus, glowMat('#3fd9ff'), .1, .1, .04, (i - 1) * .16, .16 + i * .05, 0, Math.PI / 2);
      add(G2.cyl, dark, .07, .22, .07, 0, -.1, 0);
      g.rotation.set(.2, -.2, .1); g.position.set(.32, -.42, -.62);
    } else {
      add(G2.box, dark, .2, .18, .3, 0, .04, 0);
      add(G2.cyl, steel, .045, .34, .045, 0, .1, .2, Math.PI / 2);
      add(G2.sphere, glowMat('#f59e0b'), .07, .07, .07, 0, .16, -.08);
      add(G2.box, gold, .22, .03, .06, 0, -.06, .04);
      g.rotation.set(.12, -.22, .08); g.position.set(.32, -.42, -.62);
    }
    g.visible = false; this.vmRoot.add(g); this.vmCache[id] = g;
    return g;
  },
  setVM(id) {
    if (this.vmId === id) return;
    if (this.vm) this.vm.visible = false;
    this.vm = this.vmFor(id); this.vm.visible = true; this.vmId = id;
  },
  onLocation(loc) {
    this.loc = loc;
    if (!this.ok) return;
    const g = loc.ground, Q = D.QUALITY[B.clamp(G.quality, 0, 2)];
    if (this.tex.sky) this.tex.sky.dispose();
    this.tex.sky = setSRGB(new T.CanvasTexture(B.makeCanvas(8, 256, c => {
      const gr = c.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, loc.sky[0]); gr.addColorStop(.55, loc.sky[1]); gr.addColorStop(1, loc.sky[2]);
      c.fillStyle = gr; c.fillRect(0, 0, 8, 256);
    })));
    this.sky.material.map = this.tex.sky; this.sky.material.needsUpdate = true;
    if (this.tex.gnd) this.tex.gnd.dispose();
    const rng = B.rng(loc.name.length * 777 + 13);
    this.tex.gnd = setSRGB(new T.CanvasTexture(B.makeCanvas(256, 256, c => {
      c.fillStyle = g.tile; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 34; i++) {
        const x = rng() * 256, y = rng() * 256, s = 6 + rng() * 22;
        c.fillStyle = g.stone; B.rr(c, x - s / 2, y - s / 2, s, s * .8, 4); c.fill();
      }
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        c.beginPath(); let x = rng() * 256, y = rng() * 256; c.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (rng() - .5) * 46; y += (rng() - .5) * 46; c.lineTo(x, y); }
        c.stroke();
      }
      c.strokeStyle = g.rune; c.globalAlpha = .3; c.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const x = 20 + rng() * 216, y = 20 + rng() * 216;
        c.beginPath(); c.arc(x, y, 10, 0, B.TAU); c.moveTo(x - 7, y); c.lineTo(x + 7, y); c.moveTo(x, y - 7); c.lineTo(x, y + 7); c.stroke();
      }
      c.globalAlpha = 1;
    })));
    this.tex.gnd.wrapS = this.tex.gnd.wrapT = T.RepeatWrapping;
    this.tex.gnd.repeat.set(22, 22);
    this.ground.material.map = this.tex.gnd; this.ground.material.color.set(0xffffff); this.ground.material.needsUpdate = true;
    this.arena.material.map = this.tex.gnd; this.arena.material.needsUpdate = true;
    this.border.material.color.set(g.accent);
    this.arenaRing.material.color.set(g.accent);
    this.scene.fog.color.set(loc.fog); this.scene.fog.density = loc.fogD;
    this.renderer.setClearColor(new T.Color(loc.fog), 1);
    this.hemi.color.set(loc.light.sky); this.hemi.groundColor.set(loc.light.gnd);
    this.key.color.set(loc.light.key); this.key.intensity = loc.light.keyI;
    this.rim.color.set(loc.light.rim); this.rim.intensity = loc.light.rimI;
    const rng2 = B.rng(loc.name.length * 331 + 7);
    const cnt = Math.ceil(Q.props / 3);
    const shapes = [{ s: [.55, 3.4, .55], y: 1.7 }, { s: [.9, 3.0, .9], y: 1.5 }, { s: [1.1, .9, 1.1], y: .45 }];
    this.props.forEach((m, idx) => {
      m.count = cnt;
      const sh = shapes[idx];
      m.material.color.set(idx === 1 ? g.accent : g.stone);
      m.material.emissive.set(idx === 1 ? g.accent : '#000000');
      m.material.emissiveIntensity = idx === 1 ? .45 : 0;
      for (let i = 0; i < cnt; i++) {
        const x = (rng2() * 2 - 1) * (BAL.worldR - 5), z = (rng2() * 2 - 1) * (BAL.worldR - 5), sc = .7 + rng2() * .8;
        this.tmpQ.setFromAxisAngle(this.axY, rng2() * B.TAU);
        this.tmpM.compose(this.tmpV.set(x, sh.y * sc, z), this.tmpQ, this.tmpS.set(sh.s[0] * sc, sh.s[1] * sc, sh.s[2] * sc));
        m.setMatrixAt(i, this.tmpM);
      }
      m.instanceMatrix.needsUpdate = true;
    });
    const pos = this.stars.geometry.attributes.position.array;
    for (let i = 0; i < 320; i++) {
      const a = rng2() * B.TAU, r = 60 + rng2() * 120, y = 12 + rng2() * 90;
      pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(a) * r;
    }
    this.stars.geometry.attributes.position.needsUpdate = true;
    this.stars.geometry.setDrawRange(0, Q.stars);
    this.stars.material.color.set(g.rune);
    this.stars.visible = Q.stars > 0;
    this.arena.visible = false; this.arenaRing.visible = false;
    this.ground.visible = true; this.border.visible = true;
    this.props.forEach(m => m.visible = true);
    this.bossObj = null;
  },
  buildArena(loc) {
    if (!this.ok) return;
    this.arena.visible = true; this.arenaRing.visible = true;
    this.ground.visible = false; this.border.visible = false;
    this.props.forEach(m => m.visible = false);
    this.scene.fog.density = loc.fogD * 1.35;
  },
  applyQuality() {
    if (!this.ok) return;
    const Q = D.QUALITY[B.clamp(G.quality, 0, 2)];
    this.renderer.setPixelRatio(Math.min(Q.dpr, window.devicePixelRatio || 1));
    if (this.loc) {
      const wasArena = this.arena.visible;
      this.onLocation(this.loc);
      if (wasArena) this.buildArena(this.loc);
    }
  },
  onResize() {
    if (!this.ok) return;
    const v = B.view, Q = D.QUALITY[B.clamp(G.quality, 0, 2)];
    this.renderer.setPixelRatio(Math.min(Q.dpr, window.devicePixelRatio || 1));
    this.renderer.setSize(v.w, v.h, false);
    v.canvas.style.width = v.w + 'px'; v.canvas.style.height = v.h + 'px';
    this.camera.aspect = v.w / v.h; this.camera.updateProjectionMatrix();
    this.vcam.aspect = v.w / v.h; this.vcam.updateProjectionMatrix();
  },
  draw(t, dt) {
    if (!this.ok) return;
    const p = G.player, menu = G.mode === 'menu', inRun = !menu && !!p;
    if (menu) {
      for (const c of this.menuCritters) {
        const a = t * .17 * c.dir + c.seed;
        c.x = Math.cos(a) * c.rad; c.z = Math.sin(a) * c.rad;
        c.face = a + (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        c.y = c.type === 'imp' ? 1.15 + Math.sin(t * 2 + c.seed) * .3 : 0;
      }
    }
    const actors = inRun ? G.enemies : (menu ? this.menuCritters : []);
    if (inRun) {
      const yaw = B.input.look.yaw, pitch = B.input.look.pitch;
      const bob = p.moving ? Math.sin(p.bob * 2) * .055 : Math.sin(t * 1.6) * .018;
      const sway = p.moving ? Math.cos(p.bob) * .035 : 0;
      const sh = G.cam.shake;
      this.camera.position.set(
        p.x + (sh > .01 ? B.rand(-sh, sh) * .35 : 0) + sway * Math.cos(yaw),
        BAL.eyeH + bob - G.cam.dip + (sh > .01 ? B.rand(-sh, sh) * .3 : 0),
        p.z + (sh > .01 ? B.rand(-sh, sh) * .35 : 0) - sway * Math.sin(yaw));
      this.camera.rotation.set(pitch, yaw, (p.moving ? Math.cos(p.bob) * .012 : 0) + (sh > .01 ? B.rand(-sh, sh) * .05 : 0));
      if (Math.abs(this.camera.fov - G.cam.fov) > .05) { this.camera.fov = G.cam.fov; this.camera.updateProjectionMatrix(); }
      this.sky.position.set(p.x, 0, p.z);
      this.stars.position.set(p.x * .3, 0, p.z * .3);
    } else {
      const a = t * .06;
      this.camera.position.set(Math.cos(a) * 26, 7 + Math.sin(t * .3) * 1.4, Math.sin(a) * 26);
      this.camera.rotation.set(-.16, -a + Math.PI / 2, 0);
      if (this.camera.fov !== 72) { this.camera.fov = 72; this.camera.updateProjectionMatrix(); }
      this.sky.position.set(this.camera.position.x, 0, this.camera.position.z);
      this.stars.position.set(0, 0, 0);
    }
    this.stars.rotation.y = t * .008;
    /* враги */
    const byType = { slime: [], imp: [], brute: [], shaman: [] };
    for (const e of actors) (byType[e.type] || byType.slime).push(e);
    const ecol = (this.loc || D.LOCATIONS[0]).ecol;
    for (const type in byType) {
      const list = byType[type], pool = this.pools.enemy[type];
      for (let i = 0; i < list.length; i++) {
        const e = list[i], o = this.pool(pool, () => this.makeEnemy(type), i), g = o.group;
        g.visible = true; g.position.set(e.x, e.y, e.z); g.rotation.y = -e.face + Math.PI / 2;
        g.scale.setScalar(e.r / (type === 'brute' ? 1.4 : type === 'slime' ? .85 : type === 'imp' ? .68 : .8));
        o.mat.color.set(ecol[type]); o.mat.emissive.set(ecol[type]);
        o.mat.emissiveIntensity = .25 + e.flash * 2.4;
        if (o.wings) for (let k = 0; k < 2; k++) o.wings[k].rotation.z = Math.sin(t * 16 + e.seed) * .6 * (k ? 1 : -1);
        if (o.orb) o.orb.scale.setScalar(.2 + B.clamp(1 - e.shootT / .5, 0, 1) * .22);
        if (o.body && type === 'slime') { const w = Math.sin(t * 5 + e.seed) * .09; o.body.scale.set(1 + w, .82 - w, 1 + w); }
        o.aura.visible = !!(e.elite || e.mini);
        if (o.aura.visible) { o.aura.material.color.set(e.mini ? '#ffb02e' : '#ff3fa4'); o.aura.material.opacity = .35 + .18 * Math.sin(t * 6); }
      }
      for (let i = list.length; i < pool.length; i++) pool[i].group.visible = false;
    }
    /* босс */
    if (this.bossObj) this.bossObj.group.visible = false;
    this.bossObj = null;
    if (inRun && G.boss) {
      const b = G.boss, key = b.def.kind;
      if (!this.bosses[key]) this.bosses[key] = this.makeBoss(key, b.def.color, b.def.color2, b.r);
      const o = this.bosses[key]; this.bossObj = o;
      o.group.visible = true;
      o.group.position.set(b.x, Math.sin(b.bob * 2.2) * .18, b.z);
      o.group.rotation.y = -b.face + Math.PI / 2;
      o.mat.emissiveIntensity = .3 + b.flash * 2.5 + (b.phase > 0 ? .25 : 0);
      o.gl.material.opacity = .35 + .15 * Math.sin(t * 4) + b.flash * .4;
      o.spin.forEach((m, i) => { m.rotation.y = t * (.6 + i * .1); });
      this.bossLight.position.set(b.x, b.r * 1.6, b.z);
      this.bossLight.color.set(b.phase > 0 ? '#ff3fa4' : b.def.color);
      this.bossLight.intensity = 2.2 + b.flash * 3;
    } else this.bossLight.intensity = 0;
    /* портал */
    if (inRun && G.portal) {
      const po = G.portal, o = this.portal;
      o.group.visible = true; o.group.position.set(po.x, 0, po.z);
      o.rings.forEach((m, i) => { m.rotation.z = po.t * (1.4 + i * .6) * (i % 2 ? -1 : 1); m.rotation.x = Math.sin(po.t + i) * .3; });
      o.gl.material.opacity = .5 + .2 * Math.sin(po.t * 3);
      o.base.scale.setScalar(3.4 + Math.sin(po.t * 2) * .3);
      this.portalLight.position.set(po.x, 3, po.z); this.portalLight.intensity = 3;
    } else { this.portal.group.visible = false; this.portalLight.intensity = 0; }
    /* приманка */
    const echoOn = inRun && !!G.echo;
    this.echoMesh.visible = echoOn;
    if (echoOn) {
      this.echoMesh.position.set(G.echo.x, .08, G.echo.z);
      this.echoMesh.scale.setScalar(BAL.echoR * (1 + Math.sin(t * 4) * .03));
      this.echoMesh.material.opacity = .25 + .15 * Math.sin(t * 6);
    }
    /* инстансы */
    const I = this.inst;
    let n = 0;
    const gems = inRun ? G.gems : [];
    for (let i = 0; i < gems.length && n < BAL.gemCap; i++, n++) {
      const g = gems[i], s = g.v >= 8 ? .34 : g.v >= 3 ? .26 : .2;
      this.tmpQ.setFromAxisAngle(this.axGem, g.t * 2);
      this.tmpM.compose(this.tmpV.set(g.x, .55 + Math.sin(g.t * 4) * .12, g.z), this.tmpQ, this.tmpS.set(s, s, s));
      I.gem.setMatrixAt(n, this.tmpM);
      I.gem.setColorAt(n, this.tmpC.set(g.v >= 8 ? '#ff3fa4' : g.v >= 3 ? '#3fd9ff' : '#7dff3f'));
    }
    I.gem.count = n; I.gem.instanceMatrix.needsUpdate = true; if (I.gem.instanceColor) I.gem.instanceColor.needsUpdate = true;
    n = 0;
    const coins = inRun ? G.coins : [];
    for (let i = 0; i < coins.length && n < BAL.coinCap; i++, n++) {
      const c = coins[i];
      this.tmpE.set(Math.PI / 2, 0, c.t * 5); this.tmpQ.setFromEuler(this.tmpE);
      this.tmpM.compose(this.tmpV.set(c.x, .5 + Math.sin(c.t * 4) * .1, c.z), this.tmpQ, this.tmpS.set(.22, .05, .22));
      I.coin.setMatrixAt(n, this.tmpM);
    }
    I.coin.count = n; I.coin.instanceMatrix.needsUpdate = true;
    n = 0;
    const bl = inRun ? G.bullets : [];
    for (let i = 0; i < bl.length && n < BAL.bulletCap; i++, n++) {
      const b = bl[i];
      this.tmpQ.identity();
      this.tmpM.compose(this.tmpV.set(b.x, b.y, b.z), this.tmpQ, this.tmpS.set(.3, .3, .3));
      I.bullet.setMatrixAt(n, this.tmpM); I.bullet.setColorAt(n, this.tmpC.set(b.color));
    }
    I.bullet.count = n; I.bullet.instanceMatrix.needsUpdate = true; if (I.bullet.instanceColor) I.bullet.instanceColor.needsUpdate = true;
    let nf = 0, na = 0;
    const sh = inRun ? G.shots : [];
    for (let i = 0; i < sh.length; i++) {
      const s = sh[i];
      if (s.type === 'fire') {
        if (nf >= BAL.shotCap) continue;
        this.tmpQ.setFromAxisAngle(this.axY, t * 6);
        this.tmpM.compose(this.tmpV.set(s.x, s.y, s.z), this.tmpQ, this.tmpS.set(.36, .36, .36));
        I.fire.setMatrixAt(nf, this.tmpM); I.fire.setColorAt(nf, this.tmpC.set('#ff9f43')); nf++;
      } else {
        if (na >= BAL.shotCap) continue;
        this.tmpE.set(0, -Math.atan2(s.vz, s.vx), 0); this.tmpQ.setFromEuler(this.tmpE);
        this.tmpM.compose(this.tmpV.set(s.x, s.y, s.z), this.tmpQ, this.tmpS.set(.62, .12, .12));
        I.arrow.setMatrixAt(na, this.tmpM);
        I.arrow.setColorAt(na, this.tmpC.set(s.type === 'dagger' ? '#e9d5ff' : (s.ally ? '#7dff3f' : '#e8faff'))); na++;
      }
    }
    I.fire.count = nf; I.fire.instanceMatrix.needsUpdate = true; if (I.fire.instanceColor) I.fire.instanceColor.needsUpdate = true;
    I.arrow.count = na; I.arrow.instanceMatrix.needsUpdate = true; if (I.arrow.instanceColor) I.arrow.instanceColor.needsUpdate = true;
    /* тени */
    n = 0;
    this.tmpE.set(-Math.PI / 2, 0, 0); this.tmpQ.setFromEuler(this.tmpE);
    const pushShadow = (x, z, r) => {
      if (n >= 260) return;
      this.tmpM.compose(this.tmpV.set(x, .03, z), this.tmpQ, this.tmpS.set(r, r, r));
      I.shadow.setMatrixAt(n++, this.tmpM);
    };
    for (const e of actors) pushShadow(e.x, e.z, e.r * 1.05);
    if (inRun) {
      for (const b of G.bots) pushShadow(b.x, b.z, .8);
      for (const m of G.minions) pushShadow(m.x, m.z, .55);
      for (const tr of G.turrets) pushShadow(tr.x, tr.z, .6);
      if (G.boss) pushShadow(G.boss.x, G.boss.z, G.boss.r * 1.1);
    }
    I.shadow.count = n; I.shadow.instanceMatrix.needsUpdate = true;
    /* союзники и объекты */
    const bots = inRun ? G.bots : [];
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i], o = this.pool(this.pools.bot, () => this.makeBot(b.color), i);
      o.group.visible = true;
      o.group.position.set(b.x, b.down ? -.6 : Math.abs(Math.sin(b.bob)) * .07, b.z);
      o.group.rotation.y = -b.face + Math.PI / 2;
      o.mat.color.set(b.color); o.mat.emissive.set(b.color); o.mat.emissiveIntensity = .3 + b.flash * 2;
      o.down.visible = b.down; o.down.rotation.z = t * 3;
      o.ring.material.opacity = b.down ? .25 : .55;
    }
    for (let i = bots.length; i < this.pools.bot.length; i++) this.pools.bot[i].group.visible = false;
    const mins = inRun ? G.minions : [];
    for (let i = 0; i < mins.length; i++) {
      const m = mins[i], o = this.pool(this.pools.minion, () => this.makeMinion(), i);
      o.group.visible = true;
      o.group.position.set(m.x, Math.abs(Math.sin(t * 9 + m.seed)) * .08, m.z);
      o.group.rotation.y = -m.face + Math.PI / 2;
    }
    for (let i = mins.length; i < this.pools.minion.length; i++) this.pools.minion[i].group.visible = false;
    const trs = inRun ? G.turrets : [];
    for (let i = 0; i < trs.length; i++) {
      const tr = trs[i], o = this.pool(this.pools.turret, () => this.makeTurret(), i);
      o.group.visible = true; o.group.position.set(tr.x, 0, tr.z); o.group.rotation.y = -tr.face + Math.PI / 2;
    }
    for (let i = trs.length; i < this.pools.turret.length; i++) this.pools.turret[i].group.visible = false;
    const drops = inRun ? G.drops : [];
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i], o = this.pool(this.pools.drop, () => this.makeDrop(), i);
      o.group.visible = true; o.group.position.set(d.x, Math.sin(d.t * 3) * .1, d.z); o.group.rotation.y = t * 1.2;
      o.heart.visible = d.kind === 'heart'; o.chest.visible = d.kind === 'chest';
      o.gl.material.color.set(d.kind === 'heart' ? '#ff4d6d' : '#ffb02e');
      o.gl.material.opacity = .45 + .2 * Math.sin(t * 4);
    }
    for (let i = drops.length; i < this.pools.drop.length; i++) this.pools.drop[i].group.visible = false;
    /* телеграфы */
    const tg = inRun ? G.telegraphs : [];
    for (let i = 0; i < tg.length; i++) {
      const q = tg[i], o = this.pool(this.pools.tele, () => this.makeTele(), i), k = B.clamp(q.t / q.dur, 0, 1);
      o.group.visible = true; o.group.position.set(q.x, 0, q.z);
      const circ = q.shape === 'circle';
      o.disc.visible = circ; o.ring.visible = circ; o.line.visible = !circ;
      if (circ) {
        o.disc.scale.setScalar(q.r); o.ring.scale.setScalar(Math.max(.01, q.r * (.2 + .8 * k)));
        o.disc.material.opacity = .14 + .1 * Math.sin(t * 20);
        o.ring.material.color.set(q.color);
        o.group.rotation.y = 0;
      } else {
        o.group.rotation.y = -q.ang;
        o.line.scale.set(q.len, q.w, 1); o.line.position.set(q.len / 2, .05, 0);
        o.line.material.opacity = .18 + .16 * k; o.line.material.color.set(q.color);
      }
    }
    for (let i = tg.length; i < this.pools.tele.length; i++) this.pools.tele[i].group.visible = false;
    /* взмахи */
    const sl = inRun ? G.slashes : [];
    for (let i = 0; i < sl.length; i++) {
      const s = sl[i];
      let m = this.pools.slash[i];
      if (!m) { m = new T.Mesh(this.slashGeo(s.arc), this.fxMat('#ffd68c', .8)); this.scene.add(m); this.pools.slash[i] = m; }
      const ak = s.arc.toFixed(1);
      if (m.userData.arc !== ak) { m.geometry = this.slashGeo(s.arc); m.userData.arc = ak; }
      const k = B.clamp(s.t / s.ttl, 0, 1);
      m.visible = true; m.position.set(s.x, 1.1, s.z); m.rotation.y = -s.ang;
      m.scale.setScalar(s.range * (.7 + .3 * k));
      m.material.color.set(s.ally ? '#a0ffc8' : (s.wide ? '#bef0ff' : '#ffd68c'));
      m.material.opacity = (1 - k) * .8;
    }
    for (let i = sl.length; i < this.pools.slash.length; i++) this.pools.slash[i].visible = false;
    /* новы */
    const nv = inRun ? G.novas : [];
    for (let i = 0; i < nv.length; i++) {
      const q = nv[i], o = this.pool(this.pools.nova, () => this.makeNova(), i);
      const k = B.clamp(q.t / q.ttl, 0, 1), r = Math.max(.01, q.max * (1 - Math.pow(1 - k, 3)));
      const col = q.toxic ? '#10b981' : q.hostile ? '#ff4d6d' : '#7dd3fc';
      o.group.visible = true; o.group.position.set(q.x, 0, q.z);
      o.ring.scale.setScalar(r); o.disc.scale.setScalar(r);
      o.ring.material.color.set(col); o.disc.material.color.set(col);
      o.ring.material.opacity = 1 - k; o.disc.material.opacity = (1 - k) * .14;
    }
    for (let i = nv.length; i < this.pools.nova.length; i++) this.pools.nova[i].group.visible = false;
    /* молнии */
    const zp = inRun ? G.zaps : [];
    for (let i = 0; i < zp.length; i++) {
      const z = zp[i], l = this.pool(this.pools.zap, () => this.makeZap(), i);
      const arr = l.geometry.attributes.position.array;
      let n2 = 0;
      for (let k = 0; k < z.pts.length - 1 && n2 < 46; k++) {
        const a = z.pts[k], b = z.pts[k + 1];
        for (let s2 = 0; s2 < 3 && n2 < 46; s2++) {
          const f0 = s2 / 3, f1 = (s2 + 1) / 3;
          const jx = s2 ? B.rand(-.4, .4) : 0, jy = s2 ? B.rand(-.3, .3) : 0, jz = s2 ? B.rand(-.4, .4) : 0;
          arr[n2 * 3] = B.lerp(a.x, b.x, f0) + jx; arr[n2 * 3 + 1] = B.lerp(a.y, b.y, f0) + jy; arr[n2 * 3 + 2] = B.lerp(a.z, b.z, f0) + jz; n2++;
          arr[n2 * 3] = B.lerp(a.x, b.x, f1); arr[n2 * 3 + 1] = B.lerp(a.y, b.y, f1); arr[n2 * 3 + 2] = B.lerp(a.z, b.z, f1); n2++;
        }
      }
      l.geometry.attributes.position.needsUpdate = true;
      l.geometry.setDrawRange(0, n2);
      l.material.opacity = 1 - z.t / z.ttl;
      l.visible = true;
    }
    for (let i = zp.length; i < this.pools.zap.length; i++) this.pools.zap[i].visible = false;
    /* орбиты */
    const blades = [];
    if (inRun) for (const w of G.weapons) if (w.id === 'orbit' && w.blades) for (const b of w.blades) blades.push(b);
    for (let i = 0; i < blades.length; i++) {
      const b = blades[i], m = this.pool(this.pools.blade, () => this.makeBlade(), i);
      m.visible = true; m.position.set(b.x, b.y, b.z); m.rotation.set(Math.PI / 2, 0, b.a * 3);
    }
    for (let i = blades.length; i < this.pools.blade.length; i++) this.pools.blade[i].visible = false;
    /* частицы */
    const Q = D.QUALITY[B.clamp(G.quality, 0, 2)];
    const sp = I.spark.geometry.attributes, gp = I.glowP.geometry.attributes;
    let ns = 0, ng = 0, nr = 0;
    const maxSpark = Math.min(780, Q.particles);
    for (const q of B.fx.p) {
      const k = B.clamp(q.t / q.ttl, 0, 1);
      if (q.type === 'ring') {
        const m = this.pool(this.pools.ring, () => this.makeRing(), nr++);
        m.visible = true; m.position.set(q.x, q.y + .06, q.z);
        m.scale.setScalar(Math.max(.01, q.size * (1 - Math.pow(1 - k, 3))));
        m.material.color.set(q.color); m.material.opacity = 1 - k;
        continue;
      }
      this.tmpC.set(q.color);
      if (q.type === 'glow') {
        if (ng >= 300) continue;
        gp.position.array[ng * 3] = q.x; gp.position.array[ng * 3 + 1] = q.y; gp.position.array[ng * 3 + 2] = q.z;
        const f = (1 - k) * .9;
        gp.color.array[ng * 3] = this.tmpC.r * f; gp.color.array[ng * 3 + 1] = this.tmpC.g * f; gp.color.array[ng * 3 + 2] = this.tmpC.b * f; ng++;
      } else {
        if (ns >= maxSpark) continue;
        sp.position.array[ns * 3] = q.x; sp.position.array[ns * 3 + 1] = q.y; sp.position.array[ns * 3 + 2] = q.z;
        const f = 1 - k;
        sp.color.array[ns * 3] = this.tmpC.r * f; sp.color.array[ns * 3 + 1] = this.tmpC.g * f; sp.color.array[ns * 3 + 2] = this.tmpC.b * f; ns++;
      }
    }
    for (let i = nr; i < this.pools.ring.length; i++) this.pools.ring[i].visible = false;
    I.spark.geometry.setDrawRange(0, ns); sp.position.needsUpdate = true; sp.color.needsUpdate = true;
    I.glowP.geometry.setDrawRange(0, ng); gp.position.needsUpdate = true; gp.color.needsUpdate = true;
    /* viewmodel */
    if (inRun && G.weapons.length) {
      this.setVM(G.weapons[0].id);
      const kick = G.vmKick || 0;
      const bob = p.moving ? Math.sin(p.bob * 2) * .022 : Math.sin(t * 1.5) * .008;
      const sway = p.moving ? Math.cos(p.bob) * .018 : 0;
      B.input.swayX *= Math.exp(-6 * dt); B.input.swayY *= Math.exp(-6 * dt);
      this.vmRoot.position.set(sway + B.input.swayX, bob + B.input.swayY - kick * .05, kick * .12);
      this.vmRoot.rotation.set(-kick * .5 + B.input.swayY * 1.4, B.input.swayX * 1.6, sway * .8);
      this.vmRoot.visible = true;
    } else this.vmRoot.visible = false;
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (this.vmRoot.visible) { this.renderer.clearDepth(); this.renderer.render(this.vscene, this.vcam); }
  },
  project(x, y, z) { return this.proj.set(x, y, z).project(this.camera); }
};

/* ============================ ОВЕРЛЕЙ ============================ */
const OV = {
  rc: null, radarC: null, radarT: 0,
  init() { this.rc = $('radar'); if (this.rc) this.radarC = this.rc.getContext('2d'); },
  draw(t, dt) {
    const v = B.view, c = v.octx;
    if (!c) return;
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    c.clearRect(0, 0, v.w, v.h);
    const p = G.player;
    if (G.mode === 'menu' || !p || !R.ok) return;
    const cx = v.w / 2, cy = v.h / 2;
    const spread = 5 + (G.vmKick || 0) * 9 + (p.moving ? 3 : 0);
    const hit = G.hitMark > 0, kill = G.killMark > 0;
    c.strokeStyle = kill ? '#ff4655' : hit ? '#ffb02e' : 'rgba(244,239,255,.85)';
    c.lineWidth = kill ? 3 : 2; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, dx = Math.cos(a), dy = Math.sin(a);
      c.beginPath(); c.moveTo(cx + dx * spread, cy + dy * spread); c.lineTo(cx + dx * (spread + 7), cy + dy * (spread + 7)); c.stroke();
    }
    c.fillStyle = kill ? '#ff4655' : 'rgba(244,239,255,.9)';
    c.beginPath(); c.arc(cx, cy, 1.7, 0, B.TAU); c.fill();
    if (hit) {
      c.strokeStyle = kill ? 'rgba(255,70,85,.9)' : 'rgba(255,176,46,.85)'; c.lineWidth = 2.4;
      const r = 13 + (1 - G.hitMark / .16) * 7;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5)); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
      }
    }
    if (G.hurtDirT > 0) {
      const rel = B.angDiff(-B.input.look.yaw - Math.PI / 2, G.hurtDir);
      c.save(); c.translate(cx, cy); c.rotate(rel - Math.PI / 2);
      c.globalAlpha = G.hurtDirT * .8;
      const grd = c.createLinearGradient(0, -110, 0, -190);
      grd.addColorStop(0, 'rgba(255,70,85,0)'); grd.addColorStop(1, 'rgba(255,70,85,.85)');
      c.fillStyle = grd;
      c.beginPath(); c.arc(0, 0, 190, -Math.PI / 2 - .42, -Math.PI / 2 + .42); c.arc(0, 0, 110, -Math.PI / 2 + .42, -Math.PI / 2 - .42, true); c.closePath(); c.fill();
      c.restore(); c.globalAlpha = 1;
    }
    c.textAlign = 'center';
    for (const f of B.fx.f) {
      const pr = R.project(f.x, f.y, f.z);
      if (pr.z > 1) continue;
      const x = (pr.x * .5 + .5) * v.w, y = (-pr.y * .5 + .5) * v.h;
      if (x < -60 || x > v.w + 60 || y < -40 || y > v.h + 40) continue;
      const k = B.clamp(f.t / f.ttl, 0, 1);
      const dist = Math.hypot(f.x - p.x, f.z - p.z);
      const size = (f.big ? 24 : 17) * B.clamp(14 / Math.max(4, dist), .5, 1.5) * (k < .15 ? 1 + (.15 - k) * 2.4 : 1);
      c.font = '900 ' + size.toFixed(1) + 'px Rubik,sans-serif';
      c.globalAlpha = 1 - k * k;
      c.strokeStyle = 'rgba(6,3,14,.9)'; c.lineWidth = 4; c.strokeText(f.str, x, y);
      c.fillStyle = f.color; c.fillText(f.str, x, y);
    }
    c.globalAlpha = 1;
    const targets = [];
    if (G.portal) targets.push({ x: G.portal.x, y: 2.5, z: G.portal.z, c: '#ffb02e', label: 'ПОРТАЛ' });
    if (G.boss) targets.push({ x: G.boss.x, y: G.boss.r * 2, z: G.boss.z, c: '#ff3fa4', label: 'БОСС' });
    for (const e of G.enemies) if (e.elite || e.mini) targets.push({ x: e.x, y: e.r * 2, z: e.z, c: e.mini ? '#ffb02e' : '#ff3fa4', label: e.mini ? 'СТРАЖ' : 'ЭЛИТА' });
    for (const b of G.bots) if (b.down) targets.push({ x: b.x, y: 1.4, z: b.z, c: '#7dff3f', label: b.name });
    for (const tg of targets) {
      const pr = R.project(tg.x, tg.y, tg.z);
      const behind = pr.z > 1;
      let sx = (pr.x * .5 + .5) * v.w, sy = (-pr.y * .5 + .5) * v.h;
      if (behind) { sx = v.w - sx; sy = v.h + 60; }
      if (!behind && sx > 60 && sx < v.w - 60 && sy > 90 && sy < v.h - 90) continue;
      const a = Math.atan2(sy - cy, sx - cx);
      const mx = Math.min(v.w / 2 - 54, v.h / 2 - 74);
      const px = B.clamp(cx + Math.cos(a) * mx * 1.35, 46, v.w - 46);
      const py = B.clamp(cy + Math.sin(a) * mx, 92, v.h - 78);
      c.save(); c.translate(px, py); c.rotate(a);
      c.fillStyle = tg.c; c.globalAlpha = .85 + .15 * Math.sin(t * 5);
      c.beginPath(); c.moveTo(15, 0); c.lineTo(-7, -9); c.lineTo(-7, 9); c.closePath(); c.fill();
      c.restore(); c.globalAlpha = 1;
      c.font = '900 10px Rubik,sans-serif';
      const dist = Math.round(Math.hypot(tg.x - p.x, tg.z - p.z)) + 'м';
      c.strokeStyle = 'rgba(6,3,14,.9)'; c.lineWidth = 3;
      c.strokeText(tg.label + ' ' + dist, px, py + 24); c.fillStyle = tg.c; c.fillText(tg.label + ' ' + dist, px, py + 24);
    }
    const lowHp = p.hp < G.stats.maxhp * .3 && G.dying <= 0;
    if (G.hurtFlash > 0 || lowHp) {
      const a = G.hurtFlash * .4 + (lowHp ? .1 + .06 * Math.sin(t * 6) : 0);
      const gr = c.createRadialGradient(cx, cy, Math.min(v.w, v.h) * .28, cx, cy, Math.hypot(v.w, v.h) * .6);
      gr.addColorStop(0, 'rgba(255,40,60,0)'); gr.addColorStop(1, 'rgba(255,40,60,' + a.toFixed(3) + ')');
      c.fillStyle = gr; c.fillRect(0, 0, v.w, v.h);
    }
    if (G.combo >= 8) {
      const a = Math.min(.16, G.combo / 300);
      const gr = c.createRadialGradient(cx, cy, Math.min(v.w, v.h) * .35, cx, cy, Math.hypot(v.w, v.h) * .6);
      gr.addColorStop(0, 'rgba(255,176,46,0)'); gr.addColorStop(1, 'rgba(255,176,46,' + a.toFixed(3) + ')');
      c.fillStyle = gr; c.fillRect(0, 0, v.w, v.h);
    }
    this.radarT -= dt;
    if (this.radarT <= 0) { this.radarT = .05; this.radar(t); }
  },
  radar(t) {
    const cv = this.rc, c = this.radarC;
    if (!cv || !c) return;
    const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, p = G.player;
    c.clearRect(0, 0, W, H);
    if (!p) return;
    const sc = (W / 2 - 6) / BAL.radarRange;
    c.save();
    c.beginPath(); c.arc(cx, cy, W / 2 - 2, 0, B.TAU); c.clip();
    c.fillStyle = 'rgba(8,4,18,.5)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(139,92,246,.28)'; c.lineWidth = 1;
    for (const r of [.33, .66, 1]) { c.beginPath(); c.arc(cx, cy, (W / 2 - 6) * r, 0, B.TAU); c.stroke(); }
    c.beginPath(); c.moveTo(cx, 4); c.lineTo(cx, H - 4); c.moveTo(4, cy); c.lineTo(W - 4, cy); c.stroke();
    c.fillStyle = 'rgba(63,217,255,.12)';
    c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, W / 2 - 6, -Math.PI / 2 - .62, -Math.PI / 2 + .62); c.closePath(); c.fill();
    const yaw = B.input.look.yaw, cs = Math.cos(-yaw), sn = Math.sin(-yaw);
    const put = (x, z, r, col, sq) => {
      const dx = x - p.x, dz = z - p.z;
      const px = cx + (dx * cs - dz * sn) * sc, py = cy + (dx * sn + dz * cs) * sc;
      if (Math.abs(px - cx) > W / 2 - 4 || Math.abs(py - cy) > H / 2 - 4) return;
      c.fillStyle = col;
      if (sq) c.fillRect(px - r, py - r, r * 2, r * 2);
      else { c.beginPath(); c.arc(px, py, r, 0, B.TAU); c.fill(); }
    };
    const lootStep = G.gems.length > 70 ? 3 : 1;
    for (let i = 0; i < G.gems.length; i += lootStep) put(G.gems[i].x, G.gems[i].z, 1.4, 'rgba(125,255,63,.75)');
    for (let i = 0; i < G.coins.length; i += lootStep) put(G.coins[i].x, G.coins[i].z, 1.4, 'rgba(255,209,102,.8)');
    for (const e of G.enemies) put(e.x, e.z, e.mini ? 4 : e.elite ? 3.4 : 2.2, e.mini ? '#ffb02e' : e.elite ? '#ff3fa4' : '#ff4655');
    for (const b of G.bots) put(b.x, b.z, 3, b.down ? '#7dff3f' : b.color, true);
    if (G.portal) { c.globalAlpha = .6 + .4 * Math.sin(t * 4); put(G.portal.x, G.portal.z, 5, '#ffb02e', true); c.globalAlpha = 1; }
    if (G.boss) put(G.boss.x, G.boss.z, 6, '#ff3fa4');
    if (G.echo) put(G.echo.x, G.echo.z, 4, '#8b5cf6', true);
    c.fillStyle = '#f4efff';
    c.beginPath(); c.moveTo(cx, cy - 6); c.lineTo(cx - 4.5, cy + 5); c.lineTo(cx + 4.5, cy + 5); c.closePath(); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(139,92,246,.55)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(cx, cy, W / 2 - 2, 0, B.TAU); c.stroke();
  }
};

/* ============================ UI ============================ */
const U = B.ui = {
  el: {}, acc: 0, achQ: [], achT: 0,
  init() {
    const ids = ['hud','xpfill','lvlbadge','heroicon','heroname','hpfill','hptext','locname','timer','phasechip','goldv','killv','speedbtn','sndbtn','pausebtn','bossbar','bossname','bossfill','bosspips','buildrow','dashui','dashring','announce','joybase','joyknob','dashbtn','lockhint','menu','menusnd','records','copybuild','achbtn','achmodal','achgrid','achclose','achcount','achfill','achtoast','achtoasticon','achtoastname','heroes','locs','diffs','dailybtn','dailyinfo','cursebtn','botminus','botplus','botcount','botinfo','startbtn','buildchip','buildclear','campgold','camp','resetbtn','levelup','lutitle','lusub','cards','rerollbtn','pause','pausebuild','pausespeed','pausequality','sensrange','sensval','pausesnd','resumebtn','restartbtn','menubtn','end','endicon','endtitle','endsub','endstats','endmemory','endbtns','fade','cheatstoggle','cheats','closecheats','cheatslist','cheatbadge','curse','curseicon','cursename','cursedesc','cursereward','curseaccept','cursedecline','cursereroll'];
    for (const id of ids) this.el[id] = $(id);
    if (window.matchMedia && matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
    try {
      const m = location.hash.match(/b=([^&]+)/);
      if (m) {
        const p = G.parseCode(decodeURIComponent(m[1]));
        if (p) { G.sel.hero = p.hero; G.sel.loc = Math.min(p.loc, Math.max(0, B.save.unlocked - 1)); G.pendingBuild = p.build; }
      }
    } catch (e) {}
    this.buildHeroes(); this.buildLocs(); this.buildDiffs(); this.buildCamp(); this.buildRecords();
    this.buildPauseSpeed(); this.buildQuality(); this.buildCheats(); this.buildAch(); this.syncBots();
    this.el.startbtn.onclick = () => this.startGame();
    this.el.pausebtn.onclick = () => { B.audio.play('ui'); G.pause(); };
    this.el.resumebtn.onclick = () => { B.audio.play('ui'); G.resume(); };
    this.el.restartbtn.onclick = () => { B.audio.play('ui'); G.restart(); if (G.mode === 'run') B.input.lock2(); };
    this.el.menubtn.onclick = () => { B.audio.play('ui'); G.toMenu(); };
    this.el.rerollbtn.onclick = () => G.reroll();
    const toggleSnd = () => { B.audio.ensure(); B.audio.setMuted(!B.audio.muted); B.audio.play('ui'); };
    this.el.sndbtn.onclick = toggleSnd; this.el.menusnd.onclick = toggleSnd; this.el.pausesnd.onclick = toggleSnd;
    this.el.speedbtn.onclick = () => {
      const arr = [1, 1.5, 2];
      G.speed = arr[(arr.indexOf(G.speed) + 1) % arr.length];
      B.save.speed = G.speed; B.persist(); this.syncSpeed(); B.audio.play('ui');
    };
    this.el.sensrange.value = String(Math.round(B.input.sens * 100));
    this.el.sensval.textContent = B.input.sens.toFixed(2);
    this.el.sensrange.oninput = () => {
      const s = B.clamp(+this.el.sensrange.value / 100, .2, 2.6);
      B.input.sens = s; B.save.sens = s; B.persist();
      this.el.sensval.textContent = s.toFixed(2);
    };
    this.el.resetbtn.onclick = () => {
      if (!confirm('Сбросить весь прогресс: золото, лагерь, кузню, локации, достижения и рекорды?')) return;
      const muted = B.audio.muted;
      try { localStorage.removeItem('bonkstorm3d_v1'); } catch (e) {}
      B.save = B.defaults(); B.save.muted = muted; B.persist();
      G.sel.diff = 1; G.sel.loc = 0; G.sel.bots = 0; G.speed = 1; B.input.sens = 1;
      this.el.sensrange.value = '100'; this.el.sensval.textContent = '1.00';
      this.buildLocs(); this.buildDiffs(); this.buildCamp(); this.buildRecords(); this.buildAch();
      this.syncSpeed(); this.syncSound(); this.syncBots(); B.audio.play('ui');
    };
    this.el.dashbtn.addEventListener('pointerdown', e => { e.stopPropagation(); B.input.dash = true; });
    this.el.cheatstoggle.onclick = () => { this.buildCheats(); this.el.cheats.classList.remove('hidden'); B.audio.play('ui'); };
    this.el.closecheats.onclick = () => { this.el.cheats.classList.add('hidden'); B.audio.play('ui'); };
    this.el.achbtn.onclick = () => { this.buildAch(); this.el.achmodal.classList.remove('hidden'); B.audio.play('ui'); };
    this.el.achclose.onclick = () => { this.el.achmodal.classList.add('hidden'); B.audio.play('ui'); };
    this.el.curseaccept.onclick = () => G.acceptCurse();
    this.el.cursedecline.onclick = () => G.declineCurse();
    this.el.cursereroll.onclick = () => G.rerollCurse();
    this.el.dailybtn.onclick = () => {
      G.sel.daily = !G.sel.daily;
      if (G.sel.daily) { G.sel.loc = 0; G.sel.diff = 1; }
      B.audio.play('ui'); this.syncDaily(); this.buildLocs(); this.buildDiffs(); this.syncBuildChip(); this.syncBots();
    };
    this.el.cursebtn.onclick = () => { G.sel.curse = !G.sel.curse; B.audio.play('ui'); this.syncDaily(); };
    this.el.botminus.onclick = () => { G.sel.bots = B.clamp(G.sel.bots - 1, 0, 4); B.save.bots = G.sel.bots; B.persist(); B.audio.play('ui'); this.syncBots(); };
    this.el.botplus.onclick = () => { G.sel.bots = B.clamp(G.sel.bots + 1, 0, 4); B.save.bots = G.sel.bots; B.persist(); B.audio.play('ui'); this.syncBots(); };
    this.el.copybuild.onclick = () => {
      const code = G.lastCode || (G.sel.hero + '|' + (D.HEROES.find(h => h.id === G.sel.hero) || D.HEROES[0]).weapon + ':1||' + G.sel.loc);
      this.copyText(this.shareUrl(code));
    };
    this.el.buildclear.onclick = () => {
      G.pendingBuild = null;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      this.syncBuildChip(); B.audio.play('ui');
    };
    this.syncSound(); this.syncSpeed(); this.syncDaily(); this.syncBuildChip(); this.syncAchCount(); this.syncLockHint();
    B.input.onAction = code => {
      const cheatsOpen = !this.el.cheats.classList.contains('hidden');
      const achOpen = !this.el.achmodal.classList.contains('hidden');
      if (code === 'Escape' || code === 'KeyP') {
        if (cheatsOpen) { this.el.cheats.classList.add('hidden'); return; }
        if (achOpen) { this.el.achmodal.classList.add('hidden'); return; }
        if (G.mode === 'run') G.pause(); else if (G.mode === 'pause') G.resume();
      } else if (code === 'KeyM') { B.audio.ensure(); B.audio.setMuted(!B.audio.muted); }
      else if ((G.mode === 'levelup' || G.mode === 'rune') && ['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(code)) {
        G.applyCard(parseInt(code.slice(-1), 10) - 1);
      } else if (code === 'Enter' && !cheatsOpen && !achOpen) {
        B.audio.ensure();
        if (G.mode === 'menu') this.startGame();
        else if (G.mode === 'curse') G.acceptCurse();
        else if (G.mode === 'over') { G.restart(); B.input.lock2(); }
        else if (G.mode === 'win') { G.nextLocation(); B.input.lock2(); }
      }
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'run') G.pause(); });
  },
  startGame() {
    B.audio.ensure(); B.audio.play('ui');
    const opts = { daily: G.sel.daily };
    if (!G.sel.daily && G.pendingBuild) { opts.build = G.pendingBuild; G.pendingBuild = null; }
    G.startRun(G.sel.hero, G.sel.loc, G.sel.diff, opts);
    this.syncBuildChip();
    if (G.mode === 'run') B.input.lock2();
  },
  shareUrl(code) {
    try { if (location.protocol.indexOf('http') === 0) return location.origin + location.pathname + '#b=' + code; } catch (e) {}
    return '#b=' + code;
  },
  copyText(txt) {
    const done = () => this.announce('📋 Код билда скопирован<small>вставь в пост или другу — ссылка повторит сборку</small>', 'good');
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
      } catch (e) { this.announce('Не удалось скопировать 😔', 'danger'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback);
    else fallback();
  },
  syncLockHint() {
    const show = G.mode === 'run' && !B.input.locked && !document.body.classList.contains('touch');
    this.el.lockhint.classList.toggle('hidden', !show);
  },
  syncBots() {
    const n = G.sel.daily ? 0 : G.sel.bots;
    this.el.botcount.textContent = String(n);
    this.el.botminus.disabled = G.sel.daily || G.sel.bots <= 0;
    this.el.botplus.disabled = G.sel.daily || G.sel.bots >= 4;
    if (G.sel.daily) { this.el.botinfo.innerHTML = 'В ежедневном забеге отряд отключён — все условия равны.'; return; }
    if (!n) { this.el.botinfo.innerHTML = 'Одиночный забег. Добавь до <b>4 помощников</b> — они сами бьют врагов, а павших можно поднять, встав рядом.'; return; }
    this.el.botinfo.innerHTML = 'Отряд: <b>' + D.BOTS.slice(0, n).map(b => b.name).join(', ') + '</b><br>Павшего подними, встав рядом на ' + BAL.botReviveTime.toFixed(1) + ' с (или сам встанет через ' + BAL.botDownTime + ' с).';
  },
  syncDaily() {
    const t = B.dailyToday(), d = B.dailyLoad();
    this.el.dailybtn.textContent = G.sel.daily ? '🗓️ Ежедневный: ВКЛ' : '🗓️ Ежедневный: ВЫКЛ';
    this.el.dailybtn.classList.toggle('daily-on', G.sel.daily);
    this.el.cursebtn.classList.toggle('curse-on', G.sel.curse);
    this.el.cursebtn.textContent = G.sel.curse ? '🕯️ Проклятие: гарантировано' : '🕯️ Рискнуть проклятием';
    this.el.cursebtn.disabled = G.sel.daily;
    const best = (d.seed === t.seed && d.best.lvl) ? 'лучший сегодня: ур.' + d.best.lvl + ' • ' + d.best.kills + ' 💀 • ' + d.best.locs + ' 🗺️' : 'сегодня ещё никто не играл — будь первым';
    const E = D.ECHOES[t.seed % D.ECHOES.length];
    this.el.dailyinfo.innerHTML = 'Сид дня <b>#' + t.seed + '</b> (' + t.label + ', МСК) • ' + best +
      '<br>Эхо дня: <b>' + E.icon + ' ' + E.name + '</b> — ' + E.desc + ' (только обычные забеги).' +
      '<br>Ежедневный: Руины, Обычный, без лагеря/кузни/читов/отряда.';
  },
  syncBuildChip() { this.el.buildchip.classList.toggle('hidden', !(G.pendingBuild && !G.sel.daily && G.mode === 'menu')); },
  buildCheats() {
    const wrap = this.el.cheatslist; wrap.innerHTML = '';
    for (const ch of D.CHEATS) {
      const row = document.createElement('div'); row.className = 'cheat-row';
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox'; input.checked = !!G.cheats[ch.id];
      input.onchange = () => { G.cheats[ch.id] = input.checked; B.audio.play('ui'); this.syncCheatBadge(); };
      const box = document.createElement('div');
      box.innerHTML = '<b>' + ch.name + '</b><br><small style="color:var(--muted)">' + ch.desc + '</small>';
      label.appendChild(input); label.appendChild(box);
      row.appendChild(label); wrap.appendChild(row);
    }
  },
  syncCheatBadge() { this.el.cheatbadge.classList.toggle('hidden', !(!G.daily && Object.keys(G.cheats).some(k => G.cheats[k]))); },
  buildAch() {
    const wrap = this.el.achgrid; wrap.innerHTML = '';
    let n = 0;
    for (const a of D.ACHIEVEMENTS) {
      const on = !!B.save.ach[a.id]; if (on) n++;
      const div = document.createElement('div');
      div.className = 'achit' + (on ? ' on' : '');
      div.innerHTML = '<div class="ai">' + (on ? a.icon : '🔒') + '</div><div><div class="an">' + a.name + '</div><div class="ad">' + a.desc + '</div></div>';
      wrap.appendChild(div);
    }
    this.el.achcount.textContent = n + ' / ' + D.ACHIEVEMENTS.length;
    this.el.achfill.style.width = (n / D.ACHIEVEMENTS.length * 100) + '%';
  },
  syncAchCount() {
    let n = 0;
    for (const a of D.ACHIEVEMENTS) if (B.save.ach[a.id]) n++;
    this.el.achbtn.textContent = '🏅 Достижения ' + n + '/' + D.ACHIEVEMENTS.length;
    if (!this.el.achmodal.classList.contains('hidden')) this.buildAch();
  },
  achToast(a) { this.achQ.push(a); },
  buildHeroes() {
    const wrap = this.el.heroes; wrap.innerHTML = '';
    for (const h of D.HEROES) {
      const div = document.createElement('div');
      div.className = 'hero' + (G.sel.hero === h.id ? ' on' : '');
      const w = D.WEAPONS[h.weapon];
      div.innerHTML = '<div class="hicon">' + h.icon + '</div>' +
        '<div class="hname">' + h.name + '</div><div class="htag">' + h.tag + '</div>' +
        '<div class="hwep">' + w.icon + ' ' + w.name + '</div>' +
        '<div class="hpas"><b style="color:' + h.color + '">' + h.passiveName + ':</b> ' + h.passiveDesc + '</div>' +
        '<div class="hstats">' +
        '<div class="hstat"><b>HP</b><div class="hbar"><i style="width:' + Math.round(h.hp / 130 * 100) + '%;background:linear-gradient(90deg,#39d353,#7dff3f)"></i></div></div>' +
        '<div class="hstat"><b>Бег</b><div class="hbar"><i style="width:' + Math.round(h.spd / 16.2 * 100) + '%;background:linear-gradient(90deg,#3fd9ff,#8b5cf6)"></i></div></div>' +
        '</div>';
      div.onclick = () => { G.sel.hero = h.id; B.audio.play('ui'); this.buildHeroes(); };
      wrap.appendChild(div);
    }
  },
  buildLocs() {
    const wrap = this.el.locs; wrap.innerHTML = '';
    D.LOCATIONS.forEach((l, i) => {
      const dailyLock = G.sel.daily && i > 0;
      const locked = (i + 1 > B.save.unlocked) || dailyLock;
      if (locked && G.sel.loc === i && !dailyLock) G.sel.loc = 0;
      const div = document.createElement('div');
      div.className = 'loc' + (G.sel.loc === i && !dailyLock ? ' on' : '') + (locked ? ' lock' : '');
      const note = dailyLock ? 'ежедневный старт — только Руины' : (i + 1 > B.save.unlocked ? 'победите босса предыдущей' : l.boss.name + ' • ' + B.fmt(l.dur));
      div.innerHTML = '<div class="li">' + (locked ? '🔒' : l.icon) + '</div><div><div class="ln">' + l.name + '</div><div class="ld">' + note + '</div></div>';
      if (!locked) div.onclick = () => { G.sel.loc = i; B.audio.play('ui'); this.buildLocs(); };
      wrap.appendChild(div);
    });
  },
  buildDiffs() {
    const wrap = this.el.diffs; wrap.innerHTML = '';
    D.DIFFS.forEach((d, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = G.sel.diff === i ? 'on' : '';
      b.textContent = d.icon + ' ' + d.n;
      b.disabled = G.sel.daily && i !== 1;
      b.onclick = () => { G.sel.diff = i; B.save.diff = i; B.persist(); B.audio.play('ui'); this.buildDiffs(); };
      wrap.appendChild(b);
    });
  },
  buildCamp() {
    this.el.campgold.textContent = '🪙 ' + B.save.gold;
    const wrap = this.el.camp; wrap.innerHTML = '';
    const mkRow = (icon, name, desc, lvl, max, cost, onBuy) => {
      const div = document.createElement('div'); div.className = 'camp-it';
      let pips = '';
      for (let i = 0; i < max; i++) pips += '<i class="' + (i < lvl ? 'on' : '') + '"></i>';
      div.innerHTML = '<div class="ci">' + icon + '</div><div class="cb"><div class="cn">' + name + '</div><div class="cd">' + desc + '</div><div class="pips">' + pips + '</div></div>';
      const btn = document.createElement('button'); btn.type = 'button';
      const maxed = lvl >= max;
      btn.className = 'buy' + (maxed ? ' max' : '');
      btn.textContent = maxed ? 'МАКС' : '🪙 ' + cost;
      btn.disabled = maxed || B.save.gold < cost;
      btn.onclick = () => { if (maxed || B.save.gold < cost) return; B.save.gold -= cost; onBuy(); B.persist(); B.audio.play('coin'); this.buildCamp(); };
      div.appendChild(btn); wrap.appendChild(div);
    };
    for (const m of D.META) {
      const lvl = B.save.meta[m.id] | 0;
      mkRow(m.icon, m.n, m.d, lvl, m.max, D.META_COST(lvl), () => { B.save.meta[m.id] = lvl + 1; });
    }
    const head = document.createElement('div'); head.className = 'forgehead';
    head.textContent = '⚒️ Кузня — вечная заточка оружия (+5% урона за уровень)';
    wrap.appendChild(head);
    for (const id in D.WEAPONS) {
      const w = D.WEAPONS[id], lvl = B.save.forge[id] | 0;
      mkRow(w.icon, w.name, '+5% урона за уровень (сейчас +' + Math.round(lvl * D.FORGE_STEP * 100) + '%)', lvl, D.FORGE_MAX, D.META_COST(lvl), () => { B.save.forge[id] = lvl + 1; });
    }
  },
  buildRecords() {
    const b = B.save.best;
    this.el.records.textContent = b.lvl ? '🏆 Рекорд: ур. ' + b.lvl + ' • ' + b.kills + ' убийств • ' + b.locs + ' локаций' : '🏆 Рекордов пока нет — первый забег ждёт!';
  },
  buildPauseSpeed() {
    const wrap = this.el.pausespeed; wrap.innerHTML = '';
    for (const s of [1, 1.5, 2]) {
      const b = document.createElement('button'); b.type = 'button';
      b.className = G.speed === s ? 'on' : ''; b.textContent = s + '×';
      b.onclick = () => { G.speed = s; B.save.speed = s; B.persist(); this.syncSpeed(); B.audio.play('ui'); };
      wrap.appendChild(b);
    }
  },
  buildQuality() {
    const wrap = this.el.pausequality; wrap.innerHTML = '';
    D.QUALITY.forEach((q, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = G.quality === i ? 'on' : ''; b.textContent = q.n;
      b.onclick = () => { G.setQuality(i); this.buildQuality(); B.audio.play('ui'); };
      wrap.appendChild(b);
    });
  },
  syncSpeed() { this.el.speedbtn.textContent = G.speed + '×'; this.buildPauseSpeed(); },
  syncSound() {
    const on = !B.audio.muted;
    this.el.sndbtn.textContent = on ? '🔊' : '🔇';
    this.el.menusnd.textContent = on ? '🔊 Звук: ВКЛ' : '🔇 Звук: ВЫКЛ';
    this.el.pausesnd.textContent = on ? '🔊 ВКЛ' : '🔇 ВЫКЛ';
  },
  showMenu() {
    this.el.menu.classList.remove('hidden');
    for (const id of ['hud','levelup','pause','end','dashbtn','cheats','curse','achmodal','lockhint']) this.el[id].classList.add('hidden');
    this.hideBossBar(); this.joyHide();
    this.buildCamp(); this.buildLocs(); this.buildDiffs(); this.buildRecords(); this.buildAch();
    this.syncDaily(); this.syncBuildChip(); this.syncBots(); this.syncAchCount();
  },
  showRun() {
    this.el.menu.classList.add('hidden');
    for (const id of ['levelup','pause','end','cheats','achmodal']) this.el[id].classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    if (document.body.classList.contains('touch')) this.el.dashbtn.classList.remove('hidden');
    const h = D.HEROES.find(x => x.id === G.heroId) || D.HEROES[0];
    this.el.heroicon.textContent = h.icon; this.el.heroname.textContent = h.name;
    this.syncCheatBadge(); this.updateBuildRow(); this.syncSpeed(); this.syncLockHint();
  },
  showCurse() {
    const c = G.curseOffer; if (!c) return;
    B.input.unlock();
    this.el.curseicon.textContent = c.icon;
    this.el.cursename.textContent = c.name;
    this.el.cursedesc.textContent = c.desc;
    this.el.cursereward.textContent = 'Награда: ' + c.rt;
    this.el.cursereroll.textContent = '🎲 Другое (−1 реролл) · ' + G.rerolls;
    this.el.cursereroll.disabled = G.rerolls <= 0;
    this.el.curse.classList.remove('hidden');
    this.syncLockHint();
  },
  hideCurse() { this.el.curse.classList.add('hidden'); if (G.mode === 'run') B.input.lock2(); this.syncLockHint(); },
  showPause() {
    this.el.pause.classList.remove('hidden');
    this.syncLockHint();
    const rows = [];
    if (G.combo > 0) rows.push('<div>⚡ Жар <span>×' + G.combo + ' — золото и опыт +' + Math.round(G.combo * BAL.comboMul * 100) + '%</span></div>');
    if (G.echoDay) rows.push('<div>' + G.echoDay.icon + ' Эхо дня: ' + G.echoDay.name + ' <span>' + G.echoDay.desc + '</span></div>');
    if (G.curse) rows.push('<div>' + G.curse.icon + ' Проклятие: ' + G.curse.name + ' <span><b class="minus">' + G.curse.desc + '</b> • ' + G.curse.rt + '</span></div>');
    if (G.rune) rows.push('<div>' + G.rune.icon + ' Руна: ' + G.rune.name + ' <span><b class="plus">' + G.rune.desc + '</b></span></div>');
    for (const w of G.weapons) {
      const d = D.WEAPONS[w.id];
      rows.push('<div>' + (w.evolved ? '🌟' : d.icon) + ' ' + (w.evolved ? d.evoName : d.name) + ' <span>— ур. ' + w.lvl + (w.bonus ? ' (+' + Math.round(w.bonus * 100) + '% урона)' : '') + '</span></div>');
    }
    for (const p of D.PASSIVES) { const st = G.pass[p.id]; if (st) rows.push('<div>' + p.icon + ' ' + p.n + ' <span>×' + st.n + ' — ' + p.d(st.v) + '</span></div>'); }
    for (const r of G.relics) rows.push('<div>' + r.icon + ' ' + r.name + ' <span><b class="plus">' + r.plus + '</b> • <b class="minus">' + r.minus + '</b></span></div>');
    if (G.minions.length) rows.push('<div>💀 Скелеты <span>×' + G.minions.length + '</span></div>');
    for (const b of G.bots) rows.push('<div>🤝 ' + b.name + ' <span>' + (b.down ? 'пал — подними его' : Math.ceil(b.hp) + '/' + b.maxhp + ' HP') + '</span></div>');
    this.el.pausebuild.innerHTML = rows.join('') || '<div><span>Сборка пока пуста</span></div>';
    this.buildPauseSpeed(); this.buildQuality();
  },
  hidePause() { this.el.pause.classList.add('hidden'); this.syncLockHint(); },
  showLevelUp() {
    this.el.levelup.classList.remove('hidden');
    this.syncLockHint();
    const rune = G.cardMode === 'rune';
    this.el.lutitle.textContent = rune ? '🪬 РУНА ЛОКАЦИИ' : (G.chestMode ? '🎁 СУНДУК ЭЛИТЫ' : '⬆️ УРОВЕНЬ ' + G.level + '!');
    this.el.lusub.textContent = rune ? G.loc.icon + ' ' + G.loc.name + ' — дар действует до конца локации'
      : (G.chestMode ? 'Эпическая добыча — выберите одно улучшение' : 'Сферы опыта шепчут… выберите одно улучшение');
    const wrap = this.el.cards; wrap.innerHTML = '';
    G.cards.forEach((card, i) => {
      const Rr = D.RARITIES[card.rar] || D.RARITIES[0];
      const div = document.createElement('div');
      div.className = 'card r' + card.rar + (card.t === 'relic' ? ' relic' : '') + (card.t === 'rune' ? ' rune' : '');
      div.innerHTML = '<span class="ckey">' + (i + 1) + '</span><div class="cicon">' + card.icon + '</div>' +
        '<div class="cname">' + card.name + '</div><div class="clvl">' + card.lvlText + '</div>' +
        '<div class="cdesc">' + card.desc + '</div><span class="crar">' + (card.rarName || Rr.name) + '</span>';
      div.onclick = () => G.applyCard(i);
      wrap.appendChild(div);
    });
    this.el.rerollbtn.classList.toggle('hidden', rune);
    this.el.rerollbtn.textContent = '🎲 Реролл ×' + G.rerolls;
    this.el.rerollbtn.disabled = G.rerolls <= 0;
  },
  hideLevelUp() { this.el.levelup.classList.add('hidden'); this.updateBuildRow(); this.syncLockHint(); },
  showEnd(win) {
    this.el.end.classList.remove('hidden');
    this.el.hud.classList.add('hidden'); this.el.dashbtn.classList.add('hidden'); this.el.lockhint.classList.add('hidden');
    this.hideBossBar(); this.joyHide();
    const cheated = G.cheatRun;
    this.el.endicon.textContent = win ? '🏆' : '💀';
    this.el.endtitle.textContent = win ? 'ЛОКАЦИЯ ПРОЙДЕНА!' : 'ЗАБЕГ ОКОНЧЕН';
    this.el.endtitle.style.color = win ? 'var(--acid)' : 'var(--red)';
    if (G.daily) {
      const d = B.dailyLoad();
      this.el.endsub.innerHTML = '🗓️ Ежедневный #' + G.dailySeed + ' • попыток сегодня: ' + d.plays +
        '<br>Лучший сегодня: ур.' + d.best.lvl + ' • ' + d.best.kills + ' убийств • ' + d.best.locs + ' локаций';
    } else {
      this.el.endsub.textContent = cheated ? '👾 Режим читов: золото и рекорды не сохраняются'
        : (win ? D.WIN_LINES[Math.min(G.locIdx, D.WIN_LINES.length - 1)] : B.pick(D.DEATH_LINES));
    }
    const st = [
      ['⏱️', B.fmt(G.totalTime), 'время забега', ''],
      ['⬆️', G.level, 'уровень', ''],
      ['💀', G.kills, 'убийств', ''],
      ['🪙', G.gold, cheated ? 'золота (не в банк)' : 'золота → в лагерь', 'gold'],
      ['🗺️', G.locsDone, 'локаций пройдено', ''],
      ['🔁', G.loop, 'петля', ''],
      ['⚡', '×' + G.bestCombo, 'лучший Жар', 'heat'],
      [G.bots.length ? '🤝' : '👤', G.bots.length ? G.bots.length : 'соло', 'отряд', ''],
      G.daily ? ['🗓️', '#' + G.dailySeed, 'сид дня', ''] : [D.DIFFS[G.diff].icon, D.DIFFS[G.diff].n, 'сложность', '']
    ];
    this.el.endstats.innerHTML = st.map(s => '<div class="est ' + s[3] + '"><b>' + s[0] + ' ' + s[1] + '</b><span>' + s[2] + '</span></div>').join('');
    const mem = ['⚔️ сломано клинков: <b>' + G.swordsBroken + '</b>', '🧲 серия подборов: <b>' + G.longestPick + '</b>', '👑 первый удар по боссу: <b>' + G.firstHitBoss + '%</b>'];
    if (G.relics.length) mem.push('🎭 реликвий: <b>' + G.relics.length + '</b>');
    this.el.endmemory.innerHTML = 'Память забега — ' + mem.join(' · ');
    const btns = this.el.endbtns; btns.innerHTML = '';
    const mk = (label, cls, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls;
      b.textContent = label;
      b.onclick = () => { B.audio.play('ui'); fn(); if (G.mode === 'run') B.input.lock2(); };
      btns.appendChild(b);
    };
    if (win) mk(G.locIdx < D.LOCATIONS.length - 1 ? '➡️ Следующая локация' : '🔁 Петля +1 (сложнее, ×золото)', 'primary', () => G.nextLocation());
    else mk('🔁 Ещё раз', 'primary', () => G.restart());
    mk('📋 Скопировать код билда', 'ghost', () => this.copyText(this.shareUrl(G.lastCode)));
    mk('🏕️ В меню', 'ghost', () => G.toMenu());
  },
  showBossBar(bd) {
    this.el.bossbar.classList.remove('hidden');
    this.el.bossname.innerHTML = bd.name + ' <small>' + bd.title + '</small>';
    this.bossPhase(0);
  },
  hideBossBar() { this.el.bossbar.classList.add('hidden'); },
  bossPhase(ph) { Array.prototype.forEach.call(this.el.bosspips.children, (p, i) => p.classList.toggle('on', i <= ph)); },
  updateBuildRow() {
    let html = '';
    if (G.combo >= 2) html += '<div class="bitem heat" title="Жар: множитель золота и опыта">⚡×' + G.combo + '</div>';
    for (const w of G.weapons) {
      const d = D.WEAPONS[w.id];
      html += '<div class="bitem" title="' + (w.evolved ? d.evoName : d.name) + ' — ур. ' + w.lvl + '">' + (w.evolved ? '🌟' : d.icon) + '<i>' + w.lvl + '</i></div>';
    }
    for (const p of D.PASSIVES) { const st = G.pass[p.id]; if (st) html += '<div class="bitem pas" title="' + p.n + ' ×' + st.n + '">' + p.icon + '<i>' + st.n + '</i></div>'; }
    if (G.relics.length) html += '<div class="bitem relicitem" title="Реликвии: ' + G.relics.map(r => r.name).join(', ') + '">🎭<i>' + G.relics.length + '</i></div>';
    if (G.curse) html += '<div class="bitem curseitem" title="' + G.curse.name + ': ' + G.curse.desc + '">' + G.curse.icon + '</div>';
    if (G.rune) html += '<div class="bitem runeitem" title="' + G.rune.name + ': ' + G.rune.desc + '">' + G.rune.icon + '</div>';
    this.el.buildrow.innerHTML = html;
    G.buildDirty = false;
  },
  announce(html, cls) {
    const a = this.el.announce;
    a.className = cls || ''; a.innerHTML = html;
    void a.offsetWidth; a.classList.add('show');
  },
  joyShow(x, y) {
    const j = this.el.joybase;
    j.classList.remove('hidden'); j.style.left = x + 'px'; j.style.top = y + 'px';
    this.el.joyknob.style.transform = 'translate(-50%,-50%)';
  },
  joyMove(x, y) {
    const j = this.el.joybase;
    const bx = parseFloat(j.style.left) || 0, by = parseFloat(j.style.top) || 0;
    this.el.joyknob.style.transform = 'translate(calc(-50% + ' + (x - bx) + 'px), calc(-50% + ' + (y - by) + 'px))';
  },
  joyHide() { this.el.joybase.classList.add('hidden'); },
  tick(dt, t) {
    this.achT -= dt;
    if (this.achT <= 0) {
      if (this.achQ.length) {
        const a = this.achQ.shift();
        this.el.achtoasticon.textContent = a.icon;
        this.el.achtoastname.textContent = a.name;
        this.el.achtoast.classList.remove('hidden');
        this.achT = 3.2;
      } else if (!this.el.achtoast.classList.contains('hidden')) this.el.achtoast.classList.add('hidden');
    }
    this.el.fade.style.opacity = G.transition ? String(1 - Math.abs(G.transition.t / G.transition.dur - .5) * 2) : '0';
    const p = G.player;
    if (!p || G.mode === 'menu') return;
    const S = G.stats;
    this.el.xpfill.style.transform = 'scaleX(' + B.clamp(G.xp / G.xpNext, 0, 1) + ')';
    const hpr = B.clamp(p.hp / S.maxhp, 0, 1);
    this.el.hpfill.style.transform = 'scaleX(' + hpr + ')';
    this.el.hpfill.parentElement.classList.toggle('low', hpr < .3);
    const ready = B.clamp(1 - p.dashCd / BAL.dashCd, 0, 1);
    const ring = 'conic-gradient(var(--acid) ' + (ready * 360) + 'deg, rgba(125,255,63,.12) 0)';
    this.el.dashring.style.background = ring;
    this.el.dashui.classList.toggle('ready', ready >= 1);
    if (document.body.classList.contains('touch')) this.el.dashbtn.style.background = ring;
    if (G.boss) this.el.bossfill.style.transform = 'scaleX(' + B.clamp(G.boss.hp / G.boss.maxhp, 0, 1) + ')';
    this.acc += dt;
    if (this.acc < .1) return;
    this.acc = 0;
    this.el.lvlbadge.textContent = 'УР. ' + G.level;
    this.el.hptext.textContent = Math.ceil(p.hp) + '/' + S.maxhp;
    this.el.goldv.textContent = G.gold;
    this.el.killv.textContent = G.kills;
    this.el.locname.textContent = G.loc.name + (G.daily ? ' • 🗓️ #' + G.dailySeed : '') + (G.loop ? ' • Петля +' + G.loop : '');
    const tm = this.el.timer;
    if (G.phase === 'field') {
      const left = ((!G.daily && G.cheats.fastportal) ? 5 : G.loc.dur) - G.time;
      tm.textContent = '🌀 портал через ' + B.fmt(left); tm.classList.remove('hot');
    } else if (G.phase === 'portal') { tm.textContent = '🌀 ПОРТАЛ ОТКРЫТ — найдите его!'; tm.classList.add('hot'); }
    else if (G.phase === 'boss') { tm.textContent = '👑 ФИНАЛЬНЫЙ БОСС'; tm.classList.add('hot'); }
    else { tm.textContent = '🏆 ПОБЕДА!'; tm.classList.remove('hot'); }
    const bits = [G.phase === 'boss' ? 'фаза ' + ((G.boss ? G.boss.phase : 2) + 1) : 'Волна ' + (G.dir.waveIdx + 1)];
    if (G.combo > 1) bits.push('⚡ Жар ×' + G.combo);
    if (G.echoDay) bits.push(G.echoDay.icon);
    if (G.curse) bits.push(G.curse.icon);
    if (G.rune) bits.push(G.rune.icon);
    if (G.echo) bits.push('🌊');
    if (G.bots.length) bits.push('🤝' + G.bots.filter(b => !b.down).length + '/' + G.bots.length);
    bits.push(D.DIFFS[G.diff].n);
    this.el.phasechip.textContent = bits.join(' · ');
    if (G.buildDirty || G.combo > 1) this.updateBuildRow();
  }
};

/* ============================ ЗАПУСК ============================ */
B.view.init();
if (!R.init()) return;
B.input.init();
U.init();
OV.init();
G.loc = D.LOCATIONS[0];
R.onLocation(G.loc);
R.applyQuality();
B.audio.setMode('menu');
U.showMenu();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (G.mode === 'run') {
    if (G.daily) B.seedOn();
    G.acc = Math.min(.25, G.acc + dt * G.speed);
    let guard = 0;
    while (G.acc >= 1 / 60 && G.mode === 'run' && guard++ < 8) { G.update(1 / 60); G.acc -= 1 / 60; }
    if (G.daily) B.seedOff();
  } else B.fx.update(dt);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2.2);
  R.draw(now / 1000, dt);
  OV.draw(now / 1000, dt);
  U.tick(dt, now / 1000);
}
requestAnimationFrame(frame);
})();