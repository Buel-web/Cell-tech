const schemas = require('../validators/schemas');
const { lerId } = require('../validators/lerId');
const consertoService = require('../services/consertoService');
const statusService = require('../services/statusService');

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

async function obter(req, res) {
  res.json(await consertoService.obter(req.usuario.lojaId, lerId(req)));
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
