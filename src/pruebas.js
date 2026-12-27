import assert from 'node:assert';
import { Manivela } from './manivela.js';
import { frase } from './numeros.js';
const G = 9.81, ruido = () => (Math.random() - 0.5) * 0.6;
function media(f, seg = 4, hz = 60) { const m = new Manivela(); let z = 0, n = 0; for (let i = 0; i < seg * hz; i++) { const t = i / hz, [a, g] = f(t), w = m.medir(t, a.map((x) => x + ruido()), g); if (t > 1.5) { z += w; n++; } } return z / n; }
const W = 2 * Math.PI, A = (f, r) => (W * f) ** 2 * r;
const casos = {
  'quieto': [media(() => [[0, 0, 0], [0, 0, 0]]), 0, 0.2],
  'círculos con muñeca suelta, 1 vuelta/s': [media((t) => [[A(1, .2) * Math.cos(W * t), A(1, .2) * Math.sin(W * t), 0], [0, 0, 0]]), 5, 7.5],
  'círculos con gravedad incluida': [media((t) => [[A(1, .2) * Math.cos(W * t), A(1, .2) * Math.sin(W * t) + G, 0], [0, 0, 0]]), 5, 7.5],
  'elipse achatada, 1,3 vueltas/s': [media((t) => [[A(1.3, .2) * Math.cos(W * 1.3 * t), .5 * A(1.3, .2) * Math.sin(W * 1.3 * t), 0], [0, 0, 0]]), 6, 10],
  'muñeca rígida, 1 vuelta/s': [media(() => [[A(1, .2), 0, 0], [0, 0, 360]]), 5, 7.5],
  'sacudida recta': [media((t) => [[14 * Math.sin(W * 2.5 * t), 0, 0], [0, 0, 0]]), 0, 1.3],
  'andar': [media((t) => [[1.2 * Math.sin(W * .9 * t), 3 * Math.sin(W * 1.8 * t), .6], [20 * Math.sin(W * .9 * t), 0, 10]]), 0, 1.3],
};
for (const [n, [v, a, b]] of Object.entries(casos)) { console.log(n + ':', v.toFixed(2), 'rad/s'); assert(v >= a && v <= b, n); }
assert.equal(frase(45), '¡El cuarenta y cinco! cuatro, cinco.');
console.log('Todo bien');
