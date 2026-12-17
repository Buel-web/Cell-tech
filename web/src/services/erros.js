const SEM_CONEXAO = 'Sem conexão com o servidor. Verifique a internet e tente de novo.';
const ERRO_GENERICO = 'Não foi possível concluir. Tente de novo.';

// Texto amigável para mostrar à pessoa quando uma chamada à API falha.
export function mensagemDeErro(erro) {
  if (!erro?.response) return SEM_CONEXAO;
  const dados = erro.response.data;
  if (dados?.erro) return dados.erro;
  return ERRO_GENERICO;
}

// Erros de validação da API, separados por campo: { clienteTelefone: 'Telefone inválido...' }.
export function errosPorCampo(erro) {
  const detalhes = erro?.response?.data?.detalhes;
  if (!Array.isArray(detalhes)) return {};
  const porCampo = {};
  for (const { campo, mensagem } of detalhes) {
    if (campo && !porCampo[campo]) porCampo[campo] = mensagem;
  }
  return porCampo;
}
