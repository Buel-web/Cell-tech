const bcrypt = require('bcryptjs');
const request = require('supertest');
const { pool } = require('../src/config/db');
const lojaRepository = require('../src/repositories/lojaRepository');
const usuarioRepository = require('../src/repositories/usuarioRepository');

const SENHA_PADRAO = 'senha-forte-123';

async function limparBanco() {
  if (!/_test\b/.test(process.env.DATABASE_URL)) {
    throw new Error('limparBanco só pode rodar no banco de teste (nome terminado em _test).');
  }
  await pool.query(
    'TRUNCATE historico_status, conserto, cliente, usuario_loja, loja RESTART IDENTITY CASCADE',
  );
}

async function criarLoja(nome = 'Loja Teste') {
  return lojaRepository.criar({ nome });
}

async function criarUsuario({
  lojaId,
  email = 'dono@loja.com',
  senha = SENHA_PADRAO,
  papel = 'dono',
  nome = 'Usuário Teste',
}) {
  // custo 4 deixa os testes rápidos; o sistema real usa custo 10
  const senhaHash = await bcrypt.hash(senha, 4);
  return usuarioRepository.criar({ lojaId, nome, email, senhaHash, papel });
}

async function entrar(app, email = 'dono@loja.com', senha = SENHA_PADRAO) {
  const resposta = await request(app).post('/auth/login').send({ email, senha });
  return resposta.body.token;
}

module.exports = { pool, limparBanco, criarLoja, criarUsuario, entrar, SENHA_PADRAO };
