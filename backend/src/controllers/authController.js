const schemas = require('../validators/schemas');
const authService = require('../services/authService');

async function login(req, res) {
  const dados = schemas.login.parse(req.body);
  const resultado = await authService.entrar(dados);
  res.json(resultado);
}

module.exports = { login };
