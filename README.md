# Cell Tech

Sistema para acompanhar consertos de celulares. A loja cadastra o aparelho, atualiza o status e avisa o cliente pelo WhatsApp; o cliente consulta o andamento pelo código do conserto, sem login.

Projeto acadêmico, Macro Entrega 3 (desenvolvimento, integração e garantia da qualidade).

## Estrutura

```text
cell-tech/
├── backend/   API (Node.js, Express, PostgreSQL com o driver pg)
├── web/       Site (React, Vite)
└── docs/      Notas do desenvolvimento
```

## Como rodar

Requisitos: Node.js 20 ou superior e PostgreSQL 14 ou superior.

### 1. Banco de dados

```bash
createuser celltech --pwprompt --createdb
createdb celltech_dev -O celltech
createdb celltech_test -O celltech
```

### 2. API

```bash
cd backend
cp .env.example .env        # ajuste DATABASE_URL e defina um JWT_SECRET próprio
npm install
npm run db:migrate        # cria as tabelas (migrações em backend/migrations)
npm run db:seed             # cria a loja e o usuário inicial
npm run dev                 # http://localhost:3333
```

O usuário inicial usa o e-mail e a senha definidos em `SEED_EMAIL` e `SEED_PASSWORD`. Troque a senha padrão antes de usar fora do ambiente de desenvolvimento.

### 3. Site

```bash
cd web
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

## Testes

```bash
cd backend && npm test      # usa o banco celltech_test
cd web && npm test
```

## Rotas da API

| Método | Rota | Acesso | Função |
| --- | --- | --- | --- |
| POST | /auth/login | Público | Entrar e receber o token |
| GET | /consertos | Loja | Listar, buscar (`q`) e filtrar (`status`) |
| POST | /consertos | Loja | Cadastrar conserto e gerar o código |
| GET | /consertos/:id | Loja | Ver um conserto com o histórico |
| PATCH | /consertos/:id | Loja | Editar dados do conserto |
| POST | /consertos/:id/status | Loja | Alterar o status |
| GET | /consultas/:codigo | Público | Consultar andamento pelo código |
| GET | /saude | Público | Verificar se a API está no ar |

## Padrões de desenvolvimento

- Branches: `main` (estável), `develop` (integração) e `feature/...` ou `fix/...` para cada tarefa
- Commits: prefixos `feat`, `fix`, `test`, `docs`, `refactor`, `chore`
- Todo código passa por ESLint e Prettier e tem testes automatizados para as regras de negócio
- Segredos ficam em variáveis de ambiente, nunca no repositório
