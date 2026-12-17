const { ErroApp } = require('../errors');
const { normalizarCodigo, codigoComFormatoValido } = require('../utils/codigo');
const consultaRepository = require('../repositories/consultaRepository');

const NAO_ENCONTRADO = 'Código não encontrado';

// RF06: o cliente informa o código e vê o andamento. Código fora do formato nem chega ao banco,
// e a resposta é igual à de um código que não existe (não dá pistas a quem tenta adivinhar).
async function consultar(codigoInformado) {
  const codigo = normalizarCodigo(codigoInformado);
  if (!codigoComFormatoValido(codigo)) throw new ErroApp(404, NAO_ENCONTRADO);

  const conserto = await consultaRepository.buscarPorCodigo(codigo);
  if (!conserto) throw new ErroApp(404, NAO_ENCONTRADO);
  return conserto;
}

module.exports = { consultar };
