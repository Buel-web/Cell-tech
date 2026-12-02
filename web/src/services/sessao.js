const CHAVE = 'celltech.sessao';

// O navegador pode bloquear o armazenamento (modo privado, por exemplo); nesse caso a sessão
// simplesmente não é guardada e a pessoa precisa entrar de novo.
export function salvarSessao({ token, usuario }) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ token, usuario }));
  } catch {
    /* sem armazenamento disponível */
  }
}

export function lerSessao() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function limparSessao() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento disponível */
  }
}
