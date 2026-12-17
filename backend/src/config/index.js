require('dotenv').config({ quiet: true });

function obrigatoria(nome) {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(
      `Variável de ambiente obrigatória ausente: ${nome} (veja backend/.env.example)`,
    );
  }
  return valor;
}

// TRUST_PROXY: número de proxies na frente da API (ex.: 1 na maioria das hospedagens).
// Sem isso, o limite de tentativas enxerga o IP do proxy e não o do visitante.
function lerTrustProxy(valor) {
  if (valor === undefined || valor === '') return false;
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  const numero = Number(valor);
  if (Number.isInteger(numero) && numero >= 0) return numero;
  throw new Error('TRUST_PROXY deve ser true, false ou um número inteiro (ex.: 1).');
}

module.exports = {
  lerTrustProxy,
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3333,
  databaseUrl: obrigatoria('DATABASE_URL'),
  jwtSecret: obrigatoria('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  trustProxy: lerTrustProxy(process.env.TRUST_PROXY),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
