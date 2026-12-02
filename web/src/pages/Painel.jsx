import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { mensagemDeErro } from '../services/erros';
import { STATUS, formatarTelefone } from '../services/formatar';
import StatusBadge from '../components/StatusBadge';

export default function Painel() {
  const [consertos, setConsertos] = useState([]);
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    // Pequeno atraso para não consultar a API a cada tecla digitada.
    const espera = setTimeout(async () => {
      setCarregando(true);
      setErro('');
      try {
        const params = {};
        if (busca.trim()) params.q = busca.trim();
        if (status) params.status = status;
        const { data } = await api.get('/consertos', { params });
        if (ativo) setConsertos(data.consertos);
      } catch (e) {
        if (ativo) setErro(mensagemDeErro(e));
      } finally {
        if (ativo) setCarregando(false);
      }
    }, 300);
    return () => {
      ativo = false;
      clearTimeout(espera);
    };
  }, [busca, status]);

  return (
    <section>
      <div className="linha">
        <h1>Consertos</h1>
        <Link to="/consertos/novo" className="botao">
          Novo conserto
        </Link>
      </div>
      <div className="filtros">
        <input
          type="search"
          placeholder="Buscar por código ou nome do cliente"
          aria-label="Buscar"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <select
          aria-label="Filtrar por status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">Todos os status</option>
          {STATUS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
      {carregando && <p>Carregando...</p>}
      {!carregando && !erro && consertos.length === 0 && <p>Nenhum conserto encontrado.</p>}
      <ul className="lista">
        {consertos.map((c) => (
          <li key={c.id}>
            <Link to={`/consertos/${c.id}`} className="item">
              <div>
                <strong>{c.codigo}</strong> · {c.marca} {c.modelo}
                <div className="sub">
                  {c.cliente.nome} · {formatarTelefone(c.cliente.telefone)}
                </div>
              </div>
              <StatusBadge status={c.statusAtual} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
