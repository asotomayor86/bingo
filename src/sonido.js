// Sonido de la tele: choques sintetizados y voz grabada (la app del Fire Stick no trae voz propia).
/* un golpe: modos = [frecuencia, caída en s, nivel] */
function thud(sr,len,modes,soft){
  const d=new Float32Array(len*sr|0);
  for(const[f,dec,v]of modes){
    const r=Math.exp(-1/(dec*sr)),a=2*r*Math.cos(6.2832*f/sr),b=-r*r;let y1=0,y2=0,lp=0;
    for(let i=0;i<d.length;i++){const t=i/sr,x=t<.006?(Math.random()*2-1)*Math.exp(-t/soft):0;lp+=(x-lp)*.6;const y=lp+a*y1+b*y2;y2=y1;y1=y;d[i]+=y*v*(1-r)*2}
  }
  let m=0;for(const x of d)m=Math.max(m,Math.abs(x));for(let i=0;i<d.length;i++)d[i]/=m||1;return d;
}
const rr=(a,b)=>a+Math.random()*(b-a);
const ballHit=sr=>{const k=rr(.8,1.25);return thud(sr,.05,[[950*k,.0035,1],[1900*k*rr(.9,1.1),.0025,.8],[3600*k,.0012,.5]],.0012)};
const cageHit=sr=>{const k=rr(.85,1.2);return thud(sr,.08,[[720*k,.005,1],[1500*k,.004,.8],[3100*rr(.9,1.1),.006,.22]],.0014)};
const woodHit=sr=>{const k=rr(.92,1.08);return thud(sr,.16,[[190*k,.016,1],[410*k,.010,.7],[1100*k,.003,.4]],.002)};
/* traqueteo de muchas bolas: seis segundos, para que no se repita en un giro */
function rattle(sr){
  const n=6*sr|0,d=new Float32Array(n),K=Array.from({length:28},(_,i)=>i%4?ballHit(sr):cageHit(sr));
  for(let i=0;i<1500;i++){
    const at=Math.random()*n|0,t=at/sr,w=.72+.28*Math.sin(t*6.2832*4/6+Math.sin(t*2.0944)*.8);if(Math.random()>w)continue;
    const k=K[Math.random()*28|0],sp=rr(.75,1.2),v=.05+.55*Math.random()**4,m=k.length/sp-1|0;
    for(let j=0;j<m;j++){const p=j*sp,q=p|0;d[(at+j)%n]+=v*(k[q]+(k[q+1]-k[q])*(p-q))}
  }
  return d;
}
function rollNoise(sr){
  const d=new Float32Array(2.1*sr|0);let a=0,b=0,c=0;
  for(let i=0;i<d.length;i++){const t=i/d.length;a+=((Math.random()*2-1)-a)*.05;b+=(a-b)*.05;c+=(b-c)*.008;d[i]=(b-c)*3*(1-t)**1.2*Math.min(1,t*10)*(.8+.2*Math.sin(75*t*(1-t*.41)))}
  return d;
}
let ac, bus, hit, bedG, rollB, ultimo = 0;
export const suena = () => ac?.state === 'running';
export function audio() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    if (bus) return;
    const sr = ac.sampleRate, mk = (a) => { const b = ac.createBuffer(1, a.length, sr); b.getChannelData(0).set(a); return b; }, varios = (n, f) => Array.from({ length: n }, () => mk(f(sr)));
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(ac.destination);
    bus = ac.createGain(); bus.connect(lim);
    const ir = new Float32Array(0.3 * sr | 0); let l = 0;
    for (let i = 0; i < ir.length; i++) { l += ((Math.random() * 2 - 1) - l) * 0.3; ir[i] = l * Math.exp(-i / sr / 0.06); }
    const cn = ac.createConvolver(), wet = ac.createGain(); cn.buffer = mk(ir); wet.gain.value = 0.22; bus.connect(cn).connect(wet).connect(lim);
    hit = [varios(10, ballHit), varios(8, cageHit), varios(4, woodHit)];
    bedG = ac.createGain(); bedG.gain.value = 0; bedG.connect(bus);
    const s = ac.createBufferSource(); s.buffer = mk(rattle(sr)); s.loop = true; s.connect(bedG); s.start();
    rollB = mk(rollNoise(sr));
  } catch {}
}
function pon(b, v, ritmo, en, salida = bus) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = ritmo; g.gain.value = v; s.connect(g).connect(salida); s.start(en || 0); return s; }
let nivelLecho = -1;
export function lecho(v) { if (!bedG || Math.abs(v - nivelLecho) < 0.02) return; nivelLecho = v; bedG.gain.setTargetAtTime(v * 0.75, ac.currentTime, 0.1); }
// Los choques se reparten al azar unas milésimas: si no, suenan al ritmo de los fotogramas y zumban
export function golpe(v, k) {
  if (!suena()) return;
  const n = ac.currentTime;
  if (k < 2) { if (n - ultimo < 0.03 || Math.random() < 0.4) return; ultimo = n; }
  const a = hit[k];
  pon(a[Math.random() * a.length | 0], k < 2 ? Math.min(0.5, 0.05 + v * 0.35) : Math.min(0.8, v * 0.8), rr(0.85, 1.15), k < 2 ? n + Math.random() * 0.045 : 0);
}
export function rodar() { if (suena()) pon(rollB, 0.7, 1); }
export function campana() {
  if (!suena()) return;
  for (const [f, en] of [[880, 0], [1320, 0.12]]) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + en; o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.5); }
}
/* voz: una o varias pistas seguidas */
const pistas = new Map(); let turno = 0, sonando = null;
const cargar = (k) => { if (!pistas.has(k)) pistas.set(k, fetch(`voz/${k}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => new Promise((si, no) => ac.decodeAudioData(b, si, no))).catch(() => { pistas.delete(k); return null; })); return pistas.get(k); };
export async function cantar(ks) {
  if (!ac) return;
  const yo = ++turno; try { sonando?.stop(); } catch {}
  for (const b of await Promise.all(ks.map(cargar))) {
    if (yo !== turno || !b) continue;
    sonando = pon(b, 1, 1, 0, ac.destination);
    await new Promise((r) => setTimeout(r, b.duration * 1000 + 120));
  }
}
