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

const auth = { Authorization: '' };
let conserto;

beforeEach(async () => {
  await limparBanco();
  const loja = await criarLoja('Loja A');
  await criarUsuario({ lojaId: loja.id, email: 'a@loja.com' });
  auth.Authorization = `Bearer ${await entrar(app, 'a@loja.com')}`;
  conserto = (await request(app).post('/consertos').set(auth).send(CONSERTO_VALIDO)).body;
});

afterAll(() => pool.end());

describe('Entradas estranhas devem ser recusadas com 400, nunca causar erro 500', () => {
  test('TC-54 byte nulo (\\u0000) em um campo de texto do cadastro', async () => {
    const res = await request(app)
      .post('/consertos')
      .set(auth)
      .send({ ...CONSERTO_VALIDO, defeito: 'Tela\u0000 trincada' });
    expect(res.status).toBe(400);
  });

  test('TC-55 byte nulo na busca da listagem', async () => {
    const res = await request(app).get('/consertos').query({ q: 'ab\u0000c' }).set(auth);
    expect(res.status).toBe(400);
  });

  test('TC-56 byte nulo na edição de um conserto', async () => {
    const res = await request(app)
      .patch(`/consertos/${conserto.id}`)
      .set(auth)
      .send({ modelo: 'A\u0000B' });
    expect(res.status).toBe(400);
  });

  test.each(['1e0', '0x1', '+1', '1.0', ' 1', '01e0'])(
    'TC-57 identificador "%s" não é um número inteiro comum e deve ser recusado',
    async (identificador) => {
      const res = await request(app)
        .get(`/consertos/${encodeURIComponent(identificador)}`)
        .set(auth);
      expect(res.status).toBe(400);
    },
  );

  test('TC-58 o identificador normal continua funcionando', async () => {
    const res = await request(app).get(`/consertos/${conserto.id}`).set(auth);
    expect(res.status).toBe(200);
  });
});
