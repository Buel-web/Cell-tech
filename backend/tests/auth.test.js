const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const config = require('../src/config');
const { createApp } = require('../src/app');
const { autenticar } = require('../src/middlewares/autenticar');
const { tratarErros } = require('../src/middlewares/erros');
const { pool, limparBanco, criarLoja, criarUsuario, SENHA_PADRAO } = require('./helpers');

const app = createApp({ limites: { login: { limit: 1000 } } });

// Mini aplicação com uma rota protegida, para testar só o middleware de autenticação.
const appProtegida = express();
appProtegida.get('/privado', autenticar, (req, res) => res.json({ usuario: req.usuario }));
appProtegida.use(tratarErros);

let loja;
let usuario;

beforeEach(async () => {
  await limparBanco();
  loja = await criarLoja();
  usuario = await criarUsuario({ lojaId: loja.id, email: 'dono@loja.com' });
});

afterAll(() => pool.end());

describe('Login (RF01, RN03)', () => {
  test('TC-01 login com dados corretos devolve token e dados do usuário, sem a senha', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'dono@loja.com', senha: SENHA_PADRAO });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toEqual({
      id: usuario.id,
      nome: 'Usuário Teste',
      papel: 'dono',
      lojaId: loja.id,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/senha/i);
  });

  test('TC-02 senha incorreta é recusada com mensagem genérica', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'dono@loja.com', senha: 'errada' });

    expect(res.status).toBe(401);
    expect(res.body.erro).toBe('E-mail ou senha incorretos');
    expect(res.body.token).toBeUndefined();
  });

  test('TC-03 e-mail inexistente recebe a mesma resposta da senha incorreta', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'ninguem@loja.com', senha: SENHA_PADRAO });

    expect(res.status).toBe(401);
    expect(res.body.erro).toBe('E-mail ou senha incorretos');
  });

  test('TC-04 campos ausentes ou inválidos retornam 400 com detalhes', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'nao-e-email' });

    expect(res.status).toBe(400);
    expect(res.body.erro).toBe('Dados inválidos');
    expect(res.body.detalhes.map((d) => d.campo).sort()).toEqual(['email', 'senha']);
  });

  test('TC-05 o e-mail não diferencia maiúsculas de minúsculas', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'DONO@Loja.COM', senha: SENHA_PADRAO });

    expect(res.status).toBe(200);
  });

  test('TC-06 depois do limite de tentativas, o login responde 429', async () => {
    const appLimitado = createApp({ limites: { login: { limit: 3 } } });
    const tentativa = () =>
      request(appLimitado).post('/auth/login').send({ email: 'dono@loja.com', senha: 'errada' });

    for (let i = 0; i < 3; i += 1) {
      expect((await tentativa()).status).toBe(401);
    }
    const bloqueada = await tentativa();
    expect(bloqueada.status).toBe(429);
    expect(bloqueada.body.erro).toMatch(/Muitas tentativas/);
  });
});

describe('Proteção das rotas da loja (RN03)', () => {
  const assinar = (opcoes = {}, segredo = config.jwtSecret) =>
    jwt.sign({ lojaId: loja.id, papel: 'dono' }, segredo, {
      subject: String(usuario.id),
      ...opcoes,
    });

  test('TC-07 sem token, a rota protegida responde 401', async () => {
    const res = await request(appProtegida).get('/privado');
    expect(res.status).toBe(401);
  });

  test('TC-08 com token válido, o usuário é identificado', async () => {
    const res = await request(appProtegida)
      .get('/privado')
      .set('Authorization', `Bearer ${assinar({ expiresIn: '1h' })}`);

    expect(res.status).toBe(200);
    expect(res.body.usuario).toEqual({ id: usuario.id, lojaId: loja.id, papel: 'dono' });
  });

  test('TC-09 token adulterado ou assinado com outra chave é recusado', async () => {
    const res = await request(appProtegida)
      .get('/privado')
      .set('Authorization', `Bearer ${assinar({ expiresIn: '1h' }, 'outra-chave')}`);
    expect(res.status).toBe(401);
  });

  test('TC-10 token expirado é recusado', async () => {
    const res = await request(appProtegida)
      .get('/privado')
      .set('Authorization', `Bearer ${assinar({ expiresIn: -10 })}`);
    expect(res.status).toBe(401);
  });

  test('TC-11 token sem assinatura (algoritmo "none") é recusado', async () => {
    const cabecalho = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
      'base64url',
    );
    const corpo = Buffer.from(
      JSON.stringify({ sub: String(usuario.id), lojaId: loja.id, papel: 'dono' }),
    ).toString('base64url');

    const res = await request(appProtegida)
      .get('/privado')
      .set('Authorization', `Bearer ${cabecalho}.${corpo}.`);
    expect(res.status).toBe(401);
  });
});
