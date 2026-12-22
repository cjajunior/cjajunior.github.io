// Vigia da berlinda: quem está respondendo não pode sair da tela.
// Vale trocar de aba ou de app, bloquear o celular, fechar ou recarregar a página e, na regra rigorosa, abrir outra janela por cima.
import { agora, mandarFuga } from './rede.js';

let alvo = null, espera = 0, aviso = () => {};
export const aoFugir = (f) => { aviso = f; };

function fugir(motivo) {
  if (!alvo) return;
  if (!alvo.feito) { alvo.feito = true; aviso(motivo); }
  mandarFuga(alvo.n);
}

// a = { id, n, desde, rigor } enquanto a pergunta é da pessoa; null quando não é
export function vigiar(a) {
  if (alvo?.id === a?.id) { if (alvo) alvo.rigor = a.rigor; return; }
  clearTimeout(espera); alvo = a && { ...a, feito: false };
  if (!alvo) return;
  // a pergunta já tinha sido sorteada quando esta página abriu: ela fechou ou recarregou no meio
  if (agora() - alvo.desde > performance.now() + 700) fugir('recarregou');
  else if (document.hidden) fugir('tela');
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) fugir('tela');
  else if (alvo?.feito) fugir('tela'); // voltou: garante que o aviso chegou
});
window.addEventListener('pagehide', () => fugir('tela'));
document.addEventListener('freeze', () => fugir('tela'));
window.addEventListener('blur', () => { clearTimeout(espera); if (alvo?.rigor) espera = setTimeout(() => { if (alvo?.rigor && !document.hasFocus()) fugir('janela'); }, 1200); });
window.addEventListener('focus', () => clearTimeout(espera));

// tela sempre acesa enquanto a pessoa está numa sala
let trava = null, quero = false;
async function acender() { if (!quero || trava || document.hidden || !navigator.wakeLock) return; try { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } catch { trava = null; } }
export function telaAcesa(sim) { quero = sim; if (sim) acender(); else { trava?.release().catch(() => {}); trava = null; } }
document.addEventListener('visibilitychange', acender);
document.addEventListener('pointerdown', acender);
