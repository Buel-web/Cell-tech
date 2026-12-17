import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { mensagemDeErro } from '../services/erros';
import { STATUS, formatarDataHora, formatarTelefone } from '../services/formatar';
import StatusBadge from '../components/StatusBadge';

export default function DetalheConserto() {
  const { id } = useParams();
  const [conserto, setConserto] = useState(null);
  const [novoStatus, setNovoStatus] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const { data } = await api.get(`/consertos/${id}`);
      setConserto(data);
      setErro('');
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function alterarStatus(evento) {
    evento.preventDefault();
    if (!novoStatus) return;
    setSalvando(true);
    setErro('');
    try {
      await api.post(`/consertos/${id}/status`, { status: novoStatus });
      setNovoStatus('');
      await carregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setSalvando(false);
    }
  }

  if (!conserto) {
    return (
      <>
        {erro ? (
          <p role="alert" className="erro">
            {erro}
          </p>
        ) : (
          <p>Carregando...</p>
        )}
        <Link to="/painel">Voltar</Link>
      </>
    );
  }

  const entregue = conserto.statusAtual === 'Entregue';
  const opcoes = STATUS.filter((s) => s !== conserto.statusAtual);

  return (
    <section className="cartao">
      <Link to="/painel">← Voltar</Link>
      <div className="linha">
        <h1>{conserto.codigo}</h1>
        <StatusBadge status={conserto.statusAtual} />
      </div>
      <p>
        {conserto.marca} {conserto.modelo}
      </p>
      <p className="sub">
        {conserto.cliente.nome} · {formatarTelefone(conserto.cliente.telefone)}
      </p>
      <p>
        <strong>Defeito:</strong> {conserto.defeito}
      </p>

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      {conserto.whatsapp && (
        <a
          className="botao whatsapp"
          href={conserto.whatsapp.link}
          target="_blank"
          rel="noreferrer"
        >
          Avisar cliente no WhatsApp
        </a>
      )}
      {conserto.avisoWhatsapp && <p className="erro">{conserto.avisoWhatsapp}</p>}

      {entregue ? (
        <p>Conserto entregue: o status não pode mais ser alterado.</p>
      ) : (
        <form className="linha" onSubmit={alterarStatus}>
          <select
            aria-label="Novo status"
            value={novoStatus}
            onChange={(e) => setNovoStatus(e.target.value)}
          >
            <option value="">Alterar status para...</option>
            {opcoes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="submit" disabled={!novoStatus || salvando}>
            {salvando ? 'Salvando...' : 'Atualizar'}
          </button>
        </form>
      )}

      <h2>Histórico</h2>
      <ol className="historico">
        {conserto.historico.map((h, i) => (
          <li key={i}>
            <StatusBadge status={h.status} /> {formatarDataHora(h.dataHora)} · {h.registradoPor}
          </li>
        ))}
      </ol>
    </section>
  );
}
