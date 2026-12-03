// Express 4 não captura erros de funções async sozinho; este envoltório repassa o erro ao tratador.
function rotaAssincrona(funcao) {
  return (req, res, next) => Promise.resolve(funcao(req, res, next)).catch(next);
}

module.exports = { rotaAssincrona };
