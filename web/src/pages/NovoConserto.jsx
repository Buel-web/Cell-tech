import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { errosPorCampo, mensagemDeErro } from '../services/erros';
import { mascararTelefone } from '../services/formatar';

const VAZIO = { clienteNome: '', clienteTelefone: '', marca: '', modelo: '', defeito: '' };

export default function NovoConserto() {
  const navigate = useNavigate();
  const [form, setForm] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  function mudar(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setErros({});
    setErroGeral('');
    setEnviando(true);
    try {
      const { data } = await api.post('/consertos', form);
      navigate(`/consertos/${data.id}`);
    } catch (e) {
      const porCampo = errosPorCampo(e);
      setErros(porCampo);
      if (Object.keys(porCampo).length === 0) setErroGeral(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  }

  const campo = (nome, rotulo, extra = {}) => (
    <label>
      {rotulo}
      <input
        value={form[nome]}
        onChange={(e) =>
          mudar(nome, extra.mascara ? extra.mascara(e.target.value) : e.target.value)
        }
        required
        {...extra.props}
      />
      {erros[nome] && <span className="erro">{erros[nome]}</span>}
    </label>
  );

  return (
    <form className="cartao" onSubmit={enviar}>
      <h1>Novo conserto</h1>
      {campo('clienteNome', 'Nome do cliente')}
      {campo('clienteTelefone', 'Telefone (WhatsApp)', {
        mascara: mascararTelefone,
        props: { inputMode: 'tel', placeholder: '(83) 99999-0000' },
      })}
      {campo('marca', 'Marca')}
      {campo('modelo', 'Modelo')}
      <label>
        Defeito relatado
        <textarea
          value={form.defeito}
          onChange={(e) => mudar('defeito', e.target.value)}
          required
          rows={3}
        />
        {erros.defeito && <span className="erro">{erros.defeito}</span>}
      </label>
      {erroGeral && (
        <p role="alert" className="erro">
          {erroGeral}
        </p>
      )}
      <div className="linha">
        <Link to="/painel">Cancelar</Link>
        <button type="submit" disabled={enviando}>
          {enviando ? 'Salvando...' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
}
