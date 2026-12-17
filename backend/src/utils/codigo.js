const crypto = require('crypto');

// Sem as letras I, L, O e os números 0 e 1, que se confundem ao ler ou digitar.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TAMANHO = 8;
const FORMATO = /^[A-HJKMNP-Z2-9]{8}$/;

// RN01: código aleatório (não sequencial), para ninguém adivinhar o código de outro cliente.
function gerarCodigo() {
  let codigo = '';
  for (let i = 0; i < TAMANHO; i += 1) {
    codigo += ALFABETO[crypto.randomInt(ALFABETO.length)];
  }
  return codigo;
}

function normalizarCodigo(valor) {
  return String(valor ?? '')
    .trim()
    .toUpperCase();
}

function codigoComFormatoValido(codigo) {
  return FORMATO.test(codigo);
}

module.exports = { gerarCodigo, normalizarCodigo, codigoComFormatoValido };
