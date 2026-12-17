require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const lojaRepository = require('../repositories/lojaRepository');
const usuarioRepository = require('../repositories/usuarioRepository');

// Cria a loja e o usuário "dono" iniciais, se ainda não existirem.
async function popular() {
  const senha = process.env.SEED_PASSWORD;
  if (!senha || senha.length < 8) {
    throw new Error('Defina SEED_PASSWORD no .env com pelo menos 8 caracteres.');
  }
  const email = (process.env.SEED_EMAIL || 'dono@celltech.local').toLowerCase();
  const nomeLoja = process.env.SEED_LOJA_NOME || 'Cell Tech';

  if (await usuarioRepository.buscarPorEmail(email)) {
    console.log(`Usuário ${email} já existe; nada foi alterado.`);
    return;
  }

  const loja =
    (await lojaRepository.buscarPorNome(nomeLoja)) ||
    (await lojaRepository.criar({ nome: nomeLoja }));
  await usuarioRepository.criar({
    lojaId: loja.id,
    nome: process.env.SEED_NOME || 'Dono da loja',
    email,
    senhaHash: await bcrypt.hash(senha, 10),
    papel: 'dono',
  });
  console.log(`Loja "${loja.nome}" e usuário ${email} criados.`);
}

popular()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
