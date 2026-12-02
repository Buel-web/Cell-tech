const { normalizarTelefone } = require('../utils/telefone');

// RN06: mensagem pronta com o código do conserto e o aviso de que o aparelho pode ser retirado.
function montarMensagemPronto({ clienteNome, marca, modelo, codigo, lojaNome }) {
  const primeiroNome = clienteNome.trim().split(/\s+/)[0];
  return (
    `Olá, ${primeiroNome}! O seu ${marca} ${modelo} está pronto para retirada na ${lojaNome}. ` +
    `Código do conserto: ${codigo}.`
  );
}

// Devolve { mensagem, link } ou null quando o telefone não é válido (a loja é avisada na resposta).
function prepararAvisoDePronto(conserto) {
  const telefone = normalizarTelefone(conserto.cliente.telefone);
  if (!telefone) return null;

  const mensagem = montarMensagemPronto({
    clienteNome: conserto.cliente.nome,
    marca: conserto.marca,
    modelo: conserto.modelo,
    codigo: conserto.codigo,
    lojaNome: conserto.lojaNome,
  });
  return { mensagem, link: `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}` };
}

// Campos que a resposta da API acrescenta quando o conserto está Pronto.
function avisoParaResposta(conserto) {
  const aviso = prepararAvisoDePronto(conserto);
  if (aviso) return { whatsapp: aviso };
  return {
    whatsapp: null,
    avisoWhatsapp: 'Telefone do cliente inválido: corrija o telefone para enviar o aviso',
  };
}

module.exports = { montarMensagemPronto, prepararAvisoDePronto, avisoParaResposta };
