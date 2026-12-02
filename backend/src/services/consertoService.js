const { ErroApp } = require('../errors');
const codigoUtil = require('../utils/codigo');
const consertoRepository = require('../repositories/consertoRepository');

const TENTATIVAS_DE_CODIGO = 5;

function codigoJaExiste(erro) {
  return erro.code === '23505' && erro.constraint === 'conserto_codigo_key';
}

async function obter(lojaId, id) {
  const conserto = await consertoRepository.buscarPorId(lojaId, id);
  if (!conserto) throw new ErroApp(404, 'Conserto não encontrado');
  const historico = await consertoRepository.listarHistorico(id);
  return { ...conserto, historico };
}

// RF02 e RF03: cadastra o conserto com um código único; se o código sortear repetido, tenta outro.
async function criar({ lojaId, usuarioId, ...dados }) {
  for (let tentativa = 1; tentativa <= TENTATIVAS_DE_CODIGO; tentativa += 1) {
    try {
      const id = await consertoRepository.criar({
        lojaId,
        usuarioId,
        ...dados,
        codigo: codigoUtil.gerarCodigo(),
      });
      return obter(lojaId, id);
    } catch (erro) {
      if (!codigoJaExiste(erro) || tentativa === TENTATIVAS_DE_CODIGO) throw erro;
    }
  }
  throw new Error('Não foi possível gerar um código único');
}

function listar(lojaId, filtros) {
  return consertoRepository.listar({ lojaId, ...filtros });
}

// RF09: altera os dados; o código nunca muda (o schema recusa esse campo).
async function editar(lojaId, id, dados) {
  const encontrou = await consertoRepository.atualizarDados(lojaId, id, dados);
  if (!encontrou) throw new ErroApp(404, 'Conserto não encontrado');
  return obter(lojaId, id);
}

module.exports = { criar, listar, obter, editar };
