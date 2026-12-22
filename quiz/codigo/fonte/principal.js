// Junta tudo: abre a página, escolhe a tela, cuida da passagem da vez e da regra de não sair da tela.
import { html, render } from 'htm/preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { JOGO, agora, chave, guardada, jogar, largar, loja, ouvir, retomar, sair } from './rede.js';
import { aoFalar, baloes, dirigir, montarPalco, palco, quemEsta } from './cena.js';
import { aoFugir, telaAcesa, vigiar } from './guarda.js';
import { destravar, estaMudo, mudar, som } from './som.js';
import { Config, EscolheNivel, Espera, Fim, Inicio, Pergunta, Placar, Regras, Resultado, Rosto, Vez, linkDaSala, ranking, usePassou } from './telas.js';
import { PERSONAGENS, TURMA, daPessoa, erroEm, oFulano } from './textos.js';
import { Icone } from './icones.js';

document.addEventListener('pointerdown', destravar, { passive: true });
document.addEventListener('click', destravar, { passive: true });
// nada de selecionar o texto da pergunta e mandar para a busca
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, a')) e.preventDefault(); });

const limpaCodigo = (s) => (s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const doLink = () => { const c = limpaCodigo(new URLSearchParams(location.search).get('sala')); return c.length === 4 ? c : null; };
const lembrado = () => { try { return JSON.parse(localStorage.getItem('berlinda.quem'))?.quem; } catch { return null; } };

function Folha({ titulo, fechar, children }) {
  const ref = useRef(null);
  useEffect(() => { const antes = document.activeElement; ref.current?.focus(); const f = (e) => e.key === 'Escape' && fechar(); addEventListener('keydown', f); return () => { removeEventListener('keydown', f); antes?.focus?.(); }; }, []);
  return html`<div class="fundo" onClick=${(e) => e.target === e.currentTarget && fechar()}><div class="folha" role="dialog" aria-modal="true" aria-label=${titulo} tabindex="-1" ref=${ref}>
    <header><h2>${titulo}</h2><button class="so-icone claro" aria-label="Fechar" onClick=${fechar}><${Icone} n="errado" t=${22} /></button></header><div class="corpo">${children}</div></div></div>`;
}

function App() {
  const [, redesenhar] = useState(0), de_novo = () => redesenhar((n) => n + 1);
  useEffect(() => ouvir(de_novo), []); useEffect(() => { aoFalar(de_novo); }, []);
  const [abrindo, setAbrindo] = useState(true), [convite, setConvite] = useState(doLink), [voltarPara, setVoltar] = useState(null), [quem, setQuem] = useState(() => (PERSONAGENS[lembrado()] ? lembrado() : null));
  const [folha, setFolha] = useState(null), [treino, setTreino] = useState(null), [avisos, setAvisos] = useState([]), [mudo, setMudo] = useState(estaMudo()), [fugiu, setFugiu] = useState(null), [tem3d, setTem3d] = useState(true), [carregou, setCarregou] = useState(false);
  const tela = useRef(null), camada = useRef(null), lamps = useRef(null);
  const avisar = (texto) => { const id = Math.random(); setAvisos((a) => [...a.slice(-1), { id, texto }]); setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 4200); };
  const e = loja.sala ? loja.estado : null, eu = loja.eu, t = e?.turno;

  // abre o palco e tenta voltar para a sala em que este aparelho estava
  useEffect(() => {
    let vivo = true;
    (async () => {
      await Promise.race([Promise.all([document.fonts.load('900 60px Gabarito'), document.fonts.load('40px Shrikhand')]), new Promise((f) => setTimeout(f, 1500))]).catch(() => {});
      if (!vivo) return; setTem3d(montarPalco(tela.current, camada.current, lamps.current, () => setTem3d(false))); setCarregou(true);
    })();
    (async () => {
      const g = guardada(), c = doLink();
      if (g?.sala && c === g.sala) { for (let i = 0; i < 3; i++) { try { await retomar(g); break; } catch (x) { if (x.cod === 'sala_nao_existe') break; await new Promise((f) => setTimeout(f, 900)); } } } else if (g?.sala && !c && Date.now() - g.em < 864e5 * 3) setVoltar(g);
      if (vivo) setAbrindo(false);
    })();
    return () => { vivo = false; };
  }, []);

  // endereço da página sempre com o código da sala; o botão "voltar" do celular não derruba ninguém
  useEffect(() => {
    if (!loja.sala) return; setAvisos([]); const url = linkDaSala(loja.sala); history.replaceState({ b: 0 }, '', url); history.pushState({ b: 1 }, '', url);
    const f = () => { history.pushState({ b: 1 }, '', url); setFolha('menu'); }; addEventListener('popstate', f); telaAcesa(true);
    return () => { removeEventListener('popstate', f); telaAcesa(false); };
  }, [loja.sala]);

  const fase = !e ? 'inicio' : e.fase === 'sala' ? 'sala' : e.fase === 'fim' ? 'fim' : 'jogo';
  const participo = e?.jogadores.find((j) => j.id === eu)?.na_partida;
  const online = loja.online.join();

  // saiu versão nova: recarrega sozinho quando não atrapalha a partida; se não adiantar, mostra o botão
  const velho = loja.jogo > JOGO, parado = fase !== 'jogo';
  useEffect(() => {
    if (!velho || !parado) return; let ja = null; try { ja = sessionStorage.getItem('berlinda.atualizou'); } catch { return; }
    if (ja === String(loja.jogo)) return; try { sessionStorage.setItem('berlinda.atualizou', loja.jogo); } catch { return; }
    location.reload();
  }, [velho, parado]);

  // palco 3D e sons
  useEffect(() => {
    if (!carregou || abrindo) return;
    if (!e) { const gente = [...TURMA, ...(quem && !TURMA.includes(quem) ? [quem] : [])].map((a) => ({ id: a, avatar: a })); dirigir({ tela: 'inicio', gente, quem }); } else if (fase === 'fim') dirigir({ tela: 'fim', e, eu, ranking: ranking(e) }); else dirigir({ tela: fase, e, eu });
  }, [carregou, abrindo, e?.v, fase, quem, online]);

  // quem está respondendo não pode sair da tela
  useEffect(() => { aoFugir((motivo) => setFugiu(motivo)); }, []);
  useEffect(() => {
    const minha = e?.fase === 'pergunta' && e.vez === eu;
    vigiar(minha ? { id: `${e.sala}.${e.partida}.${t.n}`, n: t.n, desde: t.comeca - 3900, rigor: e.config.rigor } : null);
    if (!minha && fugiu && e?.fase !== 'resultado') setFugiu(null);
  }, [e?.v, eu]);

  // passa a fase quando o prazo vence; qualquer aparelho pode avisar o servidor, e o primeiro resolve
  useEffect(() => {
    if (!e || fase !== 'jogo') return;
    const longe = !loja.online.includes(e.vez), prazo = e.fase === 'pergunta' ? t.termina + 1250 : e.fase === 'vez' ? (e.prazo && longe ? e.prazo - 12500 : e.prazo) : e.prazo;
    if (!prazo) return; let parou = false, timer = 0; const sorte = e.vez === eu ? 60 : 250 + Math.random() * 650;
    const vai = async () => { if (parou || document.hidden) { if (!parou) timer = setTimeout(vai, 1000); return; } try { await jogar('avancar'); } catch { /* tenta de novo */ } if (!parou) timer = setTimeout(vai, 1600); };
    timer = setTimeout(vai, Math.max(0, prazo - agora()) + sorte); return () => { parou = true; clearTimeout(timer); };
  }, [e?.v, online.includes(e?.vez)]);

  // balões acima das cabeças
  const comecou = usePassou(e?.fase === 'pergunta' ? t.comeca : e?.fase === 'resultado' ? t.resolvido + 1620 : 0), virou = usePassou(e?.fase === 'resultado' ? t.resolvido + 3100 : 0), falas = e && tem3d ? baloes(e) : [];

  const trocarSom = () => { mudar(!mudo); setMudo(!mudo); som.toque(); };
  const expulso = loja.expulso;
  const deixar = async () => { setFolha(null); history.replaceState(null, '', linkDaSala()); setConvite(null); setVoltar(null); await sair(); };
  if (abrindo) return html`<${Moldura} tela=${tela} camada=${camada} lamps=${lamps} classe="abrindo" falas=${[]} tem3d=${tem3d}><p class="esperando">Abrindo o palco…</p><//>`;

  const roletando = e && (e.fase === 'vez' || (e.fase === 'pergunta' && !comecou && (t.q || 1) === 1));
  const revelando = e?.fase === 'resultado' && t.escolha != null && !virou;
  return html`<${Moldura} tela=${tela} camada=${camada} lamps=${lamps} classe=${fase} falas=${falas} tem3d=${tem3d} e=${e}
      tocar=${fase === 'inicio' ? (ev) => { const r = ev.currentTarget.getBoundingClientRect(), a = quemEsta(ev.clientX - r.left, TURMA); if (a) { som.toque(); setQuem(a); } } : null}
      topo=${html`<div class="topo">
        ${fase === 'jogo' ? html`<span class=${`rodada ${t.dobro ? 'dobro' : ''}`}>${t.dobro ? 'Última rodada: vale o dobro!' : `Rodada ${e.rodada} de ${e.config.rodadas}`}</span>` : html`<span />`}
        <span class="topo-bts">${e && html`<button class="so-icone" aria-label="Menu" onClick=${() => setFolha('menu')}><${Icone} n="menu" t=${22} /></button>`}</span></div>
        ${fase === 'inicio' && html`<div class="logo">Na Berlinda</div>`}`}>
    ${!loja.rede && e && html`<p class="faixa" role="status">Sem conexão. Tentando voltar…</p>`}
    ${velho && parado && html`<p class="faixa calma">Tem uma versão nova do jogo. <button class="link" onClick=${() => location.reload()}>Atualizar</button></p>`}
    ${e?.pausada && fase === 'jogo' && html`<p class="faixa calma">Pausa. ${e.fase === 'vez' ? 'A roleta está travada até a partida continuar.' : 'A partida para depois desta pergunta.'}</p>`}
    ${fase === 'inicio' && html`<${Inicio} convite=${convite} semConvite=${() => { setConvite(null); history.replaceState(null, '', linkDaSala()); }} quem=${quem} setQuem=${setQuem} avisar=${avisar} regras=${() => setFolha('regras')} treinar=${(f) => setTreino(() => f)}
      voltar=${voltarPara && { sala: voltarPara.sala, ir: async () => { try { if (await retomar(voltarPara)) return; avisar('Seu lugar nessa sala já foi liberado. Entre de novo com o código.'); } catch (x) { if (x.cod !== 'sala_nao_existe') throw x; largar(); avisar('Essa sala não existe mais. Crie outra.'); } setVoltar(null); } }} />`}
    ${fase === 'sala' && html`<${Espera} e=${e} eu=${eu} avisar=${avisar} configurar=${() => setFolha('config')} regras=${() => setFolha('regras')} />`}
    ${fase === 'jogo' && html`<${Placar} e=${e} eu=${eu} />
      ${!participo && html`<p class="faixa calma">Você está assistindo. Na próxima partida você entra.</p>`}
      ${roletando ? html`<${Vez} key=${`${e.partida}.${t.n}`} e=${e} eu=${eu} avisar=${avisar} />` : e.fase === 'pergunta' || revelando ? html`<${Pergunta} e=${e} eu=${eu} avisar=${avisar} />` : html`<${Resultado} key=${`r${e.partida}.${t.n}`} e=${e} eu=${eu} avisar=${avisar} />`}`}
    ${fase === 'fim' && html`<${Fim} e=${e} eu=${eu} avisar=${avisar} sair=${() => setFolha('sair')} configurar=${() => setFolha('config')} />`}

    ${treino && html`<${Folha} titulo="Treinar sozinho" fechar=${() => setTreino(null)}><${EscolheNivel} escolher=${(n) => { setTreino(null); treino(n); }} /><//>`}
    ${folha === 'regras' && html`<${Folha} titulo="Como funciona" fechar=${() => setFolha(null)}><${Regras} /><//>`}
    ${folha === 'config' && e && html`<${Folha} titulo="Regras da partida" fechar=${() => setFolha(null)}><${Config} e=${e} eu=${eu} avisar=${avisar} /><//>`}
    ${folha === 'sair' && html`<${Folha} titulo="Sair da sala?" fechar=${() => setFolha(null)}><p>${fase === 'jogo' && participo ? 'A partida continua sem você e seus pontos ficam parados.' : 'Você pode voltar depois com o mesmo link.'}</p><div class="dois"><button class="bt claro" onClick=${() => setFolha(null)}>Ficar</button><button class="bt perigo" onClick=${deixar}>Sair da sala</button></div><//>`}
    ${folha === 'menu' && e && html`<${Folha} titulo=${`Sala ${e.sala}`} fechar=${() => setFolha(null)}><${Menu} e=${e} eu=${eu} fase=${fase} avisar=${avisar} abrir=${setFolha} mudo=${mudo} trocarSom=${trocarSom} /><//>`}
    ${fugiu && e?.fase === 'pergunta' && html`<div class="fundo"><div class="folha fugiu" role="alert"><h2 class="grito">Saiu da tela!</h2><p>${{ recarregou: 'A página fechou ou recarregou no meio da pergunta.', janela: 'Outra janela ficou por cima do jogo.', tela: 'Você saiu do jogo no meio da pergunta.' }[fugiu]} A vez passou.</p></div></div>`}
    ${expulso && html`<div class="fundo"><div class="folha" role="alert"><header><h2>Você não está mais na sala</h2></header><div class="corpo"><p>Ou alguém tirou você, ou o jogo foi aberto com o seu nome em outro aparelho.</p><button class="bt" onClick=${() => { const s = loja.sala; largar(); setConvite(s); setVoltar(null); }}>Entrar de novo</button></div></div></div>`}
    <div class="avisos" aria-live="polite">${avisos.map((a) => html`<p key=${a.id}>${a.texto}</p>`)}</div>
  <//>`;
}
function Menu({ e, eu, fase, avisar, abrir, mudo, trocarSom }) {
  const dono = e.dono === eu, tenta = async (f) => { try { await f(); } catch (x) { avisar(erroEm(x)); } }, outros = e.jogadores.filter((j) => j.id !== eu && !j.saiu);
  return html`<div class="menu">
    <button class="bt claro" onClick=${trocarSom}><${Icone} n=${mudo ? 'mudo' : 'som'} t=${22} />${mudo ? 'Ligar o som' : 'Desligar o som'}</button>
    ${dono && fase === 'jogo' && html`<button class="bt claro" onClick=${() => tenta(async () => { await jogar('pausar', { pausada: !e.pausada }); abrir(null); })}>${e.pausada ? 'Continuar a partida' : 'Pausar depois desta pergunta'}</button>`}
    ${dono && fase === 'fim' && html`<button class="bt claro" onClick=${() => tenta(async () => { await jogar('voltar'); abrir(null); })}>Voltar para a sala de espera</button>`}
    <button class="bt claro" onClick=${() => abrir('regras')}>Como funciona</button>
    <button class="bt claro" onClick=${() => abrir('config')}>Regras da partida</button>
    ${dono && outros.length > 0 && html`<fieldset class="grupo"><legend>Tirar alguém da sala</legend><ul class="tirar">${outros.map((j) => html`<li key=${j.id}><${Rosto} av=${j.avatar} t=${36} /><span>${j.nome}</span><button class="link" onClick=${() => tenta(async () => { await jogar('remover', { jogador: j.id }); avisar(`${j.nome} saiu da sala.`); })}>Tirar</button></li>`)}</ul></fieldset>`}
    <button class="bt perigo" onClick=${() => abrir('sair')}>Sair da sala</button></div>`;
}

const LAMPS = Array.from({ length: 22 }, (_, i) => html`<i key=${i} />`);
function Moldura({ tela, camada, lamps, classe, falas, tem3d, e, tocar, topo, children }) {
  useLayoutEffect(() => { for (const el of camada.current?.children || []) el._w = 0; });
  return html`<div class=${`app ${classe} ${tem3d ? '' : 'sem3d'} ${e?.ordem.length > 4 ? 'muitos' : ''}`}>
    <div class="palco"><canvas ref=${tela} class="tela" aria-hidden="true" onClick=${tocar} />
      ${!tem3d && html`<div class="fila">${(e?.jogadores || TURMA.map((a) => ({ id: a, avatar: a }))).map((j) => html`<${Rosto} key=${j.id} av=${j.avatar} t=${74} cls=${e?.vez === j.id ? 'na-vez' : ''} />`)}</div>`}
      <div class="baloes" ref=${camada} aria-hidden="true">${falas.map((b) => html`<span key=${`${b.id}${b.letra ? 'l' : 'f'}`} class=${`balao ${b.letra ? 'letra' : ''}`} data-id=${b.id} data-lado=${b.letra ? '1' : null}>${b.texto}</span>`)}</div>
      <div class="lampadas festa" ref=${lamps} aria-hidden="true">${LAMPS}</div>
      ${topo}</div>
    <main class="painel"><div class="miolo-painel">${children}</div></main></div>`;
}

const raiz = document.getElementById('jogo'); raiz.textContent = ''; render(html`<${App} />`, raiz);
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__nb = { loja, get palco() { return palco; }, agora, chave, daPessoa, oFulano };
