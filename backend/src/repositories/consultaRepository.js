const { query } = require('../config/db');

// RN07: a consulta pública lê só o necessário para o cliente: nada de nome, telefone ou ids.
async function buscarPorCodigo(codigo) {
  const { rows } = await query(
    `SELECT c.id, c.codigo, c.marca, c.modelo, c.status_atual, c.atualizado_em, l.nome AS loja_nome
       FROM conserto c
       JOIN loja l ON l.id = c.loja_id
      WHERE c.codigo = $1`,
    [codigo],
  );
  if (!rows[0]) return null;

  const historico = await query(
    'SELECT status, data_hora FROM historico_status WHERE conserto_id = $1 ORDER BY data_hora, id',
    [rows[0].id],
  );

  return {
    codigo: rows[0].codigo,
    aparelho: { marca: rows[0].marca, modelo: rows[0].modelo },
    lojaNome: rows[0].loja_nome,
    statusAtual: rows[0].status_atual,
    atualizadoEm: rows[0].atualizado_em,
    historico: historico.rows.map((linha) => ({ status: linha.status, dataHora: linha.data_hora })),
  };
}

module.exports = { buscarPorCodigo };
