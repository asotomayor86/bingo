// Conexión directa tele <-> móviles. PeerJS solo se usa para emparejarlos.
import { Peer } from 'peerjs';
export const q = new URLSearchParams(location.search);
const propio = q.get('servidor'); // ej. ?servidor=192.168.1.10:9000 para usar uno propio
export const idSala = (c) => 'bingo-tv-es-' + c.toLowerCase();
export function crearPeer(id) {
  const op = propio ? { host: propio.split(':')[0], port: +propio.split(':')[1] || 443, path: '/', secure: !propio.includes(':') } : {};
  return id ? new Peer(id, op) : new Peer(op);
}
export const urlMando = (sala) => {
  const u = new URL('mando.html', location.href);
  u.search = '';
  u.searchParams.set('sala', sala);
  if (propio) u.searchParams.set('servidor', propio);
  return u.href;
};
