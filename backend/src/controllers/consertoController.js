const schemas = require('../validators/schemas');
const { lerId } = require('../validators/lerId');
const consertoService = require('../services/consertoService');
const statusService = require('../services/statusService');
const notificacaoService = require('../services/notificacaoService');
const { STATUS_PRONTO } = require('../domain/status');

async function criar(req, res) {
  const dados = schemas.criarConserto.parse(req.body);
  const conserto = await consertoService.criar({
    lojaId: req.usuario.lojaId,
    usuarioId: req.usuario.id,
    ...dados,
  });
  res.status(201).json(conserto);
}

async function listar(req, res) {
  const filtros = schemas.listarConsertos.parse(req.query);
  const consertos = await consertoService.listar(req.usuario.lojaId, filtros);
  res.json({ consertos });
}

// Conserto Pronto também traz o aviso de WhatsApp, para a loja poder enviá-lo ao reabrir a tela.
async function obter(req, res) {
  const conserto = await consertoService.obter(req.usuario.lojaId, lerId(req));
  if (conserto.statusAtual === STATUS_PRONTO) {
    return res.json({ ...conserto, ...notificacaoService.avisoParaResposta(conserto) });
  }
  return res.json(conserto);
}

async function editar(req, res) {
  const dados = schemas.editarConserto.parse(req.body);
  res.json(await consertoService.editar(req.usuario.lojaId, lerId(req), dados));
}

async function alterarStatus(req, res) {
  const { status } = schemas.alterarStatus.parse(req.body);
  const resultado = await statusService.alterar({
    lojaId: req.usuario.lojaId,
    usuarioId: req.usuario.id,
    consertoId: lerId(req),
    statusNovo: status,
  });
  res.json(resultado);
}

module.exports = { criar, listar, obter, editar, alterarStatus };
