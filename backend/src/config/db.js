const { Pool } = require('pg');
const config = require('./index');

const pool = new Pool({
  connectionString: config.databaseUrl,
  // Bancos hospedados costumam exigir conexão criptografada (DATABASE_SSL=true).
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined,
});

function query(texto, parametros) {
  return pool.query(texto, parametros);
}

// Executa várias consultas na mesma transação: ou todas valem, ou nenhuma.
async function emTransacao(funcao) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await funcao(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (erro) {
    await cliente.query('ROLLBACK');
    throw erro;
  } finally {
    cliente.release();
  }
}

module.exports = { pool, query, emTransacao };
