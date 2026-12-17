const fs = require('fs');
const path = require('path');

const PASTA_PADRAO = path.join(__dirname, '..', '..', 'migrations');

// Aplica, em ordem, os arquivos .sql que ainda não foram aplicados.
async function migrar(pool, pasta = PASTA_PADRAO) {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       nome TEXT PRIMARY KEY,
       aplicada_em TIMESTAMPTZ NOT NULL DEFAULT now()
     )`,
  );

  const arquivos = fs
    .readdirSync(pasta)
    .filter((nome) => nome.endsWith('.sql'))
    .sort();
  const { rows } = await pool.query('SELECT nome FROM schema_migrations');
  const feitas = new Set(rows.map((linha) => linha.nome));
  const aplicadas = [];

  for (const arquivo of arquivos) {
    if (feitas.has(arquivo)) continue;
    const sql = fs.readFileSync(path.join(pasta, arquivo), 'utf8');
    const cliente = await pool.connect();
    try {
      await cliente.query('BEGIN');
      await cliente.query(sql);
      await cliente.query('INSERT INTO schema_migrations (nome) VALUES ($1)', [arquivo]);
      await cliente.query('COMMIT');
      aplicadas.push(arquivo);
    } catch (erro) {
      await cliente.query('ROLLBACK');
      throw erro;
    } finally {
      cliente.release();
    }
  }
  return aplicadas;
}

module.exports = { migrar };

if (require.main === module) {
  const { pool } = require('../config/db');
  migrar(pool)
    .then((aplicadas) => {
      console.log(
        aplicadas.length
          ? `Migrações aplicadas: ${aplicadas.join(', ')}`
          : 'Banco já está atualizado.',
      );
    })
    .catch((erro) => {
      console.error('Falha ao migrar o banco:', erro.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
