const { query } = require('../config/db');

function paraObjeto(linha) {
  return {
    id: linha.id,
    lojaId: linha.loja_id,
    nome: linha.nome,
    email: linha.email,
    senhaHash: linha.senha_hash,
    papel: linha.papel,
  };
}

async function buscarPorEmail(email) {
  const { rows } = await query('SELECT * FROM usuario_loja WHERE email = $1', [email]);
  return rows[0] ? paraObjeto(rows[0]) : null;
}

async function criar({ lojaId, nome, email, senhaHash, papel }) {
  const { rows } = await query(
    `INSERT INTO usuario_loja (loja_id, nome, email, senha_hash, papel)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [lojaId, nome, email.toLowerCase(), senhaHash, papel],
  );
  return paraObjeto(rows[0]);
}

module.exports = { buscarPorEmail, criar };
