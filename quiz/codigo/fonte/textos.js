// Nomes, cores e frases usados em todo o jogo.
export const CATS = {
  portugues: { nome: 'Português', cor: '#b3262f', novo: true },
  matematica: { nome: 'Matemática', cor: '#3d50c3', novo: true },
  ciencia: { nome: 'Ciências', cor: '#4f9128' },
  historia: { nome: 'História', cor: '#c07a1f' },
  geografia: { nome: 'Geografia', cor: '#1b7fc0' },
  ingles: { nome: 'Inglês', cor: '#f79c7c', escuro: true, novo: true },
  politica: { nome: 'Política', cor: '#67707f', novo: true },
  economia: { nome: 'Economia', cor: '#a9cb35', escuro: true, novo: true },
  tecnologia: { nome: 'Tecnologia', cor: '#41bedb', escuro: true, novo: true },
  brasil: { nome: 'Brasil', cor: '#f3b90c', escuro: true },
  esportes: { nome: 'Esportes', cor: '#e2511f' },
  cinema: { nome: 'Cinema e TV', cor: '#7746c4' },
  musica: { nome: 'Música', cor: '#d4307c' },
  games: { nome: 'Games', cor: '#0c9485' },
};
// assunto que esta versão da página ainda não conhece não pode derrubar a tela
export const assunto = (k) => CATS[k] || { nome: 'Assunto novo', cor: '#8c5a78' };
export const GRUPOS = [
  ['Matérias da escola', ['portugues', 'matematica', 'ciencia', 'historia', 'geografia', 'ingles']],
  ['Mundo e atualidades', ['politica', 'economia', 'tecnologia', 'brasil']],
  ['Diversão', ['esportes', 'cinema', 'musica', 'games']],
];
export const DIFICULDADE = ['', 'Fácil', 'Média', 'Difícil'];
export const LETRAS = ['A', 'B', 'C', 'D'];

export const TURMA = ['luquinha', 'juninho', 'rafa', 'jhonny'];
export const PERSONAGENS = {
  luquinha: { nome: 'Luquinha', cor: '#35b46a' },
  juninho: { nome: 'Juninho', cor: '#ff8a2b' },
  rafa: { nome: 'Rafa', cor: '#37a8ea' },
  jhonny: { nome: 'Jhonny', cor: '#a184ff' },
  caio: { nome: 'Caio', cor: '#ff6f9c' },
  bia: { nome: 'Bia', cor: '#ffd043' },
};
export const cor = (av) => PERSONAGENS[av]?.cor || '#ffffff';
// "do Rafa" para a turma; "de Ana" para convidado, que não dá para adivinhar
export const daPessoa = (j) => (TURMA.includes(j.avatar) && PERSONAGENS[j.avatar].nome === j.nome ? `do ${j.nome}` : `de ${j.nome}`);
export const oFulano = (j, maiuscula) => (TURMA.includes(j.avatar) && PERSONAGENS[j.avatar].nome === j.nome ? `${maiuscula ? 'O' : 'o'} ${j.nome}` : j.nome);

export const OPCOES = {
  rodadas: { nome: 'Rodadas', dica: 'Cada rodada é uma pergunta para cada um.', itens: [[5, '5'], [8, '8'], [10, '10'], [15, '15']] },
  tempo: { nome: 'Tempo para responder', itens: [[15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']] },
  nivel: { nome: 'Dificuldade', itens: [['crescente', 'Vai subindo'], ['facil', 'Fácil'], ['medio', 'Média'], ['dificil', 'Difícil'], ['misturado', 'Misturada']] },
  fuga: { nome: 'Quem sai da tela', itens: [['pergunta', 'Perde a pergunta'], ['pontos', 'Perde também 100 pontos'], ['fora', 'Fica fora da partida']] },
};
const SOBE = { crescente: 'as perguntas vão ficando difíceis', facil: 'perguntas fáceis', medio: 'perguntas médias', dificil: 'perguntas difíceis', misturado: 'dificuldade misturada' };
export const resumoConfig = (c) => `${c.rodadas} rodadas, ${c.tempo} segundos por pergunta, ${SOBE[c.nivel]}. Quem sai da tela ${{ pergunta: 'perde a pergunta', pontos: 'perde a pergunta e 100 pontos', fora: 'fica fora da partida' }[c.fuga]}.`;

export const AJUDAS = [
  { id: 'cartas', nome: 'Cartas', dica: 'Escolha uma de quatro cartas. Ela tira de 0 a 3 respostas erradas.' },
  { id: 'placas', nome: 'Plateia', dica: 'Os outros votam na resposta que acham certa. Eles podem mentir.' },
  { id: 'pular', nome: 'Pular', dica: 'Troca por outra pergunta do mesmo assunto.' },
  { id: 'tempo', nome: '+15 s', dica: 'Mais 15 segundos no relógio.' },
];

export const FALAS = [
  { id: 'facil', texto: 'Essa é fácil!', mov: 'confirma' },
  { id: 'errar', texto: 'Vai errar!', mov: 'ri' },
  { id: 'pesq', texto: 'Tá pesquisando, né?', mov: 'surpreso' },
  { id: 'tensao', texto: 'Que tensão…', mov: 'tenso' },
  { id: 'boa', texto: 'Boa!', mov: 'palmas' },
  { id: 'kkk', texto: 'KKKKK', mov: 'ri' },
  { id: 'chora', texto: 'Doeu, hein?', mov: 'triste' },
  { id: 'ganhei', texto: 'Já ganhei', mov: 'danca' },
];

export const ERROS = {
  sem_rede: 'Sem conexão com o jogo. Confira a internet e tente de novo.',
  sem_resposta: 'O servidor do jogo não respondeu. Tente de novo. Se faz mais de uma semana que ninguém joga, ele entra em pausa e precisa ser religado por quem criou.',
  servidor_fora: 'O servidor do jogo não respondeu. Tente de novo em alguns segundos.',
  sala_nao_existe: 'Não achei essa sala. Confira as quatro letras do código.',
  sala_cheia: 'A sala já tem 8 pessoas.',
  nome_em_uso: 'Alguém já está na sala com esse nome. Escolha outro personagem ou feche o jogo no outro aparelho.',
  nome_invalido: 'Use um nome de até 14 letras ou números.',
  muitas_salas: 'Muita gente criando sala agora. Tente de novo em alguns minutos.',
  so_o_dono: 'Só quem criou a sala pode fazer isso.',
  partida_rolando: 'A partida já começou.',
  sem_plateia: 'Não tem ninguém na plateia para votar agora.',
};
export const erroEm = (e) => ERROS[e?.cod] || 'Algo deu errado. Tente de novo.';

export const lista = (n) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} e ${n.at(-1)}`);
export const mil = (n) => n.toLocaleString('pt-BR');
export const seg = (ms) => (ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
