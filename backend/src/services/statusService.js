const { ErroApp } = require('../errors');
const { STATUS_PRONTO, STATUS_ENTREGUE } = require('../domain/status');
const consertoRepository = require('../repositories/consertoRepository');
const statusRepository = require('../repositories/statusRepository');
const consertoService = require('./consertoService');
const notificacaoService = require('./notificacaoService');

// RF04: altera o status. RN05: conserto Entregue está encerrado e não muda mais.
async function alterar({ lojaId, usuarioId, consertoId, statusNovo }) {
  const conserto = await consertoRepository.buscarPorId(lojaId, consertoId);
  if (!conserto) throw new ErroApp(404, 'Conserto não encontrado');

  if (conserto.statusAtual === STATUS_ENTREGUE) {
    throw new ErroApp(422, 'Conserto já entregue: o status não pode mais ser alterado');
  }
  if (conserto.statusAtual === statusNovo) {
    throw new ErroApp(422, `O conserto já está com o status "${statusNovo}"`);
  }

  const trocou = await statusRepository.trocar({
    consertoId,
    statusAnterior: conserto.statusAtual,
    statusNovo,
    usuarioId,
  });
  if (!trocou) {
    throw new ErroApp(409, 'O conserto foi alterado por outra requisição; confira e tente de novo');
  }

  const atualizado = await consertoService.obter(lojaId, consertoId);
  // RF08 e RN06: ao ficar Pronto, devolve a mensagem de WhatsApp para a loja enviar ao cliente.
  if (statusNovo === STATUS_PRONTO) {
    return { ...atualizado, ...notificacaoService.avisoParaResposta(atualizado) };
  }
  return atualizado;
}

module.exports = { alterar };
