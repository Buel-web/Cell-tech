const { query, emTransacao } = require('../config/db');
const { STATUS_INICIAL } = require('../domain/status');

const COLUNAS_CONSERTO = { marca: 'marca', modelo: 'modelo', defeito: 'defeito' };
const COLUNAS_CLIENTE = { clienteNome: 'nome', clienteTelefone: 'telefone' };
const LIMITE_LISTAGEM = 200;

function paraConserto(linha) {
  return {
    id: linha.id,
    codigo: linha.codigo,
    marca: linha.marca,
    modelo: linha.modelo,
    defeito: linha.defeito,
    statusAtual: linha.status_atual,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
    cliente: { nome: linha.cliente_nome, telefone: linha.cliente_telefone },
    lojaNome: linha.loja_nome,
  };
}

// Cadastra cliente, conserto e o primeiro registro do histórico na mesma transação.
function criar({
  lojaId,
  usuarioId,
  clienteNome,
  clienteTelefone,
  marca,
  modelo,
  defeito,
  codigo,
}) {
  return emTransacao(async (db) => {
    const cliente = await db.query(
      'INSERT INTO cliente (loja_id, nome, telefone) VALUES ($1, $2, $3) RETURNING id',
      [lojaId, clienteNome, clienteTelefone],
    );
    const conserto = await db.query(
      `INSERT INTO conserto (codigo, loja_id, cliente_id, marca, modelo, defeito, status_atual)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [codigo, lojaId, cliente.rows[0].id, marca, modelo, defeito, STATUS_INICIAL],
    );
    await db.query(
      'INSERT INTO historico_status (conserto_id, status, usuario_id) VALUES ($1, $2, $3)',
      [conserto.rows[0].id, STATUS_INICIAL, usuarioId],
    );
    return conserto.rows[0].id;
  });
}

// RN08: toda busca da loja filtra pelo loja_id.
async function buscarPorId(lojaId, id) {
  const { rows } = await query(
    `SELECT c.*, cl.nome AS cliente_nome, cl.telefone AS cliente_telefone, l.nome AS loja_nome
       FROM conserto c
       JOIN cliente cl ON cl.id = c.cliente_id
       JOIN loja l ON l.id = c.loja_id
      WHERE c.id = $1 AND c.loja_id = $2`,
    [id, lojaId],
  );
  return rows[0] ? paraConserto(rows[0]) : null;
}

async function listarHistorico(consertoId) {
  const { rows } = await query(
    `SELECT h.status, h.data_hora, u.nome AS registrado_por
       FROM historico_status h
       JOIN usuario_loja u ON u.id = h.usuario_id
      WHERE h.conserto_id = $1
      ORDER BY h.data_hora, h.id`,
    [consertoId],
  );
  return rows.map((linha) => ({
    status: linha.status,
    dataHora: linha.data_hora,
    registradoPor: linha.registrado_por,
  }));
}

// Os caracteres % e _ são curingas do LIKE; aqui eles valem como texto comum.
function escaparCuringas(texto) {
  return texto.replace(/[\\%_]/g, '\\$&');
}

async function listar({ lojaId, q, status }) {
  const valores = [lojaId];
  const filtros = ['c.loja_id = $1'];

  if (status) {
    valores.push(status);
    filtros.push(`c.status_atual = $${valores.length}`);
  }
  if (q) {
    valores.push(`%${escaparCuringas(q)}%`);
    filtros.push(`(c.codigo ILIKE $${valores.length} OR cl.nome ILIKE $${valores.length})`);
  }

  const { rows } = await query(
    `SELECT c.*, cl.nome AS cliente_nome, cl.telefone AS cliente_telefone
       FROM conserto c
       JOIN cliente cl ON cl.id = c.cliente_id
      WHERE ${filtros.join(' AND ')}
      ORDER BY c.criado_em DESC, c.id DESC
      LIMIT ${LIMITE_LISTAGEM}`,
    valores,
  );
  return rows.map(paraConserto);
}

// Monta "coluna = $n" só com colunas da lista fixa, nunca com nomes vindos do usuário.
function montarAtribuicoes(dados, mapaColunas, valores) {
  const atribuicoes = [];
  for (const [campo, coluna] of Object.entries(mapaColunas)) {
    if (dados[campo] !== undefined) {
      valores.push(dados[campo]);
      atribuicoes.push(`${coluna} = $${valores.length}`);
    }
  }
  return atribuicoes;
}

// Devolve false quando o conserto não existe na loja.
function atualizarDados(lojaId, id, dados) {
  return emTransacao(async (db) => {
    const { rows } = await db.query(
      'SELECT cliente_id FROM conserto WHERE id = $1 AND loja_id = $2 FOR UPDATE',
      [id, lojaId],
    );
    if (!rows[0]) return false;

    const valoresConserto = [id];
    const atribuicoesConserto = montarAtribuicoes(dados, COLUNAS_CONSERTO, valoresConserto);
    atribuicoesConserto.push('atualizado_em = now()');
    await db.query(
      `UPDATE conserto SET ${atribuicoesConserto.join(', ')} WHERE id = $1`,
      valoresConserto,
    );

    const valoresCliente = [rows[0].cliente_id];
    const atribuicoesCliente = montarAtribuicoes(dados, COLUNAS_CLIENTE, valoresCliente);
    if (atribuicoesCliente.length > 0) {
      await db.query(
        `UPDATE cliente SET ${atribuicoesCliente.join(', ')} WHERE id = $1`,
        valoresCliente,
      );
    }
    return true;
  });
}

module.exports = { criar, buscarPorId, listarHistorico, listar, atualizarDados };
