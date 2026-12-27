import { crearPeer, idSala, q } from './red.js';
import { Manivela } from './manivela.js';
import { audio, cantar } from './sonido.js';
import { APODOS } from './numeros.js';
import { despedida, salidaMovil } from './salida.js';

const $ = (id) => document.getElementById(id);
if (q.get('sala')) { $('sala').value = q.get('sala'); $('lsala').hidden = true; }
let peer, con, est = null, dentro = false, reintento;
const enviar = (m) => con?.open && con.send(m);

/* ---------- Conexión ---------- */
$('entrada').onsubmit = async (e) => {
  e.preventDefault();
  if ($('sala').value.trim().length !== 4) return void ($('error').textContent = 'Escribe las 4 letras que salen en la tele.');
  $('entrar').disabled = true; audio();
  // iPhone solo da acceso al movimiento si se pide desde un toque
  try { await window.DeviceMotionEvent?.requestPermission?.(); } catch {}
  // En Android evita que la pantalla gire con el gesto; en iPhone no existe y no pasa nada
  try { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.('portrait'); } catch {}
  $('error').textContent = 'Conectando con la tele…'; conectar(); despierto();
};
async function despierto() { try { await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && dentro) { despierto(); audio(); if (!con?.open) conectar(); } });
function conectar() {
  clearTimeout(reintento); peer?.destroy();
  const p = (peer = crearPeer());
  const fallo = (texto) => {
    if (p !== peer) return;
    est = null; pintar(); $('error').textContent = texto; $('entrar').disabled = false;
    clearTimeout(reintento); if (dentro) reintento = setTimeout(conectar, 2000);
  };
  reintento = setTimeout(() => fallo('La tele no responde. Comprueba que los dos estáis en la misma wifi.'), 12000);
  p.on('error', (e) => fallo(e.type === 'peer-unavailable' ? 'No encuentro esa sala. Revisa el código de la tele.' : 'No se ha podido conectar. Vuelve a intentarlo.'));
  p.on('open', () => {
    con = p.connect(idSala($('sala').value.trim()), { reliable: true });
    con.on('close', () => fallo('Se ha cortado la conexión.'));
    con.on('data', (d) => {
      if (p !== peer) return;
      if (d.t === 'canta') return cantar(d.pistas);
      if (d.t === 'cerrada') return irse(despedida(d));
      if (d.t === 'mudanza') {
        $('sala').value = d.sala; const u = new URL(location.href); u.searchParams.set('sala', d.sala); history.replaceState(null, '', u);
        est = null; pintar(); clearTimeout(reintento); reintento = setTimeout(conectar, 1800); return;
      }
      if (d.t !== 'estado') return;
      clearTimeout(reintento);
      if (est && d.listo >= 1 && est.listo < 1) navigator.vibrate?.([60, 50, 60]);
      if (est && d.total > est.total) navigator.vibrate?.(150);
      est = d; dentro = true; pintar();
    });
  });
}
function irse(texto) {
  const p = peer; peer = con = est = null; dentro = false; clearTimeout(reintento);
  setTimeout(() => p?.destroy(), 400);
  document.exitFullscreen?.().catch(() => {});
  const u = new URL(location.href); u.searchParams.delete('sala'); history.replaceState(null, '', u);
  $('sala').value = ''; $('lsala').hidden = false; $('entrar').disabled = false; $('error').textContent = texto; $('menu').hidden = true; pintar();
}

/* ---------- Girar ---------- */
const man = new Manivela();
let sensor = false, wMovil = 0, dedo = null, wDedo = 0, ang = 0, vel = 0, enviado = 0;
addEventListener('devicemotion', (e) => {
  const a = e.acceleration?.x != null ? e.acceleration : e.accelerationIncludingGravity, r = e.rotationRate;
  if (!a || a.x == null) return;
  if (!sensor) { sensor = true; pintar(); }
  wMovil = man.medir(performance.now() / 1000, [a.x, a.y, a.z], r && r.alpha != null ? [r.alpha, r.beta, r.gamma] : null); tMovil = performance.now();
});
let tMovil = 0;
const rueda = $('rueda'), angulo = (e) => { const b = rueda.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
rueda.addEventListener('pointerdown', (e) => { try { rueda.setPointerCapture(e.pointerId); } catch {} dedo = { a: angulo(e), t: performance.now() }; });
rueda.addEventListener('pointermove', (e) => {
  if (!dedo) return;
  const a = angulo(e), t = performance.now(), dt = Math.max(0.008, (t - dedo.t) / 1000); let d = a - dedo.a; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
  wDedo += (Math.min(20, Math.abs(d) / dt) - wDedo) * Math.min(1, dt / 0.12); dedo = { a, t };
});
for (const x of ['pointerup', 'pointercancel']) rueda.addEventListener(x, () => (dedo = null));
document.addEventListener('contextmenu', (e) => e.preventDefault());
let antes = 0;
function bucle(t) {
  const dt = Math.min(0.1, (t - antes) / 1000 || 0); antes = t;
  if (!dedo || performance.now() - dedo.t > 120) wDedo *= Math.exp(-dt * 6);
  const juega = est?.fase === 'juego' && $('menu').hidden, movil = performance.now() - tMovil < 300 ? wMovil : 0, w = juega ? Math.max(movil, wDedo > 1 ? wDedo : 0) : 0;
  vel += (w - vel) * Math.min(1, dt * 6); ang += vel * dt * 0.75;
  $('aspa').style.transform = `rotate(${ang}rad)`;
  if (w > 0 && t - enviado > 50) { enviado = t; enviar({ t: 'gira', w: Math.round(w * 10) / 10 }); }
  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);

/* ---------- Pantalla ---------- */
function pintar() {
  const previa = est?.fase === 'sala';
  $('entrada').hidden = dentro; $('previa').hidden = !dentro || !previa; $('juego').hidden = !dentro || previa;
  if (!dentro) return;
  if (previa) {
    const sigue = est.total > 0 && est.total < 90;
    $('seguir').hidden = !sigue; $('seguir').textContent = `Seguir la partida (${est.total} ${est.total === 1 ? "bola" : "bolas"})`;
    $('nueva').textContent = sigue ? 'Partida nueva' : 'Empezar'; $('nueva').className = sigue ? 'borde' : '';
    return;
  }
  const n = est?.ultimas.at(-1), listo = est?.listo >= 1, juega = est?.fase === 'juego', fin = est?.total > 89;
  $('num').textContent = est?.fase === 'sale' ? '?' : n || '–';
  $('apodo').textContent = !est ? 'Reconectando…' : est.fase === 'sale' ? 'Mira la tele' : fin ? 'Han salido todas' : (est.apodos && APODOS[n]) || `${est.total} de 90`;
  $('antes').textContent = est?.ultimas.length > 1 ? 'Antes: ' + est.ultimas.slice(0, -1).reverse().join(', ') : '';
  $('ayuda').textContent = !juega || fin ? '' : est.auto ? 'En automático. El bombo gira solo.' : listo ? '¡Listo! Ya puedes sacar la bola.' : sensor ? 'Agarra bien el móvil y dale vueltas, como a una manivela. También vale girar la rueda con el dedo.' : 'Gira la rueda con el dedo.';
  $('sacar').disabled = !juega || !listo || fin || est.auto;
  $('sacar').textContent = est?.fase === 'sale' ? 'Saliendo…' : listo ? 'Sacar bola' : 'Gira el bombo';
  $('sacar').style.setProperty('--p', (juega ? est.listo : 0) * 100 + '%');
  document.body.classList.toggle('listo', !!(juega && listo && !est.auto));
  for (const b of ['linea', 'bingo', 'repetir']) $(b).disabled = !juega || !est.total;
  $('deshacer').disabled = !juega || !est?.total;
  if (est) { $('auto').textContent = est.auto ? 'Parar el automático' : 'Automático: que gire solo'; $('pausa').value = est.pausa; $('pausav').textContent = est.pausa; $('apodos').checked = est.apodos; $('vozm').checked = est.vozMovil; }
}
$('seguir').onclick = () => enviar({ t: 'empezar' });
$('nueva').onclick = () => enviar({ t: 'empezar', nueva: true });
$('sacar').onclick = () => enviar({ t: 'sacar' });
for (const b of ['linea', 'bingo', 'repetir']) $(b).onclick = () => enviar({ t: b });
const cerrar = () => ($('menu').hidden = true);
const sinDudas = salidaMovil({ enPartida: () => !!est && est.fase !== 'sala', enviar, cerrarMenu: cerrar });
$('abrir').onclick = () => { sinDudas(); $('otrap').textContent = 'Terminar esta partida'; $('enjuego').hidden = est?.fase === 'sala'; $('menu').hidden = false; $('cerrar').focus(); };
$('cerrar').onclick = cerrar;
$('auto').onclick = () => { enviar({ t: 'auto', si: !est?.auto }); cerrar(); };
$('deshacer').onclick = () => { enviar({ t: 'deshacer' }); cerrar(); };
$('otrap').onclick = () => { const t = '¿Seguro? Pulsa otra vez'; if ($('otrap').textContent !== t) return void ($('otrap').textContent = t); enviar({ t: 'sala' }); cerrar(); };
$('pausa').oninput = () => { $('pausav').textContent = $('pausa').value; enviar({ t: 'ajuste', pausa: +$('pausa').value }); };
$('apodos').onchange = () => enviar({ t: 'ajuste', apodos: $('apodos').checked });
$('vozm').onchange = () => { audio(); enviar({ t: 'ajuste', vozMovil: $('vozm').checked }); };
$('irse').onclick = () => { enviar({ t: 'salir' }); irse('Has salido. Escanea el código de la tele o escribe sus 4 letras.'); };
