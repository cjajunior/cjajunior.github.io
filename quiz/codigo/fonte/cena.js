// Direção de cena: transforma o estado da sala no que acontece no palco 3D e nos sons.
import { Palco } from './palco.js';
import { agora, loja, ouvirFala, chave } from './rede.js';
import { som, tremer } from './som.js';
import { FALAS, LETRAS } from './textos.js';

export let palco = null;
let camada = null, lampadas = null, acesas = -1, chegando = false, falasDe = new Map(), relogios = [], atual = null, ultimoSeg = null, tenso = false, medida = null;
const limpar = () => { relogios.forEach(clearTimeout); relogios = []; };
const em = (quando, f) => { const d = quando - agora(); if (d > -900) relogios.push(setTimeout(f, Math.max(0, d))); };

// celular sem fôlego ou bonecos que não carregam: troca o 3D pelos retratos e o jogo segue
let desistir = () => {};
export function montarPalco(tela, baloes, lamps, aoPesar) {
  desistir = () => { if (!palco) return; palco.parou = true; palco = null; setInterval(quadro, 200); aoPesar?.(); };
  camada = baloes; lampadas = lamps;
  try {
    if (window.__sem3d || new URLSearchParams(location.search).has('sem3d')) throw new Error('sem 3d');
    palco = new Palco(tela, { base: './3d/' });
    if (window.__parado) { window.__quadro = (dt = 1 / 30, n = 1) => { for (let i = 0; i < n; i++) palco.passo(dt); palco.medir(); palco.desenhar(); quadro(); }; } else palco.ligar(quadro, () => desistir());
    return true;
  } catch { palco = null; setInterval(quadro, 200); return false; }
}

/* ------------------------------------------------ a cada quadro: lâmpadas do tempo, tique-taque e balões */
function acender(frac, aviso) {
  if (!lampadas) return; const n = lampadas.children.length, k = frac == null ? -1 : Math.ceil(frac * n), id = aviso ? -100 - k : k;
  if (id === acesas) return; acesas = id; lampadas.className = `lampadas ${k < 0 ? 'festa' : aviso ? 'aviso' : ''}`;
  for (let i = 0; i < n; i++) lampadas.children[i].className = k < 0 || i < k ? '' : 'off';
}
function quadro() {
  const e = loja.estado, t = e?.turno; let marcou = false;
  if (atual?.tela === 'jogo' && e?.fase === 'pergunta' && agora() >= t.comeca) {
    const resta = t.termina - agora(), frac = Math.max(0, Math.min(1, resta / (t.termina - t.comeca))), aviso = resta < 5200;
    palco?.tempo(frac, aviso); acender(frac, aviso); marcou = true;
    if (!tenso && frac < 0.42) { tenso = true; palco?.humor(e.vez, 'tenso'); }
    const s = Math.ceil(resta / 1000); if (s !== ultimoSeg) { ultimoSeg = s; if (s <= 5 && s >= 1) som.tique(s <= 2); }
  }
  if (!marcou) acender(null);
  if (!camada || !palco) return;
  const esperando = !!elencoAntes && palco.gente.size === 0; if (esperando !== chegando) { chegando = esperando; camada.parentElement.classList.toggle('chegando', esperando); }
  for (const el of camada.children) {
    const p = palco.onde(el.dataset.id); if (!p || !p.visivel) { el.style.opacity = 0; continue; }
    const w = el._w ||= el.offsetWidth, h = el.offsetHeight, lado = el.dataset.lado && p.y < h + 8 ? w / 2 + palco.h * 0.13 : 0; // sem espaço em cima, vai para o lado
    const x = Math.max(6 + w / 2, Math.min(palco.w - 6 - w / 2, p.x - lado)), y = Math.max(h + 6, lado ? p.y + h * 0.8 + palco.h * 0.17 : p.y); el.style.opacity = 1;
    el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    if (!lado) el.style.setProperty('--bico', `${Math.max(-w / 2 + 14, Math.min(w / 2 - 14, p.x - x)).toFixed(1)}px`);
  }
}

/* ------------------------------------------------ balões de fala */
let redesenhar = () => {};
export const aoFalar = (f) => { redesenhar = f; };
ouvirFala((de, id) => {
  const f = FALAS.find((x) => x.id === id); if (!f) return;
  const antes = falasDe.get(de); if (antes && Date.now() - antes.em < 900) return; // ninguém metralha
  falasDe.set(de, { texto: f.texto, em: Date.now() }); som.fala(); redesenhar();
  const e = loja.estado; if (!(e?.fase === 'pergunta' && e.vez === de) && e?.fase !== 'fim') palco?.humor(de, f.mov, { depois: 'parado', dur: 2.4 });
  setTimeout(() => { if (Date.now() - (falasDe.get(de)?.em || 0) >= 2550) { falasDe.delete(de); redesenhar(); } }, 2600);
});
export function baloes(e) {
  const b = [...falasDe].map(([id, f]) => ({ id, texto: f.texto }));
  if (e && atual?.tela === 'jogo' && (e.fase === 'pergunta' && agora() >= e.turno.comeca || e.fase === 'resultado' && e.turno.escolha != null && agora() < e.turno.resolvido + 1600)) {
    const op = e.fase === 'resultado' ? e.turno.escolha : loja.escolha?.q === chave(e) ? loja.escolha.op : null;
    if (!falasDe.has(e.vez)) b.push({ id: e.vez, texto: op == null ? '…' : `${LETRAS[op]}${e.fase === 'resultado' ? '!' : '?'}`, letra: true });
  }
  return b;
}

/* ------------------------------------------------ roteiro */
const elenco = (js) => palco?.jogadores(js.map((j) => ({ id: j.id, avatar: j.avatar }))).catch(() => desistir());
let elencoAntes = '';
function convocar(js) { const k = js.map((j) => j.id + j.avatar).join(); if (k === elencoAntes) return; const cresceu = elencoAntes && js.length > elencoAntes.split(',').filter(Boolean).length; elencoAntes = k; elenco(js); if (cresceu) som.entrou(); }

export function dirigir(c) {
  // c = { tela: 'inicio', gente, quem } | { tela: 'sala' | 'jogo' | 'fim', e, eu }
  const id = c.tela === 'jogo' ? `${c.e.partida}.${c.e.turno.n}.${c.e.fase}.${c.e.turno.q || 0}` : c.tela === 'fim' ? `fim${c.e.partida}` : c.tela;
  const trocou = atual?.id !== id, vinhaDoPodio = atual?.tela === 'fim';
  const antes = atual; atual = { ...c, id }; palco?.letreiro(c.tela === 'inicio');
  if (trocou) { limpar(); tenso = false; ultimoSeg = null; }
  if (vinhaDoPodio && c.tela !== 'fim') palco?.sairDoPodio();

  if (c.tela === 'inicio') {
    convocar(c.gente); palco?.tempo(1, false); palco?.apagar(false);
    if (palco && c.quem !== antes?.quem || trocou) palco?.vez(c.quem ?? null)?.then?.((ok) => { if (ok && atual.quem === c.quem) palco.humor(c.quem, 'acena', { depois: 'parado', dur: 1.8 }); });
    return;
  }
  if (c.tela === 'sala') { convocar(c.e.jogadores.filter((j) => loja.online.includes(j.id))); if (trocou) { palco?.vez(null); palco?.tempo(1, false); palco?.apagar(false); } return; }

  const e = c.e, t = e.turno, na = e.ordem.map((i) => e.jogadores.find((j) => j.id === i)).filter(Boolean);
  if (c.tela === 'fim') {
    convocar(na);
    if (trocou) { const ids = c.ranking.map((j) => j.id); const vai = () => { palco?.podio(ids); som.vitoria(); }; if (antes) vai(); else setTimeout(() => palco?.podio(ids), 1200); }
    return;
  }
  convocar(na);
  if (!trocou) return;
  const minha = e.vez === c.eu;
  palco?.vez(e.vez);
  if (e.fase === 'vez') { palco?.apagar(false); palco?.tempo(1, false); if (minha && antes) { som.suavez(); tremer([60, 60, 60]); } }
  if (e.fase === 'pergunta') {
    palco?.apagar(false); palco?.tempo(1, false);
    em(t.comeca, () => { som.pergunta(); palco?.humor(e.vez, 'pensa'); });
  }
  if (e.fase === 'resultado') {
    const r = t.resolvido, novo = agora() < r + 3500, d = t.desfecho, id = e.vez; palco?.tempo(1, false);
    if (!novo) return;
    if (d === 'acertou' || d === 'errou') {
      palco?.apagar(true); som.suspense();
      em(r + 1600, () => {
        palco?.apagar(false);
        if (d === 'acertou') { som.certo(); palco?.humor(id, 'comemora', { depois: 'parado', dur: 3.6 }); palco?.plateia('palmas', 2.8); palco?.festa(1.6); if (minha) tremer([40, 40, 120]); }
        else { som.errado(); palco?.humor(id, 'triste'); palco?.plateia('ri', 2.6, 0.8); if (minha) tremer(260); }
      });
    } else if (d === 'fuga') { som.fuga(); palco?.apagar(false); palco?.fugir(id); palco?.plateia('surpreso', 1.8); em(r + 2300, () => palco?.plateia('ri', 2.6, 0.8)); if (minha) tremer([200, 100, 200]); }
    else { som.tempo(); palco?.apagar(false); palco?.humor(id, 'triste'); palco?.plateia('surpreso', 2, 0.7); if (minha) tremer(260); }
  }
}
// quem está mais perto de onde a pessoa tocou no palco
export function quemEsta(x, ids) { let m = null, d = 60; for (const id of ids) { const p = palco?.onde(id); if (p && Math.abs(p.x - x) < d) { d = Math.abs(p.x - x); m = id; } } return m; }
