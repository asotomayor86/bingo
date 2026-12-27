// Del movimiento del móvil a la velocidad de la manivela, en radianes por segundo.
// Solo cuentan los círculos: al dar vueltas, la aceleración va girando de dirección (si la muñeca
// queda suelta) o gira el propio móvil (si queda rígida). Una sacudida o un paseo no suman vueltas.
const VENTANA = 0.7;
export class Manivela {
  constructor() { this.reiniciar(); }
  reiniciar() { this.s = null; this.p = null; this.c = []; this.t = null; }
  // t en segundos, a en m/s² (con o sin gravedad), g en grados/s
  medir(t, a, g) {
    const dt = this.t === null ? 0 : t - this.t; this.t = t;
    if (!this.s || dt > 0.3) { this.s = [...a]; this.m = [...a]; this.p = null; this.c = []; return 0; }
    if (dt <= 0) return this.w || 0;
    const k = 1 - Math.exp(-dt / 0.05), km = 1 - Math.exp(-dt / 0.9);
    const v = a.map((x, i) => { this.s[i] += (x - this.s[i]) * k; this.m[i] += (this.s[i] - this.m[i]) * km; return this.s[i] - this.m[i]; });
    const p = this.p, lv = Math.hypot(...v); this.p = v;
    let d = [0, 0, 0];
    if (p) {
      const lp = Math.hypot(...p), x = [p[1] * v[2] - p[2] * v[1], p[2] * v[0] - p[0] * v[2], p[0] * v[1] - p[1] * v[0]], lx = Math.hypot(...x);
      const an = Math.atan2(lx, p[0] * v[0] + p[1] * v[1] + p[2] * v[2]);
      if (lv > 1.3 && lp > 1.3 && lx > 0 && an < 1.3) d = x.map((q) => (q / lx) * an);
    }
    const r = g ? g.map((q) => ((q || 0) * Math.PI / 180) * dt) : [0, 0, 0];
    this.c.push({ t, d, r });
    while (t - this.c[0].t > VENTANA) this.c.shift();
    const suma = (e) => Math.hypot(...[0, 1, 2].map((i) => this.c.reduce((z, q) => z + q[e][i], 0))) / VENTANA;
    const w = Math.max(suma('d'), suma('r'));
    return (this.w = w < 1.8 ? 0 : Math.min(w, 20));
  }
}
