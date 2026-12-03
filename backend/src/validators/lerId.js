const { ErroApp } = require('../errors');
const schemas = require('./schemas');

// Lê o :id da rota; qualquer coisa que não seja um número inteiro positivo vira 400.
function lerId(req) {
  const resultado = schemas.id.safeParse(req.params.id);
  if (!resultado.success) throw new ErroApp(400, 'Identificador inválido');
  return resultado.data;
}

module.exports = { lerId };
