# Na Berlinda

Quiz ao vivo para jogar com os amigos: uma pergunta para cada um, a turma assiste à resposta em tempo real, e quem sair da tela perde a pergunta.

Jogar: **https://cjajunior.github.io/quiz/**

## Como funciona

- **Tela**: página estática (Preact + three.js) publicada pelo GitHub Pages. Os bonecos são modelos 3D animados por código, sem arquivos de animação.
- **Servidor**: funções em PostgreSQL no Supabase (`codigo/servidor/jogo.sql`). O banco sorteia as perguntas, controla o relógio, confere as respostas e soma os pontos. A resposta certa só sai do banco depois que a pessoa responde.
- **Tempo real**: Supabase Realtime avisa cada mudança da sala e transmite, ao vivo, a opção que a pessoa está marcando.
- **Saiu da tela**: a página avisa o servidor quando perde o foco, fecha ou recarrega no meio de uma pergunta. Isso não detecta um segundo aparelho.
- **Nível**: Fácil, Médio, Difícil ou Muito difícil. Quem cria a sala escolhe antes de começar e pode trocar entre uma partida e outra.
- **Assuntos**: História, Geografia, Ciências, Filosofia, Lógica, Matemática, Política, Economia, Tecnologia, Brasil, Cinema e TV. Quem cria a sala escolhe quais entram na roleta. Lógica e Matemática têm 10 segundos a mais por pergunta.
- **Versão**: a constante `JOGO` (`codigo/fonte/rede.js`) acompanha o número `jogo` que o servidor devolve. Publique a página primeiro e só depois aumente o número no servidor: quem estiver com a página antiga recarrega sozinho.

## Segurança

O navegador só alcança cinco funções públicas. As tabelas ficam em um schema fora da API, com Row Level Security ligada e sem nenhuma permissão para o visitante. A chave que aparece no código é a chave pública do projeto.

## Pastas

```
index.html, jogo.js, estilo.css   o jogo pronto
3d/, rostos/, letras/             bonecos, retratos e fontes
codigo/fonte/                     código da tela
codigo/servidor/jogo.sql          tabelas, regras e funções do servidor
licencas.txt                      licenças do que é usado aqui
```

Para montar de novo: `cd codigo && npm install && npm run build`.

As perguntas não estão no repositório, para ninguém ler o gabarito antes de jogar. Elas ficam na tabela `quiz.perguntas`, e as que os jogadores marcam como erradas aparecem em `quiz.contestadas`.
