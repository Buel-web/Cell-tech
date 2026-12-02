const request = require('supertest');
const { createApp } = require('../src/app');
const { pool, limparBanco, criarLoja, criarUsuario, entrar } = require('./helpers');

const app = createApp({ limites: { login: { limit: 1000 }, consulta: { limit: 1000 } } });

const CONSERTO_VALIDO = {
  clienteNome: 'Maria Souza',
  clienteTelefone: '(83) 99999-0000',
  marca: 'Samsung',
  modelo: 'Galaxy A54',
  defeito: 'Tela trincada',
};

let token;
let conserto;

const comToken = { Authorization: '' };

beforeEach(async () => {
  await limparBanco();
  const loja = await criarLoja('Cell Tech');
  await criarUsuario({ lojaId: loja.id, email: 'a@loja.com' });
  token = await entrar(app, 'a@loja.com');
  comToken.Authorization = `Bearer ${token}`;
  conserto = (await request(app).post('/consertos').set(comToken).send(CONSERTO_VALIDO)).body;
});

afterAll(() => pool.end());

describe('Consulta pelo código, sem login (RF06, RF07, RN07)', () => {
  test('TC-46 o cliente vê aparelho, status atual e histórico sem fazer login', async () => {
    await request(app)
      .post(`/consertos/${conserto.id}/status`)
      .set(comToken)
      .send({ status: 'Em análise' });

    const res = await request(app).get(`/consultas/${conserto.codigo}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      codigo: conserto.codigo,
      aparelho: { marca: 'Samsung', modelo: 'Galaxy A54' },
      lojaNome: 'Cell Tech',
      statusAtual: 'Em análise',
    });
    expect(res.body.historico.map((h) => h.status)).toEqual(['Recebido', 'Em análise']);
  });

  test('TC-47 a resposta não traz telefone, nome do cliente, defeito nem ids internos', async () => {
    const res = await request(app).get(`/consultas/${conserto.codigo}`);
    const texto = JSON.stringify(res.body);

    expect(texto).not.toContain('5583999990000');
    expect(texto).not.toContain('99999');
    expect(texto).not.toContain('Maria');
    expect(texto).not.toContain('Tela trincada');
    expect(Object.keys(res.body).sort()).toEqual([
      'aparelho',
      'atualizadoEm',
      'codigo',
      'historico',
      'lojaNome',
      'statusAtual',
    ]);
    expect(Object.keys(res.body.historico[0]).sort()).toEqual(['dataHora', 'status']);
  });

  test('TC-48 aceita o código em minúsculas e com espaços nas pontas', async () => {
    const res = await request(app).get(
      `/consultas/${encodeURIComponent(` ${conserto.codigo.toLowerCase()} `)}`,
    );
    expect(res.status).toBe(200);
    expect(res.body.codigo).toBe(conserto.codigo);
  });

  test('TC-49 código inexistente responde 404 "Código não encontrado"', async () => {
    const res = await request(app).get('/consultas/ZZZZZZZZ');
    expect(res.status).toBe(404);
    expect(res.body.erro).toBe('Código não encontrado');
  });

  test('TC-50 código com formato inválido recebe a mesma resposta de um inexistente', async () => {
    const existente = await request(app).get('/consultas/ZZZZZZZZ');
    for (const codigo of ['1', 'ABC', 'AAAAAAAAAA', '00000000', 'ILOIILOI']) {
      const res = await request(app).get(`/consultas/${codigo}`);
      expect(res.status).toBe(404);
      expect(res.body).toEqual(existente.body);
    }
  });

  test('TC-51 texto de injeção de SQL no código não causa erro nem vazamento', async () => {
    const res = await request(app).get(`/consultas/${encodeURIComponent("' OR '1'='1")}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ erro: 'Código não encontrado' });
  });

  test('TC-52 depois do limite de consultas por minuto, responde 429', async () => {
    const appLimitado = createApp({ limites: { consulta: { limit: 3 } } });
    for (let i = 0; i < 3; i += 1) {
      expect((await request(appLimitado).get('/consultas/ZZZZZZZZ')).status).toBe(404);
    }
    const bloqueada = await request(appLimitado).get('/consultas/ZZZZZZZZ');
    expect(bloqueada.status).toBe(429);
  });

  test('TC-53 cabeçalhos de segurança estão presentes e a API não revela o framework', async () => {
    const res = await request(app).get('/saude');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
