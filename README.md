# Detetive das Palavras - versão com PostgreSQL

Jogo educativo em React + Node.js para turmas de 10 a 16 anos.

## Recursos principais
- Login de professor e aluno
- Cadastro de alunos
- Cadastro de turmas
- Ranking geral e ranking por turma
- Fases por assunto/aula
- Desafios com pesos configuráveis
- Pistas progressivas: a dica aproxima da resposta, mas não entrega a palavra
- Registro de acertos, erros, tempo e pontuação final
- Painel administrativo do professor
- Reset de ranking por turma, por fase ou geral
- Persistência em PostgreSQL

## Usuários iniciais
- professor / 123456
- aluno / 123456
- alice / 123456
- bruno / 123456

## Estrutura
- frontend: React + Vite
- backend: Node.js + Express + PostgreSQL

## Variáveis principais do backend
- DATABASE_URL
- DATABASE_SSL
- JWT_SECRET
- FRONTEND_URL
- PORT

## Execução local
### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Observação didática
As pistas do jogo foram pensadas para orientar o aluno por aproximação. Quando ele erra, a pista fica mais forte, mas a resposta correta não é marcada diretamente.
