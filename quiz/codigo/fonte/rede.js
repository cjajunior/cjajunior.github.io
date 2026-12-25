// Conversa com o servidor: chamadas, tempo real, relógio acertado e o estado da sala.
import { RealtimeClient } from '@supabase/realtime-js';

const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const BASE = LOCAL ? location.origin : 'https://neyrymrnoclgruirmpzu.supabase.co';
// chave pública do projeto, feita para ficar no navegador: ela só alcança as funções do jogo
const CHAVE = 'sb_publishable_KCsFFSjHtJhf9XI7Xl_VIA_kwtu06Ud';

// versão deste jogo; quando o servidor pede uma mais nova, a página recarrega (veja principal.js)
export const JOGO = 5;

export class Falha extends Error {
  constructor(cod, status = 0) { super(cod); this.cod = cod; this.status = status; }
}

/* ---------------------------------------------------------- relógio */
let desvio = 0, melhor = Infinity, piores = 0;
export const agora = () => Date.now() + desvio;
function acertar(serv, ini, fim) {
  if (!serv) return;
  const ida = fim - ini;
  if (ida <= melhor + 25 || ++piores > 14) { desvio = serv + ida / 2 - fim; melhor = ida; piores = 0; }
}

/* ---------------------------------------------------------- chamadas */
async function rpc(fn, dados, { limite = 9000, vivo = false } = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), limite), ini = Date.now();
  let r, j = null;
  try {
    r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, {
      method: 'POST', cache: 'no-store', keepalive: vivo, signal: c.signal,
      headers: { apikey: CHAVE, 'content-type': 'application/json' }, body: JSON.stringify(dados),
    });
    j = await r.json().catch(() => null);
  } catch { throw new Falha(navigator.onLine === false ? 'sem_rede' : 'sem_resposta'); } finally { clearTimeout(t); }
  if (!r.ok) throw new Falha(j?.code === 'P0001' ? j.message : 'servidor_fora', r.status);
  acertar(j?.agora, ini, Date.now());
  return j;
}

/* ---------------------------------------------------------- estado */
export const loja = { sala: null, eu: null, token: null, estado: null, online: [], canal: 'indo', rede: true, expulso: false, escolha: null, jogo: 1 };
const ouvintes = new Set(), falas = new Set();
export const ouvir = (f) => { ouvintes.add(f); return () => ouvintes.delete(f); };
export const ouvirFala = (f) => { falas.add(f); return () => falas.delete(f); };
export const mudou = () => ouvintes.forEach((f) => f());

const GUARDA = 'berlinda.sala';
const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify({ sala: loja.sala, eu: loja.eu, token: loja.token, em: Date.now() })); } catch { /* aba anônima */ } };
export const guardada = () => { try { return JSON.parse(localStorage.getItem(GUARDA)); } catch { return null; } };
const esquecer = () => { try { localStorage.removeItem(GUARDA); } catch { /* idem */ } };

function receber(r) {
  if (!r) return;
  let muda = false;
  if (r.jogo && r.jogo !== loja.jogo) { loja.jogo = r.jogo; muda = true; }
  if (!loja.rede) { loja.rede = true; muda = true; }
  if (r.online && r.online.join() !== loja.online.join()) { loja.online = r.online; muda = true; }
  if (r.dentro === false && loja.eu) { loja.expulso = true; muda = true; }
  if (r.estado && (!loja.estado || r.estado.v > loja.estado.v)) { loja.estado = r.estado; muda = true; }
  if (muda) mudou();
}

function assumir(r) {
  Object.assign(loja, { sala: r.estado.sala, eu: r.jogador, token: r.token, estado: null, expulso: false, escolha: null, online: [] });
  guardar(); receber(r); conectar(); pulsar(0);
  return r.estado;
}
export const criar = async (nome, avatar) => assumir(await rpc('criar_sala', { p_nome: nome, p_avatar: avatar }));
export const entrar = async (sala, nome, avatar) => { const r = assumir(await rpc('entrar_sala', { p_sala: sala, p_nome: nome, p_avatar: avatar })); anunciar(r.v); return r; };
export const espiar = (sala) => rpc('ver_sala', { p_sala: sala });

// volta para a sala em que este aparelho já estava; devolve false se não dá mais
export async function retomar(g) {
  const r = await rpc('ver_sala', { p_sala: g.sala, p_jogador: g.eu, p_token: g.token });
  if (!r.dentro) { esquecer(); return false; }
  assumir({ ...r, jogador: g.eu, token: g.token });
  return true;
}

export async function jogar(acao, dados = {}, o) {
  const tk = loja.token; let r;
  try { r = await rpc('jogar', { p_sala: loja.sala, p_jogador: loja.eu, p_token: tk, p_acao: acao, p_dados: dados }, o); } catch (e) {
    if (tk === loja.token && (e.cod === 'jogador_invalido' && acao !== 'remover' || e.cod === 'sala_nao_existe')) { loja.expulso = true; mudou(); }
    throw e;
  }
  if (tk === loja.token) { receber(r); anunciar(r.estado.v); }
  return r.estado;
}
// insiste em caso de internet ruim, até o prazo (em ms do servidor)
export async function jogarAte(prazo, acao, dados) {
  for (;;) {
    try { return await jogar(acao, dados, { limite: 3500 }); } catch (e) {
      if (e.status || agora() > prazo) throw e;
      await new Promise((s) => setTimeout(s, 350));
    }
  }
}

// saiu da tela: dois caminhos ao mesmo tempo, porque a página pode estar sendo congelada
export function mandarFuga(n) {
  try { navigator.sendBeacon(`${BASE}/rest/v1/rpc/fugiu?apikey=${CHAVE}`, JSON.stringify({ sala: loja.sala, jogador: loja.eu, token: loja.token, n })); } catch { /* sem beacon */ }
  return jogar('fugiu', { n }, { vivo: true }).catch(() => null);
}

export async function sair() {
  const { sala, eu, token } = loja;
  desligar(); esquecer();
  Object.assign(loja, { sala: null, eu: null, token: null, estado: null, expulso: false, online: [], escolha: null });
  mudou();
  if (sala) await rpc('jogar', { p_sala: sala, p_jogador: eu, p_token: token, p_acao: 'sair', p_dados: {} }).catch(() => null);
}
// foi tirado da sala, ou entrou em outro aparelho: só limpa
export function largar() { desligar(); esquecer(); Object.assign(loja, { sala: null, eu: null, token: null, estado: null, expulso: false, online: [], escolha: null }); mudou(); }

/* ---------------------------------------------------------- sinal de presença e atualização */
let tp = 0, indo = false, denovo = false;
export function pulsar(em = 0) { clearTimeout(tp); tp = setTimeout(pulso, em); }
async function pulso() {
  if (!loja.sala) return;
  if (indo) { denovo = true; return; }
  if (document.hidden) return pulsar(1500);
  indo = true; const tk = loja.token;
  try { const r = await rpc('ver_sala', { p_sala: loja.sala, p_jogador: loja.eu, p_token: tk, p_versao: loja.estado?.v ?? null }, { limite: 6000 }); if (tk === loja.token) receber(r); } catch (e) {
    if (tk !== loja.token) { /* já saiu desta sala */ } else if (e.cod === 'sala_nao_existe') { loja.expulso = true; mudou(); } else if (loja.rede) { loja.rede = false; mudou(); }
  }
  indo = false; if (!loja.sala) return;
  const rolando = loja.estado && loja.estado.fase !== 'sala' && loja.estado.fase !== 'fim';
  pulsar(denovo ? 0 : !loja.rede ? 1500 : loja.canal === 'ok' ? 4000 : rolando ? 1200 : 2500);
  denovo = false;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && loja.sala) pulsar(0); });
window.addEventListener('online', () => loja.sala && pulsar(0));

/* ---------------------------------------------------------- tempo real */
let rt = null, canal = null;
function conectar() {
  desligar(true);
  rt = new RealtimeClient(`${BASE.replace(/^http/, 'ws')}/realtime/v1`, { params: { apikey: CHAVE }, heartbeatIntervalMs: 15000, timeout: 8000 });
  canal = rt.channel(`sala:${loja.sala}`, { config: { broadcast: { self: false, ack: false } } });
  canal
    .on('broadcast', { event: 'estado' }, ({ payload }) => { if (payload?.v > (loja.estado?.v ?? 0)) pulsar(0); })
    .on('broadcast', { event: 'vivo' }, ({ payload }) => ouvirVivo(payload))
    .subscribe((s) => { const novo = s === 'SUBSCRIBED' ? 'ok' : 'indo'; if (novo !== loja.canal) { loja.canal = novo; mudou(); if (novo === 'ok') pulsar(0); } });
}
function desligar(so) {
  if (canal) { try { rt.removeChannel(canal); rt.disconnect(); } catch { /* já caiu */ } }
  canal = rt = null; loja.canal = 'indo'; if (!so) clearTimeout(tp);
}
const mandar = (event, payload) => { if (canal && loja.canal === 'ok') { try { canal.send({ type: 'broadcast', event, payload }); } catch { /* perde um aviso, o próximo resolve */ } } };
const anunciar = (v) => mandar('estado', { v });

// o que acontece ao vivo e não precisa ficar guardado: a opção que a pessoa está marcando e as falas
export const chave = (e) => `${e.partida}.${e.turno.n}.${e.turno.q || 0}`;
export function falar(p) { mandar('vivo', { ...p, de: loja.eu }); ouvirVivo({ ...p, de: loja.eu }); }
function ouvirVivo(p) {
  const e = loja.estado;
  if (!p || !e || !e.jogadores.some((j) => j.id === p.de)) return;
  if (p.t === 'escolha') {
    const op = Number.isInteger(p.op) && p.op >= 0 && p.op < 4 ? p.op : null;
    if (e.fase !== 'pergunta' || p.de !== e.vez || p.q !== chave(e)) return;
    if (loja.escolha?.q === p.q && loja.escolha.op === op) return;
    loja.escolha = { q: p.q, op, trocas: (loja.escolha?.q === p.q ? loja.escolha.trocas : -1) + 1 }; mudou();
  } else if (p.t === 'fala') falas.forEach((f) => f(p.de, p.id));
}
