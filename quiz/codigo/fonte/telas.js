// Todas as telas do jogo.
import { html } from 'htm/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { agora, chave, criar, entrar, espiar, falar, jogar, jogarAte, loja } from './rede.js';
import { AJUDAS, CATS, DIFICULDADE, FALAS, GRUPOS, LETRAS, NIVEIS, OPCOES, inteira, PERSONAGENS, TURMA, assunto, cor, daPessoa, erroEm, lista, mil, oFulano, resumoConfig, seg } from './textos.js';
import { Icone } from './icones.js';
import { Roleta } from './roleta.js';
import { som } from './som.js';

/* ---------------------------------------------------------------- peças */
export const Rosto = ({ av, t = 40, cls = '' }) => html`<span class=${`rosto ${cls}`} style=${{ '--c': cor(av), width: `${t}px`, height: `${t}px` }}><img src=${`./rostos/${av}.webp`} alt="" width=${t} height=${t} draggable=${false} /></span>`;
const achar = (e, id) => e.jogadores.find((j) => j.id === id);
export const ranking = (e) => e.jogadores.filter((j) => j.na_partida).sort((a, b) => a.saiu - b.saiu || a.fora - b.fora || b.pontos - a.pontos || b.acertos - a.acertos || a.tempo_ms - b.tempo_ms);

// redesenha quando o relógio do servidor passa de um horário
export function usePassou(ms) {
  const [, n] = useState(0);
  // confere de novo na hora: o acerto do relógio pode ter mudado durante a espera
  useEffect(() => { let t = 0; const ver = () => { const f = ms - agora(); if (f > 2e9) return; if (f > 0) t = setTimeout(ver, f + 12); else n((x) => x + 1); }; if (ms > agora()) ver(); return () => clearTimeout(t); }, [ms]);
  return agora() >= ms;
}
function useSegundos(ate) {
  const [, n] = useState(0); const falta = ate == null ? null : Math.max(0, ate - agora());
  useEffect(() => { if (ate == null) return; const t = setInterval(() => n((x) => x + 1), 200); return () => clearInterval(t); }, [ate]);
  return falta == null ? null : Math.ceil(falta / 1000);
}
// um botão que não deixa clicar duas vezes enquanto espera
function useOcupado(avisar) {
  const [ocupado, por] = useState(false); const vivo = useRef(true); useEffect(() => () => { vivo.current = false; }, []);
  return [ocupado, async (f) => { if (ocupado) return; por(true); try { await f(); } catch (e) { avisar(erroEm(e)); } if (vivo.current) por(false); }];
}
// marca a escolha na hora do toque e só volta atrás se o servidor não aceitar
function Segmento({ k, valor, mudar, trava }) {
  const [indo, por] = useState(null), agoraVale = indo ?? valor;
  const escolher = async (v) => { if (v === agoraVale) return; som.toque(); por(v); await mudar({ [k]: v }); por(null); };
  return html`<fieldset class="grupo"><legend>${OPCOES[k].nome}</legend><div class=${`segmento ${k}`}>
    ${OPCOES[k].itens.map(([v, nome]) => html`<button key=${v} type="button" class=${v === agoraVale ? 'on' : ''} aria-pressed=${v === agoraVale} disabled=${trava} onClick=${() => escolher(v)}>${nome}</button>`)}</div></fieldset>`;
}
const Chave = ({ nome, dica, valor, mudar, trava }) => html`<button type="button" class="chave" role="switch" aria-checked=${valor} disabled=${trava} onClick=${() => { som.toque(); mudar(!valor); }}><span><b>${nome}</b>${dica && html`<small>${dica}</small>`}</span><i /></button>`;

/* ---------------------------------------------------------------- início */
const leGuardado = () => { try { return JSON.parse(localStorage.getItem('berlinda.quem')) || {}; } catch { return {}; } };
const gravar = (q) => { try { localStorage.setItem('berlinda.quem', JSON.stringify(q)); } catch { /* aba anônima */ } };

export function Inicio({ convite, semConvite, quem, setQuem, voltar, avisar, regras, treinar }) {
  const [nome, setNome] = useState(() => leGuardado().nome || ''), [codigo, setCodigo] = useState('');
  const [la, setLa] = useState(null), [erro, setErro] = useState(null);
  const [ocupado, fazer] = useOcupado(avisar);
  const convidado = quem === 'caio' || quem === 'bia', meuNome = convidado ? nome.trim() : PERSONAGENS[quem]?.nome;
  useEffect(() => {
    if (!convite) return; let vivo = true, t = 0;
    const ver = async () => { try { const r = await espiar(convite); if (vivo) { setLa(r.estado.jogadores.filter((j) => r.online.includes(j.id))); setErro(null); } } catch (e) { if (vivo) setErro(e.cod); if (e.cod === 'sala_nao_existe') return; } if (vivo) t = setTimeout(ver, 4000); };
    ver(); return () => { vivo = false; clearTimeout(t); };
  }, [convite]);
  const jaEsta = (av) => la?.some((j) => j.nome === PERSONAGENS[av].nome);
  const escolher = (av) => { som.toque(); setQuem(av); };
  const pronto = quem && meuNome && !(convite && !convidado && jaEsta(quem));
  const guardar = () => gravar({ quem, nome });
  const entrarEm = (c) => fazer(async () => { guardar(); som.confirmar(); await entrar(c, meuNome, quem); });
  const novaSala = (nivel) => fazer(async () => { guardar(); som.confirmar(); await criar(meuNome, quem); if (nivel) { await jogar('config', { nivel }); await jogar('comecar'); } });

  return html`<section class="inicio">
    ${convite && html`<div class="convite">
      <h1>Sala <b class="codigo">${convite}</b></h1>
      <p>${erro === 'sala_nao_existe' ? 'Essa sala não existe mais. Peça o link novo ou crie outra.' : erro ? erroEm({ cod: erro }) : !la ? 'Vendo quem já chegou…' : la.length ? `${lista(la.map((j) => j.nome))} já ${la.length > 1 ? 'estão' : 'está'} esperando.` : 'Você é o primeiro a chegar.'}</p>
    </div>`}
    <h2>${quem ? (convidado ? 'Como te chamam?' : `Fala, ${meuNome}!`) : 'Quem é você?'}</h2>
    <div class="gente" role="group" aria-label="Escolha seu personagem">
      ${TURMA.map((av) => html`<button key=${av} type="button" class=${quem === av ? 'on' : ''} aria-pressed=${quem === av} disabled=${convite && jaEsta(av)} style=${{ '--c': cor(av) }} onClick=${() => escolher(av)}><${Rosto} av=${av} t=${54} /><span>${convite && jaEsta(av) ? 'já entrou' : PERSONAGENS[av].nome}</span></button>`)}
      <button type="button" class=${convidado ? 'on' : ''} aria-pressed=${convidado} style=${{ '--c': '#fffdf7' }} onClick=${() => escolher(convidado ? quem : 'caio')}><span class="rosto vazio" style=${{ width: '54px', height: '54px' }}><${Icone} n="mais" t=${26} /></span><span>Outro</span></button>
    </div>
    ${convidado && html`<div class="convidado">
      <input value=${nome} maxlength="14" placeholder="Seu nome" aria-label="Seu nome" autocomplete="off" onInput=${(ev) => setNome(ev.target.value)} />
      ${['caio', 'bia'].map((av) => html`<button key=${av} type="button" class=${quem === av ? 'on' : ''} aria-pressed=${quem === av} aria-label=${av === 'caio' ? 'Personagem homem' : 'Personagem mulher'} style=${{ '--c': cor(av) }} onClick=${() => escolher(av)}><${Rosto} av=${av} t=${46} /></button>`)}
    </div>`}
    ${convite && erro !== 'sala_nao_existe' ? html`
      <button class="bt" disabled=${!pronto || ocupado} onClick=${() => entrarEm(convite)}>${ocupado ? 'Entrando…' : 'Entrar na sala'}</button>
      <button class="link" onClick=${semConvite}>Criar outra sala ou usar outro código</button>` : html`
      ${voltar && html`<button class="bt claro" disabled=${ocupado} onClick=${() => fazer(voltar.ir)}>Voltar para a sala ${voltar.sala}</button>`}
      <button class="bt" disabled=${!pronto || ocupado} onClick=${() => novaSala()}>${ocupado ? 'Só um instante…' : 'Criar sala'}</button>
      <form class="codigo-form" onSubmit=${(ev) => { ev.preventDefault(); if (codigo.length === 4 && pronto) entrarEm(codigo); }}>
        <input value=${codigo} inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck=${false} maxlength="4" placeholder="Código" aria-label="Código da sala" onInput=${(ev) => { const v = ev.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); ev.target.value = v; setCodigo(v); }} />
        <button class="bt claro" disabled=${codigo.length !== 4 || !pronto || ocupado}>Entrar</button>
      </form>
      <div class="links"><button class="link" disabled=${!pronto || ocupado} onClick=${() => { som.toque(); treinar(novaSala); }}>Treinar sozinho</button><button class="link" onClick=${regras}>Como funciona</button></div>`}
  </section>`;
}

// antes do treino, que começa na hora
export const EscolheNivel = ({ escolher }) => html`<p>Escolha o nível das perguntas. O treino começa na hora.</p><div class="niveis">${NIVEIS.map(([v, nome], i) => html`<button key=${v} type="button" onClick=${() => escolher(v)}><b>${nome}</b><span>${(i + 1) * 100} pontos</span></button>`)}</div>`;

/* ---------------------------------------------------------------- sala de espera */
const CAMINHO = location.pathname.replace(/index\.html$/, '');
export const linkDaSala = (s) => `${location.origin}${CAMINHO}${s ? `?sala=${s}` : ''}`;
export async function copiar(txt) { try { await navigator.clipboard.writeText(txt); return true; } catch { return false; } }

export function Espera({ e, eu, avisar, configurar, regras }) {
  const [ocupado, fazer] = useOcupado(avisar);
  const dono = e.dono === eu, chefe = achar(e, e.dono), on = (j) => loja.online.includes(j.id), prontos = e.jogadores.filter(on);
  const link = linkDaSala(e.sala), convite = `Bora jogar Na Berlinda? Quiz ao vivo, uma pergunta para cada um, e quem sair da tela perde. Entra aqui: ${link}`;
  return html`<section class="espera">
    <div class="cartaz"><div><small>Código da sala</small><b class="codigo">${e.sala}</b></div>
      <a class="bt" href=${`https://wa.me/?text=${encodeURIComponent(convite)}`} target="_blank" rel="noopener"><${Icone} n="fala" t=${20} /> Chamar no WhatsApp</a>
      <button class="bt claro so-icone" aria-label="Copiar o link da sala" onClick=${async () => { som.toque(); avisar(await copiar(link) ? 'Link copiado. É só mandar para a turma.' : link); }}><${Icone} n="copiar" t=${22} /></button>
    </div>
    <ul class="chegaram">${e.jogadores.map((j) => html`<li key=${j.id} class=${on(j) ? '' : 'longe'}><${Rosto} av=${j.avatar} t=${44} /><span><b>${j.nome}${j.id === eu ? ' (você)' : ''}</b><small>${!on(j) ? 'fora do ar' : j.id === e.dono ? 'comanda a sala' : 'pronto'}${j.vitorias ? `, ${j.vitorias} ${j.vitorias > 1 ? 'vitórias' : 'vitória'}` : ''}</small></span></li>`)}</ul>
    <${Segmento} k="nivel" valor=${e.config.nivel} mudar=${(x) => fazer(() => jogar('config', x))} trava=${!dono} />
    <button class="regras-resumo" onClick=${configurar}><span>${resumoConfig(e.config)}</span><b>${dono ? 'Mudar' : 'Ver'}</b></button>
    ${dono ? html`<button class="bt grande" disabled=${ocupado} onClick=${() => fazer(async () => { som.confirmar(); await jogar('comecar'); })}>${ocupado ? 'Começando…' : prontos.length > 1 ? `Começar com ${prontos.length} jogadores` : 'Começar sozinho (treino)'}</button>`
      : html`<p class="esperando">Esperando ${chefe ? oFulano(chefe) : 'alguém'} começar a partida…</p>`}
    <button class="link" onClick=${regras}>Como funciona</button>
  </section>`;
}

export function Config({ e, eu, avisar }) {
  const c = e.config, trava = e.dono !== eu; const [, fazer] = useOcupado(avisar);
  const mudar = (x) => fazer(() => jogar('config', x));
  return html`<div class="config">
    ${trava && html`<p class="nota">Quem muda as regras é ${achar(e, e.dono) ? oFulano(achar(e, e.dono)) : 'quem comanda a sala'}.</p>`}
    ${['nivel', 'rodadas', 'tempo', 'fuga'].map((k) => html`<${Segmento} key=${k} k=${k} valor=${c[k]} mudar=${mudar} trava=${trava} />`)}
    <${Chave} nome="Abrir outra janela também conta" dica="Vale para outra janela por cima do jogo ou a barra de notificações aberta por mais de 1 segundo." valor=${c.rigor} mudar=${(v) => mudar({ rigor: v })} trava=${trava} />
    <${Chave} nome="Ajudas" dica="Cartas, plateia, pular e +15 s, uma vez cada por partida." valor=${c.ajudas} mudar=${(v) => mudar({ ajudas: v })} trava=${trava} />
    <${Chave} nome="Palpites da plateia" dica="Quem assiste diz se o outro vai acertar e ganha 10 pontos quando adivinha." valor=${c.palpites} mudar=${(v) => mudar({ palpites: v })} trava=${trava} />
    <fieldset class="grupo"><legend>Assuntos na roleta</legend>${GRUPOS.map(([titulo, ks]) => html`<div key=${titulo} class="familia"><p>${titulo}</p><div class="assuntos">${ks.map((k) => { const x = CATS[k], on = c.categorias.includes(k); return html`<button key=${k} type="button" class=${on ? 'on' : ''} aria-pressed=${on} disabled=${trava || on && c.categorias.length === 1} style=${{ '--c': x.cor, '--t': x.escuro ? '#2a0a1e' : '#fff' }} onClick=${() => { som.toque(); mudar({ categorias: on ? c.categorias.filter((y) => y !== k) : [...c.categorias, k] }); }}><${Icone} n=${k} t=${20} />${x.nome}</button>`; })}</div></div>`)}</fieldset>
  </div>`;
}

/* ---------------------------------------------------------------- placar */
export function Placar({ e, eu }) {
  const t = e.turno, passou = usePassou(e.fase === 'resultado' ? t.resolvido + (t.escolha != null ? 1600 : 0) : 0), mostrou = passou || e.fase !== 'resultado';
  return html`<ol class="placar" aria-label="Placar">${e.ordem.map((id) => achar(e, id)).filter(Boolean).map((j) => {
    const ganho = e.fase === 'resultado' && mostrou ? (j.id === e.vez ? t.pontos : t.palpites && j.id in t.palpites && t.desfecho !== 'ausente' && t.palpites[j.id] === (t.desfecho === 'acertou') ? 10 : 0) : 0;
    const pts = mostrou ? j.pontos : j.pontos - (j.id === e.vez ? t.pontos : t.palpites && j.id in t.palpites && t.palpites[j.id] === (t.desfecho === 'acertou') ? 10 : 0);
    return html`<li key=${j.id} class=${`${j.id === e.vez ? 'vez' : ''} ${j.saiu || j.fora ? 'fora' : loja.online.includes(j.id) ? '' : 'longe'}`} style=${{ '--c': cor(j.avatar) }}>
      <${Rosto} av=${j.avatar} t=${30} /><b>${mil(pts)}</b><small>${j.nome}</small>${ganho ? html`<em key=${`${t.n}`} class=${ganho < 0 ? 'neg' : ''}>${ganho > 0 ? '+' : '−'}${mil(Math.abs(ganho))}</em>` : null}</li>`;
  })}</ol>`;
}

/* ---------------------------------------------------------------- roleta: antes da pergunta */
export function Vez({ e, eu, avisar }) {
  const t = e.turno, j = achar(e, e.vez), minha = e.vez === eu, girou = e.fase === 'pergunta', [ocupado, fazer] = useOcupado(avisar);
  const s = useSegundos(e.fase === 'vez' ? e.prazo : null), para = girou ? t.comeca - 950 : 0, parou = usePassou(girou ? para : Infinity) && girou, longe = !loja.online.includes(e.vez);
  const girar = () => fazer(() => jogar('girar')), c = parou && assunto(t.categoria);
  return html`<section class=${`vez ${girou ? 'girando' : ''}`}>
    ${c ? html`<h2 class="saiu-assunto" style=${{ '--c': c.cor, '--t': c.escuro ? '#2a0a1e' : '#fff' }}><${Icone} n=${t.categoria} t=${30} />${c.nome}</h2>`
      : html`<h2 class="grito">${minha ? (t.perdoado ? 'Outra chance!' : 'Sua vez!') : `Vez ${daPessoa(j)}`}</h2>`}
    <${Roleta} cats=${e.config.categorias} alvo=${girou ? t.categoria : null} para=${para} semente=${e.partida * 31 + t.n}>
      ${minha && !girou ? html`<button class="girar" disabled=${ocupado || e.pausada} onClick=${girar}>Girar</button>` : html`<${Rosto} av=${j.avatar} t=${58} />`}
    <//>
    <p class="recado">${girou ? (minha ? 'Não saia da tela até responder.' : `${oFulano(j, true)} já não pode sair da tela.`)
      : e.pausada ? 'Partida pausada.'
        : minha ? html`Depois de girar, fique na tela até responder. <b>Saiu, perdeu a pergunta.</b>`
          : longe ? `${oFulano(j, true)} está sem conexão. Se não voltar, a vez passa.` : `Esperando ${oFulano(j)} girar a roleta.`}</p>
    ${!girou && !e.pausada && s != null && html`<p class=${`conta ${s <= 8 ? 'pouco' : ''}`}>${minha ? `Você tem ${s} s para girar` : `${s} s`}</p>`}
  </section>`;
}

/* ---------------------------------------------------------------- pergunta e resposta */
function Relogio({ ate, parado }) {
  const s = useSegundos(parado ? null : ate), v = parado ? parado : s;
  return html`<span class=${`relogio ${!parado && v <= 5 ? 'pouco' : ''}`} role="timer" aria-label=${`${v} segundos`}>${v}</span>`;
}
function Cartas({ t, minha, escolher, fechar }) {
  const c = t.cartas; const [foi, setFoi] = useState(null);
  return html`<div class="mesa" role="dialog" aria-label="Cartas"><p>${c ? (c.valores[c.escolhida] ? `A carta tira ${c.valores[c.escolhida]} ${c.valores[c.escolhida] > 1 ? 'respostas erradas' : 'resposta errada'}` : 'Azar! Essa carta não tira nenhuma') : 'Escolha uma carta'}</p>
    <div>${[0, 1, 2, 3].map((i) => html`<button key=${i} type="button" class=${`carta ${c ? 'virada' : ''} ${c?.escolhida === i || foi === i ? 'minha' : ''}`} disabled=${!!c || !minha || foi != null} aria-label=${`Carta ${i + 1}`} onClick=${() => { setFoi(i); som.carta(); escolher(i); }}><i>${c ? c.valores[i] : ''}</i></button>`)}</div>
    ${!c && minha && html`<button class="link" onClick=${fechar}>Voltar sem usar</button>`}</div>`;
}
export function Falas({ filtro, avisar }) {
  const [ult, setUlt] = useState(0);
  return html`<div class="falas" role="group" aria-label="Falar com a turma">${FALAS.filter((f) => filtro.includes(f.id)).map((f) => html`<button key=${f.id} type="button" onClick=${() => { const n = Date.now(); if (n - ult < 1200) return; setUlt(n); falar({ t: 'fala', id: f.id }); }}>${f.texto}</button>`)}</div>`;
}

export function Pergunta({ e, eu, avisar }) {
  const t = e.turno, j = achar(e, e.vez), minha = e.vez === eu, k = chave(e), res = e.fase === 'resultado', c = assunto(t.categoria), euJ = achar(e, eu);
  const [marcada, setMarcada] = useState(null), [enviando, setEnviando] = useState(false), [cartas, setCartas] = useState(false);
  const ref = useRef({}); ref.current = { marcada, enviando, k };
  const apareceu = usePassou(t.comeca), acabou = usePassou(t.termina), meia = usePassou(t.palpite_ate), revelou = usePassou(res ? t.resolvido + (t.escolha != null ? 1600 : 0) : Infinity) && res;
  const fimDosVotos = usePassou(t.placas_ate || Infinity), votando = t.placas_ate && !fimDosVotos && !res, viuCartas = usePassou(t.cartas ? t.cartas.em + 2600 : Infinity);
  useEffect(() => { setMarcada(null); setEnviando(false); setCartas(false); }, [k]);
  useEffect(() => { if (t.eliminadas?.includes(marcada)) setMarcada(null); }, [t.eliminadas?.length]);

  const responder = async (op) => {
    if (ref.current.enviando || op == null) return; setEnviando(true); som.confirmar();
    try { await jogarAte(t.termina + 900, 'responder', { opcao: op, q: t.q }); } catch (x) { avisar(erroEm(x)); }
    setEnviando(false);
  };
  // acabou o tempo com uma opção marcada: vale a marcada
  useEffect(() => { if (!minha || res) return; const f = setTimeout(() => { if (ref.current.k === k && ref.current.marcada != null) responder(ref.current.marcada); }, Math.max(0, t.termina - agora() - 150)); return () => clearTimeout(f); }, [t.termina, k, res]);
  // repete a marcação de tempos em tempos, para quem abriu agora ou perdeu um aviso
  useEffect(() => { if (!minha || res || marcada == null) return; const i = setInterval(() => falar({ t: 'escolha', q: k, op: marcada }), 2500); return () => clearInterval(i); }, [marcada, k, res]);

  const aoVivo = res ? t.escolha : minha ? marcada : loja.escolha?.q === k ? loja.escolha.op : null;
  const votos = LETRAS.map((_, i) => Object.entries(t.votos || {}).filter(([, v]) => v === i).map(([id]) => achar(e, id)).filter(Boolean)), votou = t.votos && eu in t.votos ? t.votos[eu] : null;
  const podeVotar = !minha && votando && euJ, palpite = t.palpites && eu in t.palpites ? t.palpites[eu] : null, podePalpitar = !minha && euJ?.na_partida && !euJ.fora && e.config.palpites && !res && !meia && palpite == null;
  const tocar = (i) => {
    if (t.eliminadas.includes(i) || res) return;
    if (minha) { if (enviando || acabou) return; som.marcar(); setMarcada(i); falar({ t: 'escolha', q: k, op: i }); } else if (podeVotar) { som.marcar(); jogar('votar', { opcao: i }).catch((x) => avisar(erroEm(x))); }
  };
  const ajuda = (tipo, extra) => jogar('ajuda', { tipo, ...extra }).then(() => tipo !== 'cartas' && som.parou()).catch((x) => avisar(erroEm(x)));
  if (!apareceu) return html`<section class="pergunta"><div class="ficha trocando"><p>Trocando a pergunta…</p></div></section>`;
  return html`<section class=${`pergunta ${minha ? 'minha' : 'plateia'} ${res ? 'fechada' : ''}`} key=${k}>
    <div class="ficha">
      <header style=${{ '--c': c.cor, '--t': c.escuro ? '#2a0a1e' : '#fff' }}><${Icone} n=${t.categoria} t=${22} /><b>${c.nome}</b><span>${DIFICULDADE[t.dificuldade]}, ${t.vale * (t.dobro ? 2 : 1)} pontos</span><${Relogio} ate=${t.termina} parado=${res ? Math.max(0, Math.ceil((t.termina - t.resolvido) / 1000)) || '0' : null} /></header>
      <p class=${`enunciado ${t.enunciado.length > 72 ? 'longo' : ''}`}>${inteira(t.enunciado)}</p>
    </div>
    <div class="opcoes" role="group" aria-label="Respostas">${t.opcoes.map((o, i) => {
      const fora = t.eliminadas.includes(i), sel = aoVivo === i, certa = revelou && t.certa === i, errada = revelou && sel && !certa;
      return html`<button key=${i} type="button" class=${`op ${sel ? 'sel' : ''} ${fora ? 'cortada' : ''} ${certa ? 'certa' : ''} ${errada ? 'errada' : ''} ${revelou && !certa && !errada ? 'apagada' : ''} ${res && !revelou && sel ? 'suspense' : ''}`} style=${{ '--c': cor(j.avatar) }} aria-pressed=${minha ? sel : votou === i} disabled=${fora || res || (!minha && !podeVotar)} onClick=${() => tocar(i)}>
        <i>${certa ? html`<${Icone} n="certo" t=${20} />` : errada ? html`<${Icone} n="errado" t=${18} />` : LETRAS[i]}</i><span>${o}</span>
        ${(sel && !minha || votos[i].length > 0) && html`<em>${votos[i].map((v) => html`<${Rosto} key=${v.id} av=${v.avatar} t=${26} />`)}${sel && !minha && html`<${Rosto} av=${j.avatar} t=${34} cls="quem" />`}</em>`}</button>`;
    })}</div>
    ${!res && minha && html`<div class="rodape">
      <button class="bt grande" disabled=${marcada == null || enviando || acabou} onClick=${() => responder(marcada)}>${enviando ? 'Enviando…' : acabou ? 'Tempo!' : marcada == null ? 'Marque uma resposta' : `Confirmar ${LETRAS[marcada]}`}</button>
      ${e.config.ajudas && html`<div class="ajudas" role="group" aria-label="Ajudas">${AJUDAS.map((a) => { const usada = euJ?.ajudas.includes(a.id); return html`<button key=${a.id} type="button" class=${usada ? 'usada' : ''} disabled=${usada || enviando || acabou} aria-label=${`${a.nome}. ${a.dica}`} onClick=${() => { if (a.id === 'cartas') { som.toque(); setCartas(true); } else ajuda(a.id); }}><${Icone} n=${a.id} t=${22} /><span>${a.nome}</span></button>`; })}</div>`}
    </div>`}
    ${!res && !minha && html`<div class="rodape">
      ${podeVotar ? html`<p class="chamada">${votou == null ? `${oFulano(j, true)} pediu ajuda. Toque na resposta que você acha certa.` : `Você votou na ${LETRAS[votou]}. Dá para mudar.`}</p>`
        : podePalpitar ? html`<div class="palpite"><p>${oFulano(j, true)} acerta essa?</p><button class="sim" onClick=${() => { som.toque(); jogar('palpite', { acerta: true }).catch((x) => avisar(erroEm(x))); }}>Acerta</button><button class="nao" onClick=${() => { som.toque(); jogar('palpite', { acerta: false }).catch((x) => avisar(erroEm(x))); }}>Erra</button></div>`
          : html`<p class="chamada">${acabou ? 'Tempo esgotado…' : palpite != null ? `Seu palpite: ${palpite ? 'acerta' : 'erra'}. ${aoVivo == null ? `${oFulano(j, true)} está pensando…` : `${oFulano(j, true)} está na ${LETRAS[aoVivo]}…`}` : aoVivo == null ? `${oFulano(j, true)} está pensando…` : `${oFulano(j, true)} está na ${LETRAS[aoVivo]}…`}</p>`}
      <${Falas} filtro=${['facil', 'errar', 'tensao', 'pesq']} avisar=${avisar} />
    </div>`}
    ${res && !revelou && html`<p class="chamada forte">${minha ? 'Será?' : `${oFulano(j, true)} foi de ${LETRAS[t.escolha]}. Será?`}</p>`}
    ${(cartas && !t.cartas || t.cartas && !viuCartas) && !res && html`<${Cartas} t=${t} minha=${minha} escolher=${(i) => ajuda('cartas', { carta: i })} fechar=${() => setCartas(false)} />`}
  </section>`;
}

/* ---------------------------------------------------------------- resultado da pergunta */
const GRITO = { acertou: 'Acertou!', errou: 'Errou!', tempo: 'Acabou o tempo!', fuga: 'Saiu da tela!', ausente: 'Cadê?' };
export function Resultado({ e, eu, avisar }) {
  const t = e.turno, j = achar(e, e.vez), minha = e.vez === eu, d = t.desfecho, [ocupado, fazer] = useOcupado(avisar);
  const pode = usePassou(t.resolvido + 4050), i = e.ordem.indexOf(e.vez), prox = proximo(e, i), s = useSegundos(e.prazo), outros = e.jogadores.filter((x) => x.id !== e.vez && loja.online.includes(x.id)), precisa = Math.max(1, Math.ceil(outros.length / 2));
  const partes = [t.pontos > 0 && `${t.vale} da pergunta`, t.bonus_tempo > 0 && `${t.bonus_tempo} pela rapidez`, t.bonus_sequencia > 0 && `${t.bonus_sequencia} pela sequência`].filter(Boolean);
  return html`<section class=${`resultado ${d}`}>
    <h2 class="grito">${GRITO[d]}</h2>
    <p class="quem-foi">${{ acertou: minha ? `Você ganhou ${mil(t.pontos)} pontos` : `${oFulano(j, true)} ganhou ${mil(t.pontos)} pontos`, errou: minha ? 'Não foi dessa vez' : `${oFulano(j, true)} foi de ${t.opcoes?.[t.escolha]}`, tempo: minha ? 'Você não respondeu a tempo' : `${oFulano(j, true)} não respondeu a tempo`,
      fuga: `${minha ? 'Você saiu' : `${oFulano(j, true)} saiu`} no meio da pergunta e ${e.config.fuga === 'fora' ? 'ficou fora da partida' : e.config.fuga === 'pontos' && t.pontos ? `perdeu a vez e ${Math.abs(t.pontos)} pontos` : 'perdeu a vez'}`, ausente: minha ? 'Você não girou a roleta a tempo' : `${oFulano(j, true)} não apareceu para girar` }[d]}</p>
    ${partes.length > 1 && html`<p class="conta-pontos">${partes.join(' + ')}${t.dobro ? ', tudo em dobro' : ''}</p>`}
    ${t.certa != null && html`<div class="ficha resposta"><small>${inteira(t.enunciado)}</small><b>${t.opcoes[t.certa]}</b>${t.nota && html`<p>${t.nota}</p>`}</div>`}
    ${d === 'fuga' && (minha ? html`<p class="chamada">Foi sem querer? Se a turma deixar, você ganha outra pergunta.</p>`
      : html`<button class="bt claro" disabled=${ocupado || t.perdoes.includes(eu)} onClick=${() => fazer(async () => { som.toque(); await jogar('perdoar'); })}>${t.perdoes.includes(eu) ? 'Você já deixou' : 'Dar outra chance'}${precisa > 1 ? ` (${t.perdoes.length} de ${precisa})` : ''}</button>`)}
    <div class="rodape"><button class="bt" disabled=${!pode || ocupado} onClick=${() => fazer(async () => { som.toque(); await jogar('avancar', { ja: true }); })}>${prox ? (prox.id === eu ? 'Agora é você' : `Agora é ${oFulano(prox)}`) : 'Ver o pódio'}${s != null ? ` (${s})` : ''}</button>
      <${Falas} filtro=${d === 'acertou' ? ['boa', 'ganhei', 'facil', 'kkk'] : ['kkk', 'chora', 'facil', 'pesq']} avisar=${avisar} />
      ${t.certa != null && d !== 'fuga' && html`<button class="link miudo" disabled=${t.contestada} onClick=${() => fazer(async () => { await jogar('contestar'); avisar('Anotado. A pergunta ficou marcada para revisão.'); })}>${t.contestada ? 'Pergunta marcada para revisão' : 'Essa pergunta está errada'}</button>`}
    </div>
  </section>`;
}
function proximo(e, i) {
  const n = e.ordem.length; let r = e.rodada;
  for (let k = 1; k <= n; k++) { if ((i + k) % n === 0) r++; if (r > e.config.rodadas) return null; const j = achar(e, e.ordem[(i + k) % n]); if (j && !j.saiu && !j.fora) return j; }
  return null;
}

/* ---------------------------------------------------------------- fim */
export function premios(e) {
  const js = e.jogadores.filter((j) => j.na_partida), p = []; const topo = (f, min) => { const v = Math.max(...js.map(f)); return v >= min ? { quem: js.filter((j) => f(j) === v), v } : null; };
  const rap = js.filter((j) => j.mais_rapida_ms != null).sort((a, b) => a.mais_rapida_ms - b.mais_rapida_ms)[0]; if (rap) p.push(['tempo', 'Dedo mais rápido', [rap], `acertou uma em ${seg(rap.mais_rapida_ms)} s`]);
  const seq = topo((j) => j.melhor_sequencia, 3); if (seq) p.push(['certo', 'Maior sequência', seq.quem, `${seq.v} acertos seguidos`]);
  const pal = topo((j) => j.palpites_certos, 3); if (pal) p.push(['olho', 'Vidente da plateia', pal.quem, `${pal.v} palpites certos`]);
  let esp = null; for (const j of js) for (const [c, x] of Object.entries(j.por_categoria)) if (x.a === x.t && x.a >= 2 && (!esp || x.a > esp.n)) esp = { j, c, n: x.a }; if (esp) p.push([esp.c, `Fera em ${assunto(esp.c).nome}`, [esp.j], `acertou as ${esp.n}`]);
  const fug = topo((j) => j.fugas, 1); if (fug) p.push(['pular', 'Fujão da noite', fug.quem, `saiu da tela ${fug.v} ${fug.v > 1 ? 'vezes' : 'vez'}`]);
  const est = topo((j) => j.estouros, 2); if (est) p.push(['errado', 'Dormiu no ponto', est.quem, `deixou o tempo acabar ${est.v} vezes`]);
  return p;
}
export function Fim({ e, eu, avisar, sair, configurar }) {
  const r = ranking(e), dono = e.dono === eu, chefe = achar(e, e.dono), solo = r.length === 1, [ocupado, fazer] = useOcupado(avisar), v = r[0], ps = solo ? [] : premios(e);
  const turma = {}; for (const h of e.historico) { const g = h.placar[0]; turma[g.nome] = { n: (turma[g.nome]?.n || 0) + 1, avatar: g.avatar }; }
  const texto = `Na Berlinda, resultado da partida:\n${r.map((j, i) => `${i + 1}º ${j.nome}: ${mil(j.pontos)} pontos (${j.acertos} de ${j.respondidas})`).join('\n')}\nVem jogar: ${linkDaSala(e.sala)}`;
  const contar = async () => { som.toque(); if (navigator.share) { try { await navigator.share({ text: texto }); return; } catch (x) { if (x.name === 'AbortError') return; } } avisar(await copiar(texto) ? 'Resultado copiado.' : 'Não deu para copiar aqui.'); };
  return html`<section class="fim">
    <h2 class="grito">${solo ? (v.acertos / Math.max(1, v.respondidas) >= 0.7 ? 'Mandou bem!' : 'Fim do treino') : v.id === eu ? 'Você venceu!' : `${v.nome} venceu!`}</h2>
    <ol class="ranking">${r.map((j, i) => html`<li key=${j.id} class=${j.id === eu ? 'eu' : ''}><b class="pos">${i + 1}º</b><${Rosto} av=${j.avatar} t=${42} /><span><b>${j.nome}</b><small>${j.fora ? 'eliminado, ' : j.saiu ? 'saiu, ' : ''}${j.acertos} de ${j.respondidas} certas</small></span><strong>${mil(j.pontos)}</strong></li>`)}</ol>
    <div class="acoes">
      ${dono ? html`<${Segmento} k="nivel" valor=${e.config.nivel} mudar=${(x) => fazer(() => jogar('config', x))} />
        <button class="bt grande" disabled=${ocupado} onClick=${() => fazer(async () => { som.confirmar(); await jogar('comecar'); })}>Jogar de novo</button>` : html`<p class="esperando">Esperando ${chefe ? oFulano(chefe) : 'alguém'} começar outra…</p>`}
      <div class="dois"><button class="bt claro" onClick=${contar}>Mandar resultado</button>${dono ? html`<button class="bt claro" onClick=${configurar}>Mudar regras</button>` : html`<button class="bt claro" onClick=${sair}>Sair</button>`}</div>
      ${!solo && html`<${Falas} filtro=${['boa', 'ganhei', 'kkk', 'chora']} avisar=${avisar} />`}
    </div>
    ${ps.length > 0 && html`<ul class="premios">${ps.map(([ic, nome, quem, por]) => html`<li key=${nome}><${Icone} n=${ic} t=${24} /><span><b>${nome}</b><small>${lista(quem.map((j) => j.nome))}: ${por}</small></span></li>`)}</ul>`}
    ${e.historico.length > 1 && html`<div class="turma"><small>Vitórias nesta sala, nas últimas ${e.historico.length} partidas</small><p>${Object.entries(turma).sort((a, b) => b[1].n - a[1].n).map(([n, x]) => html`<span key=${n}><${Rosto} av=${x.avatar} t=${28} /> ${n} <b>${x.n}</b></span>`)}</p></div>`}
  </section>`;
}

/* ---------------------------------------------------------------- como funciona */
export const Regras = () => html`<div class="regras">
  <dl>
    <dt>Uma pergunta para cada um</dt><dd>Quem está na vez gira a roleta e responde. Acertando ou errando, a vez passa para o próximo.</dd>
    <dt>Todo mundo vê ao vivo</dt><dd>A turma lê a mesma pergunta e vê, na hora, qual resposta a pessoa está marcando.</dd>
    <dt>Saiu da tela, perdeu</dt><dd>Trocar de app ou de aba, bloquear o celular ou recarregar a página no meio da pergunta conta como fuga. Se foi sem querer, metade da turma pode dar outra chance.</dd>
    <dt>Tempo para pensar</dt><dd>As perguntas de Lógica e de Matemática têm 10 segundos a mais.</dd>
    <dt>Pontos</dt><dd>100 no Fácil, 200 no Médio, 300 no Difícil e 400 no Muito difícil. Quem responde rápido ganha até metade a mais, e acertos seguidos rendem bônus. A última rodada vale o dobro.</dd>
    <dt>Ajudas, uma vez cada por partida</dt><dd><ul>${AJUDAS.map((a) => html`<li key=${a.id}><${Icone} n=${a.id} t=${20} /><span><b>${a.nome}</b> ${a.dica}</span></li>`)}</ul></dd>
    <dt>Quem assiste também pontua</dt><dd>Diga se o outro vai acertar ou errar. Palpite certo vale 10 pontos.</dd>
  </dl>
  <p class="nota">O jogo percebe quem sai desta tela. Ele não tem como ver um segundo celular, por isso o tempo é curto.</p>
  <p class="nota">Corpo dos bonecos feito a partir do MakeHuman (CC0). Letras Shrikhand e Gabarito (licença OFL).</p>
</div>`;
