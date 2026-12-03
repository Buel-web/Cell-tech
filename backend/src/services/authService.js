const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { ErroApp } = require('../errors');
const usuarioRepository = require('../repositories/usuarioRepository');

// Usado quando o e-mail não existe, para o tempo de resposta não revelar se a conta existe.
const HASH_FALSO = bcrypt.hashSync('senha-que-nao-pertence-a-ninguem', 10);

async function entrar({ email, senha }) {
  const usuario = await usuarioRepository.buscarPorEmail(email.toLowerCase());
  const senhaConfere = await bcrypt.compare(senha, usuario ? usuario.senhaHash : HASH_FALSO);

  if (!usuario || !senhaConfere) {
    throw new ErroApp(401, 'E-mail ou senha incorretos');
  }

  const token = jwt.sign({ lojaId: usuario.lojaId, papel: usuario.papel }, config.jwtSecret, {
    subject: String(usuario.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });

  return {
    token,
    usuario: { id: usuario.id, nome: usuario.nome, papel: usuario.papel, lojaId: usuario.lojaId },
  };
}

module.exports = { entrar };
