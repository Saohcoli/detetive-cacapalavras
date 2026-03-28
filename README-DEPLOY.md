# Deploy pronto - Detetive das Palavras com banco de dados

## O que mudou nesta versão
- backend agora usa **PostgreSQL**
- ranking e palavras editadas ficam salvos no banco
- ao iniciar pela primeira vez, o sistema cria as tabelas e faz a carga inicial dos usuários e palavras do jogo

## Estrutura
- `frontend/` -> React + Vite
- `backend/` -> Node + Express + PostgreSQL
- `backend/data/*.json` -> apenas carga inicial
- `render.yaml` -> blueprint para subir frontend e backend no Render
- `vercel.json` -> roteamento SPA para Vercel

## Variáveis do backend
- `PORT=3001`
- `JWT_SECRET=uma-chave-forte`
- `FRONTEND_URL=https://seu-frontend.vercel.app`
- `DATABASE_URL=postgresql://usuario:senha@host:5432/banco`
- `DATABASE_SSL=true`

## Opção 1 - Vercel + banco PostgreSQL + Render
### Backend no Render
- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Variáveis:
  - `JWT_SECRET`
  - `FRONTEND_URL`
  - `DATABASE_URL`
  - `DATABASE_SSL=true`

### Frontend na Vercel
- Root Directory: `frontend`
- Framework preset: `Vite`
- Variável:
  - `VITE_API_URL=https://SEU-BACKEND.onrender.com`

## Opção 2 - tudo via Render
1. Envie o projeto para o GitHub.
2. No Render, use **Blueprint** com o arquivo `render.yaml`.
3. No serviço `detetive-palavras-api`, configure:
   - `DATABASE_URL`
   - `FRONTEND_URL`
4. No serviço `detetive-palavras-web`, configure:
   - `VITE_API_URL=https://URL-DO-BACKEND.onrender.com`
5. Faça redeploy do frontend.

## Banco sugerido
Você pode usar qualquer PostgreSQL.
As opções mais práticas são:
- Neon
- Supabase
- PostgreSQL do próprio Render

## Login inicial
- Professor: `professor` / `123456`
- Aluno: `aluno` / `123456`

## Observações importantes
- as senhas são gravadas no banco com hash
- a primeira inicialização cria tabelas automaticamente
- o arquivo `backend/data/words.json` serve como carga inicial, mas depois as alterações passam a ser salvas no banco

## Rodar localmente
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

### Ambiente local
Crie `backend/.env` com:
```env
PORT=3001
JWT_SECRET=troque-esta-chave
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://usuario:senha@localhost:5432/detetive_palavras
DATABASE_SSL=false
```

Crie `frontend/.env` com:
```env
VITE_API_URL=http://localhost:3001
```
