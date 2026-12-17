const jwt = require('jsonwebtoken');
const config = require('../config');
const { ErroApp } = require('../errors');

// Exige o cabeçalho "Authorization: Bearer <token>" e guarda o usuário em req.usuario.
function autenticar(req, _res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return next(new ErroApp(401, 'Acesso negado: faça login'));
  }
  try {
    const dados = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.usuario = { id: Number(dados.sub), lojaId: dados.lojaId, papel: dados.papel };
    return next();
  } catch {
    return next(new ErroApp(401, 'Sessão inválida ou expirada'));
  }
}

module.exports = { autenticar };
