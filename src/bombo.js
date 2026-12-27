// Bombo en 3D. Medidas en radios del bombo.
import * as T3 from 'three';
import { golpe, rodar, lecho } from './sonido.js';
T3.ColorManagement.enabled = false;
const COL = ['#ffc727', '#ff8a3d', '#ff5c77', '#2ec4b6', '#4b9cff'], RB = 0.1, CY = 1.5, FOV = 40;
const CASA = [0, 2.05, 5.5], MIRA = [0, 1.32, 0], V = T3.Vector3;
const NIVELES = [1, 1, 0.83, 0.67, 0.5];
const suave = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

function dibujar(x, n, X, Y, h) {
  const r = h * 0.265;
  x.fillStyle = COL[n % 5]; x.fillRect(X, Y, h * 2, h); x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const u of [0.5, 1.5]) {
    x.fillStyle = '#fff'; x.beginPath(); x.arc(X + u * h, Y + h / 2, r, 0, 7); x.fill();
    x.fillStyle = '#150d2e'; x.font = `800 ${r * 1.32}px Barlow,sans-serif`; x.fillText(n, X + u * h, Y + h / 2 - r * 0.02);
    const w = x.measureText(n).width; x.fillRect(X + u * h - w / 2, Y + h / 2 + r * 0.54, w, r * 0.09);
  }
}
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.anisotropy = 4; return t; }

export function crearBombo(canvas, { baja = false, densidad = () => 1 } = {}) {
  const ren = new T3.WebGLRenderer({ canvas, antialias: true });
  ren.outputColorSpace = T3.LinearSRGBColorSpace; ren.shadowMap.enabled = !baja; ren.shadowMap.type = T3.PCFShadowMap;
  let nivel = baja ? 3 : 0;
  const s = new T3.Scene(); s.background = new T3.Color('#2a1c5c');
  const cam = new T3.PerspectiveCamera(FOV, 1, 0.1, 40), mira = new V(...MIRA);
  s.add(new T3.HemisphereLight('#f4efff', '#5a3a5a', 0.75 * Math.PI));
  const luz = new T3.DirectionalLight('#fff1d6', 0.62 * Math.PI); luz.position.set(-2.5, 6, 4.5); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024);
  Object.assign(luz.shadow.camera, { left: -3, right: 3, top: 4, bottom: -3, near: 1, far: 14 }); luz.shadow.bias = -0.002; s.add(luz);
  const mesh = (g, m, p, x, y, z, sh) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.castShadow = !!sh; p.add(o); return o; };
  const madera = lienzo(512, 512, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
    x.fillStyle = ['#b8743c', '#a9672f', '#c07d45', '#b06d36'][(i * 3 + j * 2 + (i >> 1)) % 4]; x.fillRect(i * 64, j * 256 + (i % 2 ? -90 : 0), 64, 256); x.fillRect(i * 64, j * 256 + (i % 2 ? 422 : 512), 64, 90);
    x.fillStyle = '#00000010'; for (let k = 0; k < 5; k++) x.fillRect(i * 64 + 6 + k * 12, 0, 2, 512); x.fillStyle = '#4d2a12'; x.fillRect(i * 64, 0, 2, 512); x.fillRect(i * 64, j * 256 + (i % 2 ? 166 : 255), 64, 2);
  } });
  madera.wrapS = madera.wrapT = T3.RepeatWrapping; madera.repeat.set(8, 8);
  const suelo = mesh(new T3.PlaneGeometry(18, 18), new T3.MeshPhongMaterial({ map: madera, shininess: 45, specular: '#332a33' }), s, 0, 0, 2); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true;
  const pared = lienzo(1024, 512, (x) => { const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1b1336'); g.addColorStop(1, '#5b3aa8'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 46; i++) { x.fillStyle = ['#00e5ff26', '#ffc72726', '#ff2d9526'][i % 3]; x.beginPath(); x.arc((i * 197) % 1024, (i * 89) % 430, 10 + ((i * 7) % 26), 0, 7); x.fill(); } });
  mesh(new T3.PlaneGeometry(16, 8), new T3.MeshBasicMaterial({ map: pared }), s, 0, 4, -3);
  const bombilla = new T3.SphereGeometry(0.06, 10, 8), tonos = ['#ffd95e', '#fff3c9', '#ff7fbf', '#6fe9ff'].map((color) => new T3.MeshBasicMaterial({ color }));
  for (let i = 0; i < 34; i++) { const u = (i / 33) * 4, k = u % 1; mesh(bombilla, tonos[i % 4], s, -5 + u * 2.5, 3.3 - 1.6 * k * (1 - k), -2.7); }
  const oro = new T3.MeshPhongMaterial({ color: '#f2b632', specular: '#fff2b8', shininess: 90, emissive: '#4a2c00' }), pie = new T3.MeshPhongMaterial({ color: '#7b5cff', specular: '#c9bcff', shininess: 50 });
  const jaula = new T3.Group(); jaula.position.y = CY; s.add(jaula);
  const mer = new T3.TorusGeometry(1.02, 0.012, 6, 56);
  for (let i = 0; i < 10; i++) mesh(mer, oro, jaula, 0, 0, 0, 1).rotation.x = (i * Math.PI) / 10;
  for (const x of [-0.8, -0.45, 0, 0.45, 0.8]) mesh(new T3.TorusGeometry(Math.sqrt(1.04 - x * x), x ? 0.012 : 0.024, 6, 56), oro, jaula, x, 0, 0, 1).rotation.y = Math.PI / 2;
  const barra = (l, r) => new T3.CylinderGeometry(r, r, l, 14);
  for (const x of [-1.17, 1.2]) mesh(barra(0.4, 0.045), oro, jaula, x, 0, 0, 1).rotation.z = Math.PI / 2;
  mesh(barra(0.5, 0.03), oro, jaula, 1.4, -0.22, 0, 1); mesh(barra(0.24, 0.055), pie, jaula, 1.52, -0.46, 0, 1).rotation.z = Math.PI / 2;
  for (const x of [-1.17, 1.17]) {
    for (const d of [-1, 1]) mesh(barra(1.6, 0.05), pie, s, x, CY / 2, d * 0.29, 1).rotation.x = -d * 0.38;
    mesh(new T3.BoxGeometry(0.14, 0.1, 1.5), pie, s, x, 0.05, 0, 1); mesh(new T3.SphereGeometry(0.1, 16, 12), oro, s, x, CY, 0, 1);
  }
  mesh(new T3.BoxGeometry(2.3, 0.08, 0.12), pie, s, 0, 0.05, -0.6, 1);
  const rampa = mesh(new T3.CylinderGeometry(0.17, 0.17, 1, 18, 1, true, Math.PI / 2, Math.PI), new T3.MeshPhongMaterial({ color: '#f2b632', specular: '#fff2b8', shininess: 70, side: T3.DoubleSide }), s, 0, 0.3, 0.36, 1);
  rampa.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(0, 0.33, -0.94).normalize());

  // Las 90 bolas van en un solo envío a la gráfica, con todos los números en una textura
  const atlas = () => lienzo(1920, 864, (x) => { for (let i = 0; i < 90; i++) dibujar(x, i + 1, (i % 10) * 192, 768 - ((i / 10) | 0) * 96, 96); });
  const geo = new T3.SphereGeometry(1, 18, 14); geo.setAttribute('celda', new T3.InstancedBufferAttribute(new Float32Array(Array.from({ length: 90 }, (_, i) => [i % 10, (i / 10) | 0]).flat()), 2));
  const mBolas = new T3.MeshPhongMaterial({ map: atlas(), shininess: 70, specular: '#666' });
  mBolas.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 celda;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = (uv + celda) / vec2(10., 9.);'); };
  const bolas = new T3.InstancedMesh(geo, mBolas, 90); bolas.frustumCulled = false; s.add(bolas);
  const heroe = mesh(new T3.SphereGeometry(1, 56, 40), new T3.MeshPhongMaterial({ shininess: 80, specular: '#555', emissive: '#fff', emissiveIntensity: 0.34 }), s, 0, -9, 0, 1); heroe.visible = false;
  const camino = new T3.CatmullRomCurve3([new V(0, 0, 0.85), new V(-0.45, 0, 1.35), new V(-0.5, 0, 1.95), new V(0.1, 0, 2.3), new V(0.75, 0, 2.25)]);

  let P = [], om = 0, pedido = 0, A = null, num = 0, giro = 0, yendo = 0;
  const q0 = new T3.Quaternion(), eje = new V(), M = new T3.Matrix4(), pos = new V(), esc = new V(RB, RB, RB), cero = new T3.Matrix4().makeScale(0, 0, 0);

  function vestir(n) { num = n; const m = heroe.material; m.map?.dispose(); m.map = m.emissiveMap = lienzo(1024, 512, (x) => dibujar(x, n, 0, 0, 512)); m.needsUpdate = true; }
  const casa = () => { const a = cam.aspect; return new V(CASA[0], CASA[1], CASA[2] * (a < 1 ? 1 / a : 1)); };
  function poner(p, l) { cam.position.copy(p); mira.copy(l); cam.lookAt(l); }
  function grande() {
    const p = casa(), l = new V(...MIRA), D = 2.5, h = 2 * D * Math.tan((FOV * Math.PI) / 360);
    return { q: new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().lookAt(p, l, new V(0, 1, 0))), pos: p.clone().add(l.sub(p).normalize().multiplyScalar(D)), s: 0.36 * Math.min(h, h * cam.aspect) };
  }
  function mostrar(n) {
    if (A) return;
    yendo = 0; poner(casa(), new V(...MIRA)); heroe.visible = !!n;
    if (n) { if (num !== n) vestir(n); const b = grande(); heroe.position.copy(b.pos); heroe.quaternion.copy(b.q); heroe.scale.setScalar(b.s); }
  }
  function llenar(fuera) {
    P = [];
    for (let n = 1; n < 91; n++) {
      bolas.setMatrixAt(n - 1, cero); if (fuera.includes(n)) continue;
      const a = Math.random() * 6.28, d = Math.random() * 0.6;
      P.push({ n, q: new T3.Quaternion(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), x: Math.cos(a) * d, y: Math.random() * 0.9 - 0.6, z: Math.sin(a) * d, vx: 0, vy: 0, vz: 0 });
    }
    for (let i = 0; i < 160; i++) paso(1 / 90);
  }
  function paso(dt) {
    let ruidos = 0; const lim = 0.99 - RB, on = om > 0.3, d2 = 4 * RB * RB;
    for (const b of P) {
      b.vy -= 13 * dt;
      if (on) { const k = 1.3 * dt; b.vy += (-om * b.z - b.vy) * k; b.vz += (om * b.y - b.vz) * k; b.vx += (Math.random() - 0.5) * 9 * dt; }
      const f = 1 - 0.35 * dt; b.vx *= f; b.vy *= f; b.vz *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    }
    for (let i = 0; i < P.length; i++) { const a = P[i]; for (let j = i + 1; j < P.length; j++) {
      const b = P[j], dx = b.x - a.x; if (dx > 0.2 || dx < -0.2) continue;
      const dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz;
      if (q < d2 && q > 1e-9) {
        const l = Math.sqrt(q), x = dx / l, y = dy / l, z = dz / l, o = (2 * RB - l) * 0.4;
        a.x -= x * o; a.y -= y * o; a.z -= z * o; b.x += x * o; b.y += y * o; b.z += z * o;
        const v = (b.vx - a.vx) * x + (b.vy - a.vy) * y + (b.vz - a.vz) * z;
        if (v < 0) { const k = v * (v < -0.5 ? 0.72 : 0.5); a.vx += x * k; a.vy += y * k; a.vz += z * k; b.vx -= x * k; b.vy -= y * k; b.vz -= z * k; if (on && v < -1.1 && ruidos < 3) { ruidos++; golpe(-v / 5, 0); } }
      }
    } }
    for (const b of P) {
      const l = Math.hypot(b.x, b.y, b.z); if (l <= lim) continue;
      const x = b.x / l, y = b.y / l, z = b.z / l; b.x = x * lim; b.y = y * lim; b.z = z * lim;
      const v = b.vx * x + b.vy * y + b.vz * z;
      if (v > 0) { const k = v * (v > 0.5 ? 1.4 : 1); b.vx -= k * x; b.vy -= k * y; b.vz -= k * z; if (on && v > 1.3 && ruidos < 4) { ruidos++; golpe(v / 5, 1); } }
      const g = Math.min(1, 7 * dt); b.vx -= b.vx * g; b.vy += (-om * b.z - b.vy) * g; b.vz += (om * b.y - b.vz) * g;
    }
  }
  function rueda(dx, dz, r) { const d = Math.hypot(dx, dz); if (d < 1e-6) return; eje.set(dz / d, 0, -dx / d); heroe.quaternion.premultiply(q0.setFromAxisAngle(eje, d / r)); }
  function salida(dt) {
    A.t += dt; const u = A.t, r = 0.12, h = heroe, cs = casa(), ml = new V(...MIRA);
    if (!A.n) {
      if (om > 0.35 && u < 1.2) return; // espera a que el bombo se pare
      A.t = 0; A.n = A.elegir(); const i = P.findIndex((b) => b.n === A.n), b = P[i]; P.splice(i, 1); bolas.setMatrixAt(A.n - 1, cero);
      vestir(A.n); h.visible = true; h.quaternion.copy(b.q); h.scale.setScalar(RB); A.p0 = new V(b.x, b.y + CY, b.z); h.position.copy(A.p0); golpe(0.5, 2); return;
    }
    const viejo = h.position.clone();
    if (u < 0.3) h.position.lerpVectors(A.p0, new V(0, 0.53, 0.02), suave(u / 0.3));
    else if (u < 0.75) { const k = (u - 0.3) / 0.45; h.position.set(0, 0.53 + (r - 0.53) * k, 0.02 + 0.83 * k * k); h.scale.setScalar(RB + (r - RB) * k); rueda(0, h.position.z - viejo.z, r); }
    else if (u < 2.85) {
      if (!A.f) { A.f = 1; golpe(1, 2); rodar(); }
      const w = u - 0.75, k = w / 2.1, p = camino.getPointAt(Math.min(1, 1 - Math.pow(1 - k, 1.7)));
      const bote = w < 0.3 ? 0.13 * Math.sin((w / 0.3) * Math.PI) : w < 0.5 ? 0.05 * Math.sin(((w - 0.3) / 0.2) * Math.PI) : 0;
      if (w > 0.3 && A.f < 2) { A.f = 2; golpe(0.6, 2); } if (w > 0.5 && A.f < 3) { A.f = 3; golpe(0.35, 2); }
      h.scale.setScalar(r); h.position.set(p.x, r + bote, p.z); rueda(p.x - viejo.x, p.z - viejo.z, r);
    } else {
      if (!A.g) { A.g = grande(); A.p1 = h.position.clone(); A.q1 = h.quaternion.clone(); A.c1 = cam.position.clone(); A.l1 = mira.clone(); }
      const k = suave((u - 2.85) / 0.8), b = A.g;
      h.position.lerpVectors(A.p1, b.pos, k); h.position.y += Math.sin(k * Math.PI) * 0.25; h.quaternion.copy(A.q1).slerp(b.q, k); h.scale.setScalar(r + (b.s - r) * k * k);
      poner(A.c1.clone().lerp(cs, k), A.l1.clone().lerp(ml, k));
      if (k >= 1) { const a = A; A = null; a.fin(a.n); }
      return;
    }
    const p = h.position, k = suave((u - 0.15) / 0.9);
    poner(cs.lerp(new V(p.x * 0.55, 1.05, p.z + 2.15), k), ml.lerp(new V(p.x * 0.85, 0.22, p.z - 0.1), k));
  }
  function medida() {
    const b = canvas.parentElement.getBoundingClientRect(), W = Math.max(50, b.width), H = Math.max(50, b.height);
    ren.setPixelRatio(densidad() * NIVELES[nivel]); ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (!A) mostrar(heroe.visible ? num : 0);
  }
  let lentos = 0;
  function avanzar(dt, real = 0) {
    om += ((A ? 0 : pedido) - om) * Math.min(1, dt * (A ? 7 : 4)); if (om < 0.02) om = 0;
    lecho(Math.min(1, om / 4)); giro += om * dt; jaula.rotation.x += om * dt;
    if (A) salida(dt);
    else if (heroe.visible && (yendo || pedido > 0.5)) { // al volver a girar, la bola anterior se retira
      yendo += dt / 0.3; const k = Math.max(0, 1 - yendo); heroe.scale.setScalar(grande().s * k * k + 0.001);
      if (!k) { heroe.visible = false; yendo = 0; }
    }
    const m = Math.min(5, Math.ceil(dt / 0.011)); for (let i = 0; i < m; i++) paso(Math.min(dt, 0.05) / m);
    for (const b of P) {
      eje.set(om * 0.8 - b.vz * 0.6, b.vy * 0.4, b.vx * 2); const w = eje.length();
      if (w > 0.25) b.q.premultiply(q0.setFromAxisAngle(eje.divideScalar(w), Math.min(w, 12) * dt));
      bolas.setMatrixAt(b.n - 1, M.compose(pos.set(b.x, b.y + CY, b.z), b.q, esc));
    }
    bolas.instanceMatrix.needsUpdate = true;
    // Si la tele va justa, baja la calidad sola: primero las sombras, después la resolución
    lentos = real > 1 || !real ? 0 : real > (nivel < 3 ? 0.045 : 0.07) ? lentos + real : Math.max(0, lentos - real);
    if (lentos > 2 && nivel < NIVELES.length - 1) { nivel++; lentos = 0; if (ren.shadowMap.enabled) { ren.shadowMap.enabled = false; s.traverse((o) => o.material && (o.material.needsUpdate = true)); } medida(); }
    ren.render(s, cam);
  }
  addEventListener('resize', medida);
  document.fonts?.load('800 40px Barlow').then(() => { mBolas.map.dispose(); mBolas.map = atlas(); if (num) vestir(num); }).catch(() => {});
  return { avanzar, medida, llenar, mostrar, girar: (w) => (pedido = w), sacar: (elegir, fin) => (A = { t: 0, elegir, fin }), get giro() { return giro; }, get aLaVista() { return heroe.visible; } };
}
