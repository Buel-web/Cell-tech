const consultaService = require('../services/consultaService');

async function consultar(req, res) {
  res.json(await consultaService.consultar(req.params.codigo));
}

module.exports = { consultar };
