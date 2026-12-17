const config = require('./config');
const { pool } = require('./config/db');
const { createApp } = require('./app');

const servidor = createApp().listen(config.port, () => {
  console.log(`API do Cell Tech ouvindo na porta ${config.port}`);
});

function encerrar() {
  servidor.close(() => pool.end().then(() => process.exit(0)));
}

process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
