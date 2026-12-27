import QR from 'qrcode';
import { crearPeer, idSala, urlMando, q } from './red.js';
import { crearBombo } from './bombo.js';
import { audio, suena, cantar, campana } from './sonido.js';
import { APODOS } from './numeros.js';
import { salidaTele } from './salida.js';

const $ = (id) => document.getElementById(id);
const VUELTAS = 2.5 * 2 * Math.PI; // lo que hay que girar el bombo antes de poder sacar
const S = { salidas: [], pausa: 8, apodos: true, vozMovil: false };
try { Object.assign(S, JSON.parse(localStorage.getItem('bingo-partida') || '{}')); } catch {}
S.salidas = (Array.isArray(S.salidas) ? S.salidas : []).filter((n) => n > 0 && n < 91);
const guardar = () => { try { localStorage.setItem('bingo-partida', JSON.stringify(S)); } catch {} };
const num = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));

const mandos = new Set();
let fase = 'sala', bombo = null, sala = '', desde = 0, auto = false, espera = 0, solo = false, aviso = '', ultimoPaso = -1;
const girando = new Map(); // conexión -> { w, t }

/* ---------- Partida ---------- */
$('tablero').innerHTML = Array.from({ length: 90 }, (_, i) => `<i>${i + 1}</i>`).join('');
const celdas = [...$('tablero').children];
const progreso = () => (bombo ? Math.min(1, (bombo.giro - desde) / VUELTAS) : 0);
function pintar() {
  const n = S.salidas.at(-1), a = S.apodos && APODOS[n];
  $('sala').hidden = fase !== 'sala';
  celdas.forEach((c, i) => (c.className = i + 1 === n ? 'ya' : S.salidas.includes(i + 1) ? 'on' : ''));
  $('antes').innerHTML = S.salidas.slice(-6, -1).reverse().map((x) => `<b>${x}</b>`).join('');
  $('previas').hidden = S.salidas.length < 2;
  $('cuenta').textContent = `${S.salidas.length} de 90`;
  $('msg').textContent = aviso || (fase === 'sale' ? '¡Ahí va la bola!' : S.salidas.length > 89 ? 'Han salido todas' : a ? a[0].toUpperCase() + a.slice(1) : n ? 'Gira el bombo para la siguiente' : 'Gira el bombo con el móvil');
  $('msg').className = $('msg').textContent.startsWith('Gira') ? 'guia' : '';
  $('pie').textContent = !mandos.size ? `Sin mando. Entra con la sala ${sala || '····'}` : !suena() && !S.vozMovil ? 'La voz sale por el móvil. Para oírla aquí, pulsa una flecha del mando de la tele' : '';
  $('pie').hidden = !$('pie').textContent || fase === 'sala';
  $('conectados').textContent = mandos.size ? (mandos.size > 1 ? `${mandos.size} móviles conectados` : 'Móvil conectado') : '';
  avisar();
}
function avisar() {
  const p = Math.round(progreso() * 20) / 20; ultimoPaso = p;
  const m = { t: 'estado', fase, sala, ultimas: S.salidas.slice(-6), total: S.salidas.length, listo: p, auto, pausa: S.pausa, apodos: S.apodos, vozMovil: S.vozMovil };
  mandos.forEach((c) => c.open && c.send(m));
}
function voz(pistas) {
  if (S.vozMovil || !suena()) { const c = [...mandos].find((x) => x.open); if (c) return c.send({ t: 'canta', pistas }); }
  cantar(pistas);
}
const pistasDe = (n) => (S.apodos && APODOS[n] ? ['n' + n, 'a' + n] : ['n' + n]);
function alAzar(n) { const a = new Uint32Array(1), m = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; }
function empezar(nueva) {
  if (!bombo || fase === 'sale') return;
  audio(); if (nueva) S.salidas = [];
  guardar(); fase = 'juego'; auto = solo = false; aviso = ''; desde = bombo.giro;
  bombo.llenar(S.salidas); bombo.mostrar(S.salidas.at(-1)); pintar();
  if (nueva || !S.salidas.length) voz(['empieza']);
}
function sacar() {
  if (fase !== 'juego' || progreso() < 1 || S.salidas.length > 89) return;
  fase = 'sale'; aviso = ''; solo = false; girando.clear(); pintar();
  bombo.sacar(() => { const q = []; for (let n = 1; n < 91; n++) if (!S.salidas.includes(n)) q.push(n); return q[alAzar(q.length)]; }, (n) => {
    S.salidas.push(n); guardar(); fase = 'juego'; desde = bombo.giro; espera = S.pausa; campana();
    if (S.salidas.length > 89) auto = false;
    pintar(); setTimeout(() => S.salidas.at(-1) === n && voz(S.salidas.length > 89 ? [...pistasDe(n), 'fin'] : pistasDe(n)), 300);
  });
}
function cantado(que) {
  if (fase !== 'juego') return;
  auto = solo = false; aviso = que === 'bingo' ? '¡Bingo! Comprobad el cartón' : '¡Línea! Comprobad el cartón';
  pintar(); voz([que]);
  for (let i = 0; i < (que === 'bingo' ? 70 : 25); i++) { const e = document.createElement('div'); e.className = 'conf'; e.style.cssText = `left:${Math.random() * 100}%;background:${['#ffc727', '#fff', '#ff2d95', '#00e5ff'][i % 4]};--x:${Math.random() * 16 - 8}vw;animation-delay:${Math.random() * 0.9}s`; document.body.append(e); setTimeout(() => e.remove(), 4300); }
}
const volver = () => { if (fase === 'sale') return; fase = 'sala'; auto = solo = false; aviso = ''; girando.clear(); pintar(); };

function orden(d, con) {
  switch (d.t) {
    case 'empezar': return empezar(!!d.nueva);
    case 'gira': return void (fase === 'juego' && girando.set(con, { w: num(d.w, 0, 20), t: performance.now() }));
    case 'sacar': return sacar();
    case 'repetir': return void (fase === 'juego' && S.salidas.length && voz(pistasDe(S.salidas.at(-1))));
    case 'linea': case 'bingo': return cantado(d.t);
    case 'deshacer': if (fase === 'juego' && S.salidas.length) { S.salidas.pop(); auto = false; guardar(); bombo.llenar(S.salidas); bombo.mostrar(S.salidas.at(-1)); aviso = 'Última bola anulada'; pintar(); } return;
    case 'auto': auto = !!d.si && fase !== 'sala'; espera = 0; aviso = ''; return pintar();
    case 'ajuste':
      if ('pausa' in d) S.pausa = num(d.pausa, 4, 20);
      if ('apodos' in d) S.apodos = !!d.apodos;
      if ('vozMovil' in d) S.vozMovil = !!d.vozMovil;
      guardar(); return pintar();
    case 'sala': return volver();
    case 'nueva': return nuevaSala(con);
    case 'hub': return salida.alHub();
    case 'salir': mandos.delete(con); girando.delete(con); return pintar();
  }
}
addEventListener('pointerdown', () => { audio(); setTimeout(pintar, 300); });
// La app de tele deja sonar desde el principio; los navegadores piden antes una tecla (en captura: también vale la que mueve los botones)
audio(); addEventListener('keydown', audio, true);
setInterval(() => { $('mudo').hidden = suena(); }, 500);
addEventListener('keydown', (e) => {
  audio(); setTimeout(pintar, 300);
  const ok = e.key === 'Enter' || e.key === ' ';
  if (!ok || e.repeat) return;
  e.preventDefault();
  if (fase === 'sala') empezar(S.salidas.length > 89); else if (fase === 'juego') { aviso = ''; solo = true; } // sin móvil: gira y saca solo
});

/* ---------- Conexión ---------- */
let peerSala = null, cambiando = false;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const memoria = (v) => { try { return v === undefined ? sessionStorage.getItem('bingo-sala') : sessionStorage.setItem('bingo-sala', v); } catch { return null; } };
const codigoNuevo = () => Array.from({ length: 4 }, () => LETRAS[alAzar(LETRAS.length)]).join('');
// Cierra la sala para todos y abre otra. Si lo pide un móvil, ese pasa solo a la nueva.
function nuevaSala(quien) {
  if (cambiando) return;
  cambiando = true; volver();
  const codigo = codigoNuevo(), vieja = peerSala;
  mandos.forEach((m) => m.open && m.send(m === quien ? { t: 'mudanza', sala: codigo } : { t: 'cerrada' }));
  mandos.clear(); memoria(codigo); $('codigo').textContent = '····'; pintar();
  setTimeout(() => { vieja?.destroy(); cambiando = false; abrirSala(codigo); }, 600);
}
const salida = salidaTele({ fija: () => fase === 'sala', enPartida: () => fase !== 'sala', nuevaSala, despedir: () => mandos.forEach((m) => m.open && m.send({ t: 'cerrada', hub: true })) });
function abrirSala(codigo, intentos = 0) {
  codigo ||= codigoNuevo();
  const peer = (peerSala = crearPeer(idSala(codigo)));
  peer.on('open', () => {
    if (peer !== peerSala) return peer.destroy();
    sala = codigo; memoria(codigo); // al recargar la tele se conserva la sala
    $('codigo').textContent = codigo;
    QR.toCanvas($('qr').querySelector('canvas'), urlMando(codigo), { width: 640, margin: 1, color: { dark: '#150d2e', light: '#f4f1fb' } });
    $('aviso').textContent = 'Pulsad «Empezar» en el móvil. Sin móvil, pulsa OK en el mando de la tele y el bombo girará solo.';
    pintar();
  });
  peer.on('disconnected', () => setTimeout(() => !peer.destroyed && peer.reconnect(), 1500));
  peer.on('error', (e) => {
    if (e.type === 'unavailable-id') {
      peer.destroy(); // tras recargar, el servicio tarda un poco en liberar el código
      if (peer !== peerSala) return;
      return void (intentos ? setTimeout(() => peer === peerSala && abrirSala(codigo, intentos - 1), 2000) : abrirSala());
    }
    if (e.type !== 'peer-unavailable' && fase === 'sala') $('aviso').textContent = 'No hay conexión con el servicio de emparejamiento. Comprueba internet y recarga la página.';
  });
  peer.on('connection', (con) => {
    con.on('open', () => { mandos.add(con); audio(); pintar(); setTimeout(pintar, 500); });
    con.on('data', (d) => d && typeof d === 'object' && mandos.has(con) && orden(d, con));
    con.on('close', () => { mandos.delete(con); girando.delete(con); pintar(); });
  });
}

/* ---------- Bucle ---------- */
// Dentro del GameHub el juego va en un marco ampliado o reducido: cuenta la pantalla real, hasta 1080p.
function densidad() {
  let v = window;
  try { if (window.top.innerWidth) v = window.top; } catch {}
  const real = v === window || !frameElement ? innerWidth * devicePixelRatio : frameElement.getBoundingClientRect().width * v.devicePixelRatio;
  return Math.max(1, Math.min(1920, real) / innerWidth);
}
function avanzar(dt, real) {
  let w = 0; const ahora = performance.now();
  if (fase === 'juego') {
    // La velocidad del brazo se comprime para que el bombo no se desboque
    for (const g of girando.values()) if (ahora - g.t < 350) w = Math.max(w, 5.2 * (1 - Math.exp(-g.w / 5)));
    if (auto) { espera -= dt; if (espera <= 0) solo = true; }
    if (solo) { w = Math.max(w, 3.8); if (progreso() >= 1) sacar(); }
    if (w > 1 && aviso) { aviso = ''; pintar(); }
  }
  bombo.girar(fase === 'juego' ? w : 0);
  bombo.avanzar(dt, real);
  const p = fase === 'juego' ? progreso() : 0;
  $('barra').style.width = p * 100 + '%'; $('barra').parentElement.hidden = fase !== 'juego' || p <= 0;
  if (fase === 'juego' && Math.abs(p - ultimoPaso) >= 0.05) avisar();
}
try { bombo = crearBombo($('c'), { baja: q.get('calidad') === 'baja', densidad }); bombo.llenar(S.salidas); } catch (e) { console.error(e); }
const falta = !bombo ? 'gráficos 3D' : !window.RTCPeerConnection ? 'conexión directa con el móvil' : '';
if (falta) $('aviso').textContent = `Este navegador no tiene ${falta}, así que el juego no funcionará aquí. Prueba con otro navegador de la tele o con un portátil por HDMI.`;
pintar();
if (bombo) {
  bombo.medida();
  let antes = 0;
  const bucle = (t) => { const real = (t - antes) / 1000 || 0; antes = t; avanzar(Math.min(0.08, real), t > 4000 ? real : 0); requestAnimationFrame(bucle); };
  if (q.has('prueba')) window.prueba = { avanzar, bombo, S, orden, get fase() { return fase; } }; else requestAnimationFrame(bucle);
}
if (!falta || q.has('prueba')) abrirSala(memoria(), memoria() ? 3 : 0); else $('qr').hidden = true;
