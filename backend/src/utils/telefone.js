// Devolve o telefone só com dígitos e com o código do país (55), ou null se for inválido.
// Aceita "(83) 99999-0000", "83999990000", "+55 83 99999-0000" etc.
function normalizarTelefone(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '');
  const nacional = digitos.length >= 12 && digitos.startsWith('55') ? digitos.slice(2) : digitos;

  if (nacional.length !== 10 && nacional.length !== 11) return null;
  const ddd = Number(nacional.slice(0, 2));
  if (ddd < 11) return null;
  // Celular (11 dígitos) sempre começa com 9 depois do DDD.
  if (nacional.length === 11 && nacional[2] !== '9') return null;

  return `55${nacional}`;
}

module.exports = { normalizarTelefone };
