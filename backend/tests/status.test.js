const request = require('supertest');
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
let conserto;

const comToken = (token) => ({ Authorization: `Bearer ${token}` });
const mudarStatus = (token, id, status) =>
  request(app).post(`/consertos/${id}/status`).set(comToken(token)).send({ status });
const detalhe = (token, id) => request(app).get(`/consertos/${id}`).set(comToken(token));

beforeEach(async () => {
  await limparBanco();
  const lojaA = await criarLoja('Loja A');
  const lojaB = await criarLoja('Loja B');
  await criarUsuario({ lojaId: lojaA.id, email: 'a@loja.com', nome: 'Ana Técnica' });
  await criarUsuario({ lojaId: lojaB.id, email: 'b@loja.com' });
  tokenA = await entrar(app, 'a@loja.com');
  tokenB = await entrar(app, 'b@loja.com');
  conserto = (await request(app).post('/consertos').set(comToken(tokenA)).send(CONSERTO_VALIDO))
    .body;
});

afterAll(() => pool.end());

describe('Alteração de status e histórico (RF04, RF07, RN04)', () => {
  test('TC-32 altera o status e registra no histórico quem mudou e quando', async () => {
    const res = await mudarStatus(tokenA, conserto.id, 'Em análise');

    expect(res.status).toBe(200);
    expect(res.body.statusAtual).toBe('Em análise');
    expect(res.body.historico).toHaveLength(2);
    expect(res.body.historico[1]).toMatchObject({
      status: 'Em análise',
      registradoPor: 'Ana Técnica',
    });
    expect(new Date(res.body.historico[1].dataHora).getTime()).not.toBeNaN();
  });

  test('TC-33 o histórico mostra as etapas na ordem em que aconteceram', async () => {
    await mudarStatus(tokenA, conserto.id, 'Em análise');
    await mudarStatus(tokenA, conserto.id, 'Em conserto');
    const res = await detalhe(tokenA, conserto.id);

    expect(res.body.historico.map((h) => h.status)).toEqual([
      'Recebido',
      'Em análise',
      'Em conserto',
    ]);
  });

  test('TC-34 status inexistente ou campo extra no corpo é recusado', async () => {
    const invalido = await mudarStatus(tokenA, conserto.id, 'Perdido');
    const extra = await request(app)
      .post(`/consertos/${conserto.id}/status`)
      .set(comToken(tokenA))
      .send({ status: 'Pronto', codigo: 'AAAAAAAA' });

    expect(invalido.status).toBe(400);
    expect(extra.status).toBe(400);
    expect((await detalhe(tokenA, conserto.id)).body.statusAtual).toBe('Recebido');
  });

  test('TC-35 repetir o status atual é recusado e não polui o histórico', async () => {
    const res = await mudarStatus(tokenA, conserto.id, 'Recebido');
    const depois = await detalhe(tokenA, conserto.id);

    expect(res.status).toBe(422);
    expect(depois.body.historico).toHaveLength(1);
  });

  test('TC-36 conserto de outra loja responde 404 e não é alterado', async () => {
    const res = await mudarStatus(tokenB, conserto.id, 'Pronto');
    const depois = await detalhe(tokenA, conserto.id);

    expect(res.status).toBe(404);
    expect(depois.body.statusAtual).toBe('Recebido');
  });

  test('TC-37 sem login a alteração é recusada', async () => {
    const res = await request(app)
      .post(`/consertos/${conserto.id}/status`)
      .send({ status: 'Pronto' });
    expect(res.status).toBe(401);
  });

  test('TC-38 voltar uma etapa é permitido, para corrigir engano', async () => {
    await mudarStatus(tokenA, conserto.id, 'Pronto');
    const res = await mudarStatus(tokenA, conserto.id, 'Em conserto');

    expect(res.status).toBe(200);
    expect(res.body.statusAtual).toBe('Em conserto');
    expect(res.body.whatsapp).toBeUndefined();
  });
});

describe('Conserto entregue (RN05)', () => {
  test('TC-39 depois de Entregue o status não muda mais', async () => {
    await mudarStatus(tokenA, conserto.id, 'Pronto');
    await mudarStatus(tokenA, conserto.id, 'Entregue');
    const res = await mudarStatus(tokenA, conserto.id, 'Em conserto');
    const depois = await detalhe(tokenA, conserto.id);

    expect(res.status).toBe(422);
    expect(depois.body.statusAtual).toBe('Entregue');
    expect(depois.body.historico.map((h) => h.status)).toEqual(['Recebido', 'Pronto', 'Entregue']);
  });
});

describe('Aviso de WhatsApp quando fica Pronto (RF08, RN06)', () => {
  test('TC-40 ao ficar Pronto, devolve a mensagem e o link do WhatsApp com o código', async () => {
    const res = await mudarStatus(tokenA, conserto.id, 'Pronto');

    expect(res.status).toBe(200);
    expect(res.body.whatsapp.mensagem).toContain('Maria');
    expect(res.body.whatsapp.mensagem).toContain('Samsung Galaxy A54');
    expect(res.body.whatsapp.mensagem).toContain(conserto.codigo);
    expect(res.body.whatsapp.mensagem).toContain('Loja A');
    expect(res.body.whatsapp.link).toMatch(/^https:\/\/wa\.me\/5583999990000\?text=/);
    expect(decodeURIComponent(res.body.whatsapp.link.split('?text=')[1])).toBe(
      res.body.whatsapp.mensagem,
    );
  });

  test('TC-59 ao reabrir um conserto Pronto, o aviso continua disponível; nos outros status, não', async () => {
    const antes = await detalhe(tokenA, conserto.id);
    await mudarStatus(tokenA, conserto.id, 'Pronto');
    const depois = await detalhe(tokenA, conserto.id);

    expect(antes.body.whatsapp).toBeUndefined();
    expect(depois.body.whatsapp.link).toMatch(/^https:\/\/wa\.me\/5583999990000\?text=/);
    expect(depois.body.whatsapp.mensagem).toContain(conserto.codigo);
  });

  test('TC-41 outros status não geram aviso', async () => {
    const res = await mudarStatus(tokenA, conserto.id, 'Em conserto');
    expect(res.body.whatsapp).toBeUndefined();
  });

  test('TC-42 telefone inválido: o status muda, mas a loja é avisada de que não há link', async () => {
    await pool.query("UPDATE cliente SET telefone = 'abc'");
    const res = await mudarStatus(tokenA, conserto.id, 'Pronto');

    expect(res.status).toBe(200);
    expect(res.body.statusAtual).toBe('Pronto');
    expect(res.body.whatsapp).toBeNull();
    expect(res.body.avisoWhatsapp).toMatch(/Telefone do cliente inválido/);
  });
});

describe('Garantias do banco e de concorrência', () => {
  test('TC-43 duas alterações simultâneas: só uma vale e o histórico fica coerente', async () => {
    const [um, dois] = await Promise.all([
      mudarStatus(tokenA, conserto.id, 'Pronto'),
      mudarStatus(tokenA, conserto.id, 'Pronto'),
    ]);
    const depois = await detalhe(tokenA, conserto.id);

    const codigos = [um.status, dois.status];
    expect(codigos.filter((c) => c === 200)).toHaveLength(1);
    expect([409, 422]).toContain(codigos.find((c) => c !== 200));
    expect(depois.body.historico.map((h) => h.status)).toEqual(['Recebido', 'Pronto']);
  });

  test('TC-44 o banco recusa apagar ou alterar registros do histórico (RN04)', async () => {
    await expect(pool.query('DELETE FROM historico_status')).rejects.toThrow(/RN04/);
    await expect(pool.query("UPDATE historico_status SET status = 'Entregue'")).rejects.toThrow(
      /RN04/,
    );
  });

  test('TC-45 o banco recusa status fora da lista', async () => {
    await expect(pool.query("UPDATE conserto SET status_atual = 'Sumido'")).rejects.toThrow();
  });
});
