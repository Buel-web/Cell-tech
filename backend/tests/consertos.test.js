const request = require('supertest');
const codigoUtil = require('../src/utils/codigo');
const { createApp } = require('../src/app');
const { pool, limparBanco, criarLoja, criarUsuario, entrar } = require('./helpers');

const app = createApp({ limites: { login: { limit: 1000 } } });

const CONSERTO_VALIDO = {
  clienteNome: 'Maria Souza',
  clienteTelefone: '(83) 99999-0000',
  marca: 'Samsung',
  modelo: 'Galaxy A54',
  defeito: 'Tela trincada',
};

let tokenA;
let tokenB;

const comToken = (token) => ({ Authorization: `Bearer ${token}` });
const cadastrar = (token, dados = {}) =>
  request(app)
    .post('/consertos')
    .set(comToken(token))
    .send({ ...CONSERTO_VALIDO, ...dados });

beforeEach(async () => {
  await limparBanco();
  const lojaA = await criarLoja('Loja A');
  const lojaB = await criarLoja('Loja B');
  await criarUsuario({ lojaId: lojaA.id, email: 'a@loja.com', papel: 'dono' });
  await criarUsuario({ lojaId: lojaB.id, email: 'b@loja.com', papel: 'tecnico' });
  tokenA = await entrar(app, 'a@loja.com');
  tokenB = await entrar(app, 'b@loja.com');
});

afterEach(() => jest.restoreAllMocks());
afterAll(() => pool.end());

describe('Cadastro de conserto (RF02, RF03, RN01)', () => {
  test('TC-12 cadastra com código único, status Recebido e primeiro registro no histórico', async () => {
    const res = await cadastrar(tokenA);

    expect(res.status).toBe(201);
    expect(res.body.codigo).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(res.body.statusAtual).toBe('Recebido');
    expect(res.body.cliente).toEqual({ nome: 'Maria Souza', telefone: '5583999990000' });
    expect(res.body.historico).toHaveLength(1);
    expect(res.body.historico[0].status).toBe('Recebido');
  });

  test('TC-13 sem login o cadastro é recusado', async () => {
    const res = await request(app).post('/consertos').send(CONSERTO_VALIDO);
    expect(res.status).toBe(401);
  });

  test('TC-14 campos obrigatórios ausentes retornam 400 com os campos', async () => {
    const res = await request(app).post('/consertos').set(comToken(tokenA)).send({});

    expect(res.status).toBe(400);
    expect(res.body.detalhes.map((d) => d.campo).sort()).toEqual([
      'clienteNome',
      'clienteTelefone',
      'defeito',
      'marca',
      'modelo',
    ]);
  });

  test.each(['123', 'abc', '(83) 89999-0000', ''])(
    'TC-15 telefone inválido "%s" é recusado',
    async (telefone) => {
      const res = await cadastrar(tokenA, { clienteTelefone: telefone });
      expect(res.status).toBe(400);
      expect(res.body.detalhes[0].campo).toBe('clienteTelefone');
    },
  );

  test('TC-16 recusa campos desconhecidos, como tentar escolher o código', async () => {
    const res = await cadastrar(tokenA, { codigo: 'AAAAAAAA' });
    expect(res.status).toBe(400);
  });

  test('TC-17 consertos diferentes recebem códigos diferentes', async () => {
    const respostas = await Promise.all(Array.from({ length: 15 }, () => cadastrar(tokenA)));
    const codigos = respostas.map((r) => r.body.codigo);
    expect(respostas.every((r) => r.status === 201)).toBe(true);
    expect(new Set(codigos).size).toBe(15);
  });

  test('TC-18 se o código sorteado já existe, o sistema gera outro', async () => {
    jest
      .spyOn(codigoUtil, 'gerarCodigo')
      .mockReturnValueOnce('AAAAAAAA')
      .mockReturnValueOnce('AAAAAAAA')
      .mockReturnValueOnce('BBBBBBBB');

    const primeiro = await cadastrar(tokenA);
    const segundo = await cadastrar(tokenA, { clienteNome: 'João Pereira' });

    expect(primeiro.body.codigo).toBe('AAAAAAAA');
    expect(segundo.status).toBe(201);
    expect(segundo.body.codigo).toBe('BBBBBBBB');
  });

  test('TC-19 se o último passo do cadastro falhar, nada fica gravado (transação)', async () => {
    const consertoRepository = require('../src/repositories/consertoRepository');
    const lojaId = (await pool.query('SELECT id FROM loja ORDER BY id LIMIT 1')).rows[0].id;

    // usuário inexistente: o INSERT do histórico viola a chave estrangeira, depois de
    // cliente e conserto já terem sido inseridos dentro da transação
    await expect(
      consertoRepository.criar({
        lojaId,
        usuarioId: 99999,
        clienteNome: 'Maria Souza',
        clienteTelefone: '5583999990000',
        marca: 'Samsung',
        modelo: 'A54',
        defeito: 'Tela',
        codigo: 'CCCCCCCC',
      }),
    ).rejects.toThrow();

    const { rows } = await pool.query(
      `SELECT (SELECT count(*) FROM cliente)::int AS clientes,
              (SELECT count(*) FROM conserto)::int AS consertos`,
    );
    expect(rows[0]).toEqual({ clientes: 0, consertos: 0 });
  });
});

describe('Listagem e busca (RF05, RN08)', () => {
  test('TC-20 a loja vê só os próprios consertos', async () => {
    await cadastrar(tokenA, { clienteNome: 'Cliente da A' });
    await cadastrar(tokenB, { clienteNome: 'Cliente da B' });

    const res = await request(app).get('/consertos').set(comToken(tokenA));

    expect(res.status).toBe(200);
    expect(res.body.consertos).toHaveLength(1);
    expect(res.body.consertos[0].cliente.nome).toBe('Cliente da A');
  });

  test('TC-21 busca por parte do código (sem diferenciar maiúsculas) e pelo nome do cliente', async () => {
    const maria = await cadastrar(tokenA, { clienteNome: 'Maria Souza' });
    await cadastrar(tokenA, { clienteNome: 'João Pereira' });

    const porCodigo = await request(app)
      .get('/consertos')
      .query({ q: maria.body.codigo.slice(0, 5).toLowerCase() })
      .set(comToken(tokenA));
    const porNome = await request(app).get('/consertos').query({ q: 'joão' }).set(comToken(tokenA));

    expect(porCodigo.body.consertos.map((c) => c.codigo)).toContain(maria.body.codigo);
    expect(porNome.body.consertos).toHaveLength(1);
    expect(porNome.body.consertos[0].cliente.nome).toBe('João Pereira');
  });

  test('TC-22 filtra por status e recusa status inexistente', async () => {
    const conserto = await cadastrar(tokenA);
    await cadastrar(tokenA);
    await pool.query("UPDATE conserto SET status_atual = 'Pronto' WHERE id = $1", [
      conserto.body.id,
    ]);

    const prontos = await request(app)
      .get('/consertos')
      .query({ status: 'Pronto' })
      .set(comToken(tokenA));
    const invalido = await request(app)
      .get('/consertos')
      .query({ status: 'Perdido' })
      .set(comToken(tokenA));

    expect(prontos.body.consertos).toHaveLength(1);
    expect(prontos.body.consertos[0].id).toBe(conserto.body.id);
    expect(invalido.status).toBe(400);
  });

  test('TC-23 o curinga % na busca vale como texto, não como "qualquer coisa"', async () => {
    await cadastrar(tokenA);
    const res = await request(app).get('/consertos').query({ q: '%' }).set(comToken(tokenA));
    expect(res.body.consertos).toHaveLength(0);
  });

  test('TC-24 texto de injeção de SQL na busca não quebra nem apaga dados', async () => {
    await cadastrar(tokenA);
    const res = await request(app)
      .get('/consertos')
      .query({ q: "x'; DROP TABLE conserto; --" })
      .set(comToken(tokenA));
    const aindaExiste = await request(app).get('/consertos').set(comToken(tokenA));

    expect(res.status).toBe(200);
    expect(res.body.consertos).toHaveLength(0);
    expect(aindaExiste.body.consertos).toHaveLength(1);
  });
});

describe('Detalhe do conserto (RF07, RN08)', () => {
  test('TC-25 mostra o conserto com o histórico e quem registrou', async () => {
    const criado = await cadastrar(tokenA);
    const res = await request(app).get(`/consertos/${criado.body.id}`).set(comToken(tokenA));

    expect(res.status).toBe(200);
    expect(res.body.codigo).toBe(criado.body.codigo);
    expect(res.body.lojaNome).toBe('Loja A');
    expect(res.body.historico[0]).toMatchObject({
      status: 'Recebido',
      registradoPor: 'Usuário Teste',
    });
  });

  test('TC-26 conserto de outra loja responde 404, como se não existisse', async () => {
    const daLojaB = await cadastrar(tokenB);
    const res = await request(app).get(`/consertos/${daLojaB.body.id}`).set(comToken(tokenA));
    expect(res.status).toBe(404);
  });

  test('TC-27 identificador inválido responde 400 e inexistente responde 404', async () => {
    const invalido = await request(app).get('/consertos/abc').set(comToken(tokenA));
    const negativo = await request(app).get('/consertos/-3').set(comToken(tokenA));
    const inexistente = await request(app).get('/consertos/99999').set(comToken(tokenA));

    expect(invalido.status).toBe(400);
    expect(negativo.status).toBe(400);
    expect(inexistente.status).toBe(404);
  });
});

describe('Edição de dados (RF09)', () => {
  test('TC-28 altera dados do aparelho e do cliente, mantendo o código', async () => {
    const criado = await cadastrar(tokenA);
    const res = await request(app)
      .patch(`/consertos/${criado.body.id}`)
      .set(comToken(tokenA))
      .send({ modelo: 'Galaxy A55', clienteNome: 'Maria S. Lima' });

    expect(res.status).toBe(200);
    expect(res.body.modelo).toBe('Galaxy A55');
    expect(res.body.cliente.nome).toBe('Maria S. Lima');
    expect(res.body.marca).toBe('Samsung');
    expect(res.body.codigo).toBe(criado.body.codigo);
  });

  test('TC-29 não deixa alterar o código do conserto', async () => {
    const criado = await cadastrar(tokenA);
    const res = await request(app)
      .patch(`/consertos/${criado.body.id}`)
      .set(comToken(tokenA))
      .send({ codigo: 'ZZZZZZZZ' });
    const depois = await request(app).get(`/consertos/${criado.body.id}`).set(comToken(tokenA));

    expect(res.status).toBe(400);
    expect(depois.body.codigo).toBe(criado.body.codigo);
  });

  test('TC-30 corpo vazio ou com telefone inválido é recusado', async () => {
    const criado = await cadastrar(tokenA);
    const vazio = await request(app)
      .patch(`/consertos/${criado.body.id}`)
      .set(comToken(tokenA))
      .send({});
    const telefone = await request(app)
      .patch(`/consertos/${criado.body.id}`)
      .set(comToken(tokenA))
      .send({ clienteTelefone: '12' });

    expect(vazio.status).toBe(400);
    expect(telefone.status).toBe(400);
  });

  test('TC-31 a loja não consegue editar conserto de outra loja', async () => {
    const daLojaB = await cadastrar(tokenB);
    const res = await request(app)
      .patch(`/consertos/${daLojaB.body.id}`)
      .set(comToken(tokenA))
      .send({ defeito: 'Alterado por engano' });
    const original = await request(app).get(`/consertos/${daLojaB.body.id}`).set(comToken(tokenB));

    expect(res.status).toBe(404);
    expect(original.body.defeito).toBe('Tela trincada');
  });
});
