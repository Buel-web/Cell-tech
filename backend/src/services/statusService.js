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
  const resposta = { ...atualizado };

  // RF08 e RN06: ao ficar Pronto, devolve a mensagem de WhatsApp para a loja enviar ao cliente.
  if (statusNovo === STATUS_PRONTO) {
    const aviso = notificacaoService.prepararAvisoDePronto(atualizado);
    resposta.whatsapp = aviso;
    if (!aviso) {
      resposta.avisoWhatsapp =
        'Telefone do cliente inválido: corrija o telefone para enviar o aviso';
    }
  }
  return resposta;
}

module.exports = { alterar };
