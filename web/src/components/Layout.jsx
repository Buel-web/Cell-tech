import { Link, useNavigate } from 'react-router-dom';
import { limparSessao, lerSessao } from '../services/sessao';

export default function Layout({ children, area = 'publica' }) {
  const navigate = useNavigate();
  const sessao = lerSessao();

  function sair() {
    limparSessao();
    navigate('/login');
  }

  return (
    <div className="app">
      <header className="topo">
        <Link to={area === 'loja' ? '/painel' : '/consulta'} className="marca">
          Cell Tech
        </Link>
        <nav>
          {area === 'loja' ? (
            <>
              <span className="usuario">{sessao?.usuario?.nome}</span>
              <button type="button" className="link" onClick={sair}>
                Sair
              </button>
            </>
          ) : (
            <Link to="/login">Área da loja</Link>
          )}
        </nav>
      </header>
      <main className="conteudo">{children}</main>
    </div>
  );
}
