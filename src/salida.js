// Salida común de los juegos party del GameHub. Este archivo es el mismo en todos: si cambia, se copia a los demás.
// Norma completa en INTEGRACION-JUEGOS.md (repo del hub), «Salir y volver al GameHub».
const SEGURO = '¿Seguro? Se acaba la partida';
// Dentro del hub cada juego cuelga de su ruta (/bolos/…); en su propia web está en la raíz
export const irAlHub = () => { location.href = location.pathname.replace(/[^/]*$/, '') === '/' ? 'https://gamehub.family/' : '/hub/'; };

// A media partida pide una segunda pulsación
function pulsar(b, enPartida, hacer) {
  const texto = b.textContent; let reloj;
  const vuelve = () => { clearTimeout(reloj); b.textContent = texto; };
  b.onclick = () => {
    if (enPartida() && b.textContent !== SEGURO) { b.textContent = SEGURO; clearTimeout(reloj); return void (reloj = setTimeout(vuelve, 4000)); }
    vuelve(); hacer();
  };
  return vuelve;
}

/* Tele: barra abajo a la izquierda. Fija en la pantalla de espera; el resto del tiempo sale con ↓ y se va sola.
   fija(): ¿pantalla de espera?  enPartida(): ¿se perdería algo?  nuevaSala()  despedir(): avisa a los móviles */
export function salidaTele({ fija, enPartida, nuevaSala, despedir }) {
  const css = document.createElement('style');
  css.textContent = `#salida{position:fixed;left:5vw;bottom:4vh;display:flex;gap:1.6vh;z-index:20}#salida[hidden]{display:none}
#salida button{font:700 2.8vh Barlow,sans-serif;color:#f4f1fb;background:#18122af2;border:.25vh solid #f4f1fb88;border-radius:1vh;padding:1.3vh 2.2vh;min-width:33vh;cursor:pointer}
#salida button:focus{outline:.55vh solid #f5c451;outline-offset:.4vh}`;
  const nav = document.createElement('nav'); nav.id = 'salida'; nav.hidden = true;
  nav.innerHTML = '<button>Volver al GameHub</button><button>Abrir otra sala</button>';
  document.head.append(css); document.body.append(nav);
  const B = [...nav.children]; let abierta = false, reloj;
  const pintar = () => { nav.hidden = !fija() && !abierta; if (nav.hidden && nav.contains(document.activeElement)) document.activeElement.blur(); };
  const cierra = () => { clearTimeout(reloj); abierta = false; document.activeElement?.blur?.(); pintar(); };
  const abre = () => { abierta = true; clearTimeout(reloj); reloj = setTimeout(cierra, 7000); pintar(); };
  const alHub = () => { despedir(); setTimeout(irAlHub, 400); };
  pulsar(B[0], enPartida, () => { cierra(); alHub(); }); pulsar(B[1], enPartida, () => { cierra(); nuevaSala(); });
  addEventListener('keydown', (e) => {
    const i = B.indexOf(document.activeElement);
    if (i < 0 && e.key !== 'ArrowDown') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (i < 0) { abre(); return B[0].focus(); }
    if (e.key === 'ArrowUp' || e.key === 'Escape') return cierra();
    abre();
    if (e.key === 'ArrowLeft') B[0].focus();
    if (e.key === 'ArrowRight') B[1].focus();
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) B[i].click();
  }, true);
  addEventListener('mousemove', (e) => { if (!fija() && (e.movementX || e.movementY)) abre(); });
  pintar();
  setInterval(pintar, 250);
  return { alHub };
}

/* Móvil: los botones #hub0 (entrada), #alhub y #nsala (menú) ya están en la página */
export function salidaMovil({ enPartida, enviar, cerrarMenu }) {
  const $ = (id) => document.getElementById(id);
  $('hub0').onclick = irAlHub;
  // La tele y este móvil vuelven juntos
  const a = pulsar($('alhub'), enPartida, () => { enviar({ t: 'hub' }); $('alhub').textContent = 'Volviendo…'; setTimeout(irAlHub, 500); });
  const b = pulsar($('nsala'), enPartida, () => { enviar({ t: 'nueva' }); cerrarMenu(); });
  return () => { a(); b(); }; // al abrir el menú, sin preguntas a medias
}
export const despedida = (d) => (d.hub ? 'La tele ha vuelto al GameHub.' : 'La sala se ha cerrado. Escanea el código nuevo de la tele.');
