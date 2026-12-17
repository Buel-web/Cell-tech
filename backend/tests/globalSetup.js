// Antes de todos os testes: garante que o banco de teste está com as tabelas criadas.
require('./testEnv');

module.exports = async () => {
  const { pool } = require('../src/config/db');
  const { migrar } = require('../src/db/migrate');
  await migrar(pool);
  await pool.end();
};
