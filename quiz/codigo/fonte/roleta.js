// A roleta dos assuntos. Para no mesmo lugar em todos os aparelhos, porque o giro sai do número do turno.
import { html } from 'htm/preact';
import { useEffect, useRef } from 'preact/hooks';
import { agora } from './rede.js';
import { assunto } from './textos.js';
import { Traco } from './icones.js';
import { som } from './som.js';

const PI2 = Math.PI * 2, R = 92;
const ponto = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
function fatia(i, n) {
  if (n === 1) return `M0 ${-R}A${R} ${R} 0 1 1 0 ${R}A${R} ${R} 0 1 1 0 ${-R}z`;
  const [x0, y0] = ponto(i / n * PI2, R), [x1, y1] = ponto((i + 1) / n * PI2, R);
  return `M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A${R} ${R} 0 ${n < 2.5 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}z`;
}
const freio = (p) => 1 - (1 - p) ** 3.2;
const poucoMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Roleta({ cats, alvo, para, semente = 0, children }) {
  const disco = useRef(null), ang = useRef(0);
  const n = cats.length, raio = n === 1 ? 0 : n > 9 ? 71 : 65, esc = Math.min(1.35, n === 1 ? 1.35 : (PI2 * raio / n - 6) / 24);
  useEffect(() => {
    let raf = 0;
    const por = (g) => { ang.current = g; disco.current?.setAttribute('transform', `rotate(${g.toFixed(2)})`); };
    if (alvo) {
      const i = Math.max(0, cats.indexOf(alvo)), jogo = ((semente * 7919) % 100 / 100 - 0.5) * 0.66;
      const fim = -((i + 0.5 + jogo) * 360 / n), de = ang.current % 360, voltas = poucoMovimento() ? 1 : 6;
      const ate = fim + 360 * Math.ceil((de - fim) / 360) + 360 * voltas, ini = agora(), dur = para - ini;
      if (dur < 250) { por(ate); return; }
      let antes = Math.floor(de / (360 / n));
      const roda = () => {
        const p = Math.min(1, (agora() - ini) / dur), g = de + (ate - de) * freio(p); por(g);
        const casa = Math.floor(g / (360 / n)); if (casa !== antes) { antes = casa; if (p < 0.995) som.roleta(); }
        if (p < 1) raf = requestAnimationFrame(roda); else som.parou();
      };
      raf = requestAnimationFrame(roda);
    } else if (!poucoMovimento()) {
      let ant = 0; const roda = (t) => { if (ant) por(ang.current + Math.min(60, t - ant) * 0.012); ant = t; raf = requestAnimationFrame(roda); }; raf = requestAnimationFrame(roda);
    }
    return () => cancelAnimationFrame(raf);
  }, [alvo, para, n]);
  return html`<div class="roleta">
    <svg viewBox="-106 -112 212 218" aria-hidden="true">
      <circle r="103" fill="#5b0f2d" /><circle r="99" fill="#ffc83d" />
      <g ref=${disco}>
        ${cats.map((c, i) => { const [x, y] = ponto((i + 0.5) / n * PI2, raio); return html`<g key=${c}>
          <path d=${fatia(i, n)} fill=${assunto(c).cor} stroke="#3a0e2c" stroke-width="1.5" />
          <g transform=${`translate(${x} ${y}) rotate(${(i + 0.5) / n * 360}) scale(${esc.toFixed(3)}) translate(-12 -12)`} color=${assunto(c).escuro ? '#2a0a1e' : '#fff'}><${Traco} n=${c} /></g>
        </g>`; })}
      </g>
      ${Array.from({ length: 20 }, (_, i) => { const [x, y] = ponto(i / 20 * PI2, 95.500); return html`<circle key=${i} class=${`lamp ${i % 2 ? 'b' : ''}`} cx=${x} cy=${y} r="2.700" />`; })}
      <path d="M-9 -110h18L0 -86z" fill="#fffdf7" stroke="#3a0e2c" stroke-width="2.500" stroke-linejoin="round" />
    </svg>
    <div class="miolo">${children}</div>
  </div>`;
}
