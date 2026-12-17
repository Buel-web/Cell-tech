# Cell Tech

Sistema para acompanhar consertos de celulares. A loja cadastra o aparelho, atualiza o status e avisa o cliente pelo WhatsApp. O cliente consulta o andamento pelo código do conserto, sem login.

Projeto acadêmico de Engenharia de Software (Macro Entregas 1 a 4). Versão atual: **v0.1.0-mvp** (mais a preparação de implantação da Macro Entrega 4).

## Sumário

1. [Funcionalidades](#funcionalidades)
2. [Tecnologias e arquitetura](#tecnologias-e-arquitetura)
3. [Estrutura do repositório](#estrutura-do-repositório)
4. [Instalação e execução local](#instalação-e-execução-local)
5. [Configuração (variáveis de ambiente)](#configuração-variáveis-de-ambiente)
6. [Testes](#testes)
7. [Implantação (hospedagem)](#implantação-hospedagem)
8. [Manutenção](#manutenção)
9. [Problemas comuns](#problemas-comuns)
10. [Rotas da API](#rotas-da-api)
11. [Limitações conhecidas](#limitações-conhecidas)
12. [Documentação e padrões de desenvolvimento](#documentação-e-padrões-de-desenvolvimento)

## Funcionalidades

**Área da loja (exige login):**

- Cadastrar conserto: cliente, telefone, marca, modelo e defeito. O sistema gera um código de 8 caracteres.
- Listar consertos, buscar por código ou nome do cliente e filtrar por status.
- Alterar o status: Recebido, Em análise, Em conserto, Pronto e Entregue. Cada troca fica no histórico, com quem fez e quando.
- Ao ficar **Pronto**, aparece o botão **Avisar cliente no WhatsApp**, que abre o WhatsApp com a mensagem pronta.

**Área pública (sem login):** o cliente digita o código e vê o aparelho, o status atual e o histórico. Nome, telefone e defeito nunca aparecem.

Regras de negócio principais: código único sem letras ambíguas (RN01), cinco status fixos (RN02), login obrigatório na loja (RN03), histórico que não pode ser alterado nem apagado (RN04), conserto Entregue não muda mais (RN05), aviso por WhatsApp ao ficar Pronto (RN06), consulta pública sem dados pessoais (RN07) e isolamento entre lojas (RN08).

## Tecnologias e arquitetura

| Parte | Tecnologias |
| --- | --- |
| API | Node.js 22, Express 4, PostgreSQL 16 (driver `pg`), JWT, bcryptjs, Zod, Helmet, express-rate-limit |
| Site | React 18, Vite, React Router 6, Axios |
| Testes | Jest 30 e Supertest (API), Vitest e Testing Library (site) |
| Qualidade | ESLint e Prettier nas duas pastas |

A API segue camadas: **rotas → controllers → services → repositories → banco**. As regras de negócio ficam nos services, e o acesso ao SQL fica só nos repositories. O site conversa com a API por HTTP e guarda o token de login no navegador.

```text
Navegador ──HTTP──> Site (React, arquivos estáticos)
    │
    └──HTTP + JWT──> API (Express) ──SQL──> PostgreSQL
```

## Estrutura do repositório

```text
cell-tech/
├── backend/            API (Node.js + Express)
│   ├── migrations/     SQL que cria as tabelas e o trigger do histórico
│   ├── src/            rotas, controllers, services, repositories, validadores
│   └── tests/          testes da API (89 + 8 de configuração)
├── web/                Site (React + Vite)
│   └── src/            páginas, componentes e serviços
├── docs/
│   ├── evidencias/     execuções de testes, defeitos e validação da implantação
│   └── capturas/       capturas de tela do sistema funcionando
├── render.yaml         receita de implantação na Render (banco, API e site)
└── README.md
```

## Instalação e execução local

### Requisitos

- Node.js 20 ou superior (testado com 22) e npm
- PostgreSQL 14 ou superior (testado com 16)
- Git

### 1. Baixar o código

```bash
git clone https://github.com/Buel-web/Cell-tech.git
cd Cell-tech
```

### 2. Banco de dados.

Crie o usuário e os bancos. No Linux ou macOS:

```bash
sudo -u postgres psql -c "CREATE ROLE celltech LOGIN PASSWORD 'troque-esta-senha' CREATEDB"
sudo -u postgres psql -c "CREATE DATABASE celltech_dev OWNER celltech"
sudo -u postgres psql -c "CREATE DATABASE celltech_test OWNER celltech"
```

No Windows, abra o **SQL Shell (psql)** do PostgreSQL, entre como `postgres` e rode os mesmos três comandos SQL (sem o `sudo -u postgres psql -c`).

`celltech_test` é usado só pelos testes e é apagado a cada execução. Nunca aponte os testes para um banco com dados reais: a limpeza só roda se o nome do banco contiver `_test`.

### 3. API

```bash
cd backend
cp .env.example .env        # no Windows: copy .env.example .env
```

Edite o `.env`: ajuste a senha em `DATABASE_URL`, defina `JWT_SECRET` e `SEED_PASSWORD` (veja a seção seguinte). Gere um `JWT_SECRET` assim:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Depois:

```bash
npm install
npm run db:migrate          # cria as tabelas
npm run db:seed             # cria a loja e o usuário inicial
npm run dev                 # API em http://localhost:3333
```

Confira em http://localhost:3333/saude: deve responder `{"status":"ok"}`.

### 4. Site

Em outro terminal:

```bash
cd web
cp .env.example .env        # VITE_API_URL já aponta para http://localhost:3333
npm install
npm run dev                 # site em http://localhost:5173
```

Abra http://localhost:5173 e entre em **Área da loja** com o e-mail e a senha do `.env` (`SEED_EMAIL` e `SEED_PASSWORD`).

## Configuração (variáveis de ambiente)

Segredos ficam em arquivos `.env`, que o Git ignora. Nunca envie o `.env` para o GitHub.

### API (`backend/.env`)

| Variável | Obrigatória | Para que serve |
| --- | --- | --- |
| `DATABASE_URL` | Sim | Endereço do PostgreSQL, ex.: `postgresql://celltech:senha@localhost:5432/celltech_dev` |
| `JWT_SECRET` | Sim | Chave que assina os tokens de login. Longa, aleatória e secreta |
| `JWT_EXPIRES_IN` | Não | Validade do login. Padrão `8h` |
| `PORT` | Não | Porta da API. Padrão `3333` |
| `CORS_ORIGIN` | Não | Endereço do site que pode chamar a API. Padrão `http://localhost:5173` |
| `SEED_LOJA_NOME`, `SEED_NOME`, `SEED_EMAIL` | Não | Dados da loja e do usuário criados por `npm run db:seed` |
| `SEED_PASSWORD` | Para o seed | Senha do usuário inicial, mínimo de 8 caracteres |
| `TRUST_PROXY` | Em hospedagem | Número de proxies na frente da API (`1` na maioria). Sem isso, o limite de tentativas enxerga o IP do proxy |
| `DATABASE_SSL` | Em alguns bancos | `true` quando o banco hospedado exige conexão criptografada pelo endereço externo |

### Site (`web/.env`)

| Variável | Para que serve |
| --- | --- |
| `VITE_API_URL` | Endereço da API. É gravado no site **na hora do build**: se mudar, é preciso compilar de novo |

## Testes

```bash
cd backend && npm test      # 97 testes, contra o banco celltech_test
cd web && npm test          # 10 testes
npm run lint                # em backend/ e em web/
```

O plano de casos de teste (TC, TU e TW) e as evidências estão nos documentos da Macro Entrega 3. Em `docs/evidencias/` ficam as execuções, os defeitos corrigidos, o teste de mutação e a validação do fluxo completo no navegador.

## Implantação (hospedagem)

O projeto tem três peças: o banco PostgreSQL, a API e o site (arquivos estáticos). O arquivo `render.yaml` descreve as três para a plataforma [Render](https://render.com). Outras hospedagens servem, desde que você siga a mesma divisão.

### Opção A: Render, pelo blueprint

1. Publique o repositório no GitHub (a Render lê de lá).
2. Na Render, clique em **New → Blueprint**, escolha o repositório e confirme. Ela cria o banco `celltech-db`, a API `celltech-api` e o site `celltech-site`.
3. Quando ela pedir os valores marcados no blueprint, preencha:
   - `SEED_EMAIL` e `SEED_PASSWORD`: o login do dono da loja (a senha com no mínimo 8 caracteres).
   - `CORS_ORIGIN`: o endereço do site, por exemplo `https://celltech-site.onrender.com`.
   - `VITE_API_URL`: o endereço da API, por exemplo `https://celltech-api.onrender.com`.
4. Se os endereços reais forem diferentes dos que você supôs, corrija `CORS_ORIGIN` na API e `VITE_API_URL` no site e faça um novo deploy do site (o `VITE_API_URL` só vale depois de recompilar).
5. Na primeira subida, a API aplica as migrações e cria o usuário sozinha (`npm run start:prod`). Nas subidas seguintes ela só aplica migrações novas; o usuário não é duplicado.
6. Valide: abra `https://SUA-API/saude` (deve responder `{"status":"ok"}`), abra o site, entre com o `SEED_EMAIL` e cadastre um conserto de teste.

Observações importantes:

- Planos gratuitos costumam **dormir** quando ficam sem uso, e a primeira visita depois disso demora. Para a apresentação, abra o site alguns minutos antes. Confira na Render as regras atuais do plano gratuito do banco, que podem limitar o tempo de vida dele.
- O blueprint foi escrito conforme a [documentação da Render](https://render.com/docs/blueprint-spec). A API em modo de produção e o site compilado foram validados localmente (veja `docs/evidencias/implantacao-validacao.txt`), mas o blueprint em si só pode ser confirmado na própria plataforma.

### Opção B: manualmente, em qualquer servidor com Node.js

```bash
# banco criado e DATABASE_URL, JWT_SECRET, TRUST_PROXY, CORS_ORIGIN e SEED_* definidos no ambiente
cd backend && npm ci && npm run start:prod

# site: compile com o endereço da API e publique a pasta web/dist em qualquer servidor de arquivos
cd web && npm ci && VITE_API_URL=https://SUA-API npm run build
```

O servidor de arquivos do site precisa devolver `index.html` para qualquer caminho (como `/consulta/ABC12345`), senão o link direto dá erro 404. Na Render isso já está no blueprint.

## Manutenção

**Atualizar o sistema:** `git pull`, depois `npm ci` em `backend/` e `web/`, `npm run db:migrate` e reiniciar a API. No site, rode `npm run build` de novo.

**Alterar o banco:** crie um novo arquivo em `backend/migrations/` com número seguinte (`002_descricao.sql`). O comando `npm run db:migrate` aplica só as migrações novas e registra na tabela `schema_migrations`. Nunca edite uma migração já aplicada.

**Backup e restauração:**

```bash
pg_dump "$DATABASE_URL" -Fc -f celltech.dump
pg_restore --clean --no-owner -d "$DATABASE_URL" celltech.dump
```

**Trocar a senha de um usuário** (não há tela para isso nesta versão). Gere o hash e atualize no banco:

```bash
cd backend
node -e "require('bcryptjs').hash('NOVA-SENHA-AQUI', 10).then(console.log)"
psql "$DATABASE_URL" -c "UPDATE usuario_loja SET senha_hash = 'COLE_O_HASH' WHERE email = 'dono@celltech.local'"
```

**Girar o `JWT_SECRET`:** troque o valor e reinicie a API. Todos os logins ativos são encerrados.

**Acompanhar a saúde:** `GET /saude` responde `{"status":"ok"}` e pode ser usado em monitoramento.

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| A API não sobe: "Variável de ambiente obrigatória ausente" | Faltou `DATABASE_URL` ou `JWT_SECRET` | Preencher o `.env` |
| `npm run db:seed` pede `SEED_PASSWORD` | Senha ausente ou com menos de 8 caracteres | Definir no `.env` |
| Site mostra "Sem conexão com o servidor" | API fora do ar, `VITE_API_URL` errado ou `CORS_ORIGIN` diferente do endereço do site | Conferir `/saude` e os dois endereços; recompilar o site se mudar `VITE_API_URL` |
| Erro 429 "Muitas tentativas" | Limite de 20 logins por 15 minutos ou 60 consultas por minuto | Esperar e tentar de novo |
| Link direto `/consulta/CODIGO` dá 404 na hospedagem | O servidor do site não devolve `index.html` | Configurar a regra de rewrite (já presente no `render.yaml`) |
| Testes falham com "database does not exist" | Faltou criar `celltech_test` | Criar o banco (passo 2) |
| Primeira visita lenta na hospedagem gratuita | A hospedagem pausa serviços sem uso | Abrir antes e aguardar |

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

Rotas da loja pedem o cabeçalho `Authorization: Bearer <token>`. Erros seguem o formato `{ "erro": "mensagem", "detalhes": [...] }`. Respostas possíveis: 400 (dados inválidos), 401 (sem login), 404 (não encontrado ou de outra loja), 409 (alteração simultânea), 422 (regra de negócio, como mudar conserto Entregue) e 429 (muitas requisições).

## Limitações conhecidas

- O token de login (8 horas) não é conferido de novo no banco: um usuário removido continua com acesso até o token expirar.
- O token fica em `localStorage` no navegador. Um cookie `HttpOnly` seria mais seguro.
- A listagem devolve no máximo 200 consertos e não tem paginação.
- Não há tela para criar usuários, trocar senha ou cadastrar outras lojas (o modelo de dados já separa as lojas).
- O aviso por WhatsApp abre um link `wa.me` com a mensagem pronta; a loja precisa clicar em enviar. Não há integração automática com a API do WhatsApp.
- As telas da loja têm validação no navegador (`docs/evidencias/fluxo-navegador.js`), mas não têm testes automatizados dentro do `npm test` do site.
- Com `DATABASE_SSL=true`, a conexão é criptografada, mas o certificado do servidor não é verificado.
- A implantação em hospedagem não pôde ser testada pelo autor do código desta etapa; veja a seção de implantação.

## Documentação e padrões de desenvolvimento

Os documentos do projeto (visão, requisitos, arquitetura, modelo de dados, plano de testes, evidências, registro de uso de IA e histórico de desenvolvimento) acompanham as macro entregas. Este repositório também traz, na pasta `docs/`, o **Manual do Usuário** e o **Relatório de Utilização de IA** em PDF.

- Branches: `main` (estável, com tags), `develop` (integração) e `feature/...`, `fix/...`, `refactor/...`, `test/...` para cada tarefa, com merges `--no-ff`
- Commits: prefixos `feat`, `fix`, `test`, `docs`, `refactor`, `chore`
- Todo código passa por ESLint e Prettier e tem testes automatizados para as regras de negócio
- Segredos ficam em variáveis de ambiente, nunca no repositório
