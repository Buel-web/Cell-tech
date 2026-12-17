const { ZodError } = require('zod');
const { ErroApp } = require('../errors');

function rotaNaoEncontrada(_req, res) {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

// Último middleware: transforma qualquer erro em uma resposta JSON sem vazar detalhes internos.
function tratarErros(erro, _req, res, _next) {
  if (erro instanceof ErroApp) {
    const corpo = { erro: erro.message };
    if (erro.detalhes) corpo.detalhes = erro.detalhes;
    return res.status(erro.status).json(corpo);
  }
  if (erro instanceof ZodError) {
    return res.status(400).json({
      erro: 'Dados inválidos',
      detalhes: erro.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message })),
    });
  }
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido' });
  }
  if (erro.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Corpo da requisição grande demais' });
  }
  if (process.env.NODE_ENV !== 'test') console.error(erro);
  return res.status(500).json({ erro: 'Erro interno do servidor' });
}

module.exports = { rotaNaoEncontrada, tratarErros };
