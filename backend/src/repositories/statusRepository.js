const { emTransacao } = require('../config/db');

// Troca o status e registra no histórico na mesma transação (RF04, RF07, RN04).
// A troca só vale se o status ainda for o que o serviço leu; se outra requisição mudou antes,
// devolve false e nada é gravado (evita regras furadas por requisições simultâneas).
function trocar({ consertoId, statusAnterior, statusNovo, usuarioId }) {
  return emTransacao(async (db) => {
    const atualizacao = await db.query(
      `UPDATE conserto SET status_atual = $1, atualizado_em = now()
        WHERE id = $2 AND status_atual = $3`,
      [statusNovo, consertoId, statusAnterior],
    );
    if (atualizacao.rowCount === 0) return false;

    await db.query(
      'INSERT INTO historico_status (conserto_id, status, usuario_id) VALUES ($1, $2, $3)',
      [consertoId, statusNovo, usuarioId],
    );
    return true;
  });
}

module.exports = { trocar };
