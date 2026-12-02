import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { mensagemDeErro } from '../services/erros';
import { formatarDataHora } from '../services/formatar';
import Layout from '../components/Layout';
import StatusBadge from '../components/StatusBadge';

// Página pública: o cliente informa o código e vê o andamento, sem login (RN07).
export default function Consulta() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const [digitado, setDigitado] = useState(codigo || '');
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!codigo) {
      setResultado(null);
      setErro('');
      return undefined;
    }
    let ativo = true;
    setCarregando(true);
    setErro('');
    setResultado(null);
    api
      .get(`/consultas/${encodeURIComponent(codigo)}`)
      .then(({ data }) => ativo && setResultado(data))
      .catch((e) => ativo && setErro(mensagemDeErro(e)))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [codigo]);

  function buscar(evento) {
    evento.preventDefault();
    const limpo = digitado.trim();
    if (limpo) navigate(`/consulta/${encodeURIComponent(limpo)}`);
  }

  return (
    <Layout>
      <section className="cartao estreito">
        <h1>Acompanhe seu conserto</h1>
        <form onSubmit={buscar}>
          <label>
            Código do conserto
            <input
              value={digitado}
              onChange={(e) => setDigitado(e.target.value)}
              placeholder="Ex.: K7M2QX9A"
              autoComplete="off"
            />
          </label>
          <button type="submit">Consultar</button>
        </form>

        {carregando && <p>Consultando...</p>}
        {erro && (
          <p role="alert" className="erro">
            {erro}
          </p>
        )}

        {resultado && (
          <div className="resultado">
            <p className="sub">{resultado.lojaNome}</p>
            <h2>
              {resultado.aparelho.marca} {resultado.aparelho.modelo}
            </h2>
            <StatusBadge status={resultado.statusAtual} />
            <ol className="historico">
              {resultado.historico.map((h, i) => (
                <li key={i}>
                  {h.status} · {formatarDataHora(h.dataHora)}
                </li>
              ))}
            </ol>
            <Link to="/consulta">Nova consulta</Link>
          </div>
        )}
      </section>
    </Layout>
  );
}
