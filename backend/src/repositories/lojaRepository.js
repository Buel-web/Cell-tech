const { query } = require('../config/db');

function paraObjeto(linha) {
  return { id: linha.id, nome: linha.nome, criadoEm: linha.criado_em };
}

async function criar({ nome }) {
  const { rows } = await query('INSERT INTO loja (nome) VALUES ($1) RETURNING *', [nome]);
  return paraObjeto(rows[0]);
}

async function buscarPorNome(nome) {
  const { rows } = await query('SELECT * FROM loja WHERE nome = $1 ORDER BY id LIMIT 1', [nome]);
  return rows[0] ? paraObjeto(rows[0]) : null;
}

module.exports = { criar, buscarPorNome };
