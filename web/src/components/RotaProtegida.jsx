import { Navigate } from 'react-router-dom';
import { lerSessao } from '../services/sessao';
import Layout from './Layout';

// RN03: sem login, a área da loja redireciona para a tela de entrada.
export default function RotaProtegida({ children }) {
  if (!lerSessao()?.token) return <Navigate to="/login" replace />;
  return <Layout area="loja">{children}</Layout>;
}
