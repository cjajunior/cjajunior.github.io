// Sons do programa, todos sintetizados na hora (nenhum arquivo de áudio).
let ctx = null, saida = null, ruidoBuf = null;
const ler = () => { try { return localStorage.getItem('berlinda.mudo') === '1'; } catch { return false; } };
let mudo = ler();
export const estaMudo = () => mudo;
export function mudar(v) { mudo = v; try { localStorage.setItem('berlinda.mudo', v ? '1' : '0'); } catch { /* aba anônima */ } if (saida) saida.gain.setTargetAtTime(v ? 0 : 2.4, ctx.currentTime, 0.02); }

// o navegador só libera som depois de um toque
export function destravar() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ctx.destination);
      saida = ctx.createGain(); saida.gain.value = mudo ? 0 : 2.4; saida.connect(comp);
      ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start();
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
const pronto = () => ctx && !mudo && ctx.state === 'running' && !document.hidden;

function nota(f, em, dur, { tipo = 'triangle', vol = 0.2, ate = f, ataque = 0.006, filtro } = {}) {
  const t = ctx.currentTime + em, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate !== f) o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (filtro) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = filtro; o.connect(b); b.connect(g); } else o.connect(g);
  g.connect(saida); o.start(t); o.stop(t + dur + 0.03);
}
function chiado(em, dur, { vol = 0.2, f = 1800, q = 0.8, ate = f, tipo = 'bandpass', ataque = 0.004 } = {}) {
  const t = ctx.currentTime + em, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = ruidoBuf; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (ate !== f) b.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(saida); s.start(t, Math.random()); s.stop(t + dur + 0.03);
}
const palmas = (em, dur, forca = 1) => { for (let k = 0; k < dur * 34; k++) { const t = Math.random() * dur, v = Math.min(1, t * 5) * Math.min(1, (dur - t) * 1.6); chiado(em + t, 0.05, { vol: 0.10 * forca * v + 0.001, f: 900 + Math.random() * 1700, q: 1.6 }); } };

const S = {
  toque() { nota(520, 0, 0.07, { vol: 0.13, ate: 780 }); },
  marcar() { nota(430, 0, 0.06, { tipo: 'square', vol: 0.05, ate: 560, filtro: 2200 }); chiado(0, 0.03, { vol: 0.08, f: 2600 }); },
  confirmar() { nota(392, 0, 0.09, { vol: 0.17 }); nota(587, 0.07, 0.16, { vol: 0.17 }); },
  roleta() { chiado(0, 0.022, { vol: 0.20, f: 2500, q: 3 }); nota(1500, 0, 0.018, { tipo: 'square', vol: 0.03 }); },
  parou() { nota(523, 0, 0.12, { vol: 0.17 }); nota(784, 0.10, 0.34, { vol: 0.19 }); },
  pergunta() { chiado(0, 0.24, { vol: 0.11, f: 500, ate: 3600, q: 0.7, ataque: 0.10 }); nota(294, 0.10, 0.34, { vol: 0.10 }); nota(440, 0.10, 0.34, { vol: 0.08 }); },
  tique(final) { nota(final ? 1180 : 880, 0, 0.05, { tipo: 'square', vol: 0.055, filtro: 3000 }); chiado(0, 0.02, { vol: 0.07, f: 3400 }); },
  suspense() { for (let k = 0; k < 26; k++) { const t = k * 0.058; chiado(t, 0.07, { vol: 0.05 + 0.10 * (k / 26), f: 230, q: 0.9, tipo: 'lowpass' }); nota(92, t, 0.06, { tipo: 'sine', vol: 0.05 + 0.12 * (k / 26) }); } },
  certo() { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.085, 0.34, { vol: 0.19 })); nota(1319, 0.36, 0.55, { vol: 0.12 }); palmas(0.18, 1.7); },
  errado() { nota(220, 0, 0.30, { tipo: 'sawtooth', vol: 0.15, ate: 196, filtro: 900 }); nota(175, 0.30, 0.62, { tipo: 'sawtooth', vol: 0.17, ate: 110, filtro: 750 }); },
  tempo() { nota(170, 0, 0.75, { tipo: 'square', vol: 0.12, filtro: 1000 }); nota(178, 0, 0.75, { tipo: 'square', vol: 0.10, filtro: 1000 }); },
  fuga() { for (let k = 0; k < 3; k++) { nota(740, k * 0.24, 0.12, { tipo: 'square', vol: 0.09, filtro: 2600 }); nota(554, k * 0.24 + 0.12, 0.12, { tipo: 'square', vol: 0.09, filtro: 2600 }); } nota(420, 0.76, 0.6, { tipo: 'sawtooth', vol: 0.12, ate: 90, filtro: 1200 }); },
  entrou() { nota(587, 0, 0.10, { vol: 0.13 }); nota(880, 0.09, 0.20, { vol: 0.14 }); },
  fala() { nota(300, 0, 0.09, { tipo: 'sine', vol: 0.17, ate: 620 }); },
  suavez() { nota(659, 0, 0.13, { vol: 0.19 }); nota(784, 0.12, 0.13, { vol: 0.19 }); nota(988, 0.24, 0.32, { vol: 0.20 }); },
  carta() { chiado(0, 0.10, { vol: 0.16, f: 1500, ate: 4200, q: 0.9 }); },
  vitoria() { [[523, 0], [523, 0.14], [523, 0.28], [698, 0.42], [880, 0.70], [784, 0.92], [1047, 1.14]].forEach(([f, t]) => { nota(f, t, 0.36, { vol: 0.18 }); nota(f / 2, t, 0.36, { vol: 0.10, tipo: 'sawtooth', filtro: 1400 }); }); palmas(0.7, 3.6, 1.15); },
};
export const som = Object.fromEntries(Object.entries(S).map(([k, f]) => [k, (...a) => { if (pronto()) try { f(...a); } catch (e) { window.__somErro?.push(`${k}: ${e.message}`); /* som nunca derruba o jogo */ } }]));
export const tremer = (p) => { try { if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(p); } catch { /* sem vibração */ } };
