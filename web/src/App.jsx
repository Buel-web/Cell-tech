import { Navigate, Route, Routes } from 'react-router-dom';
import RotaProtegida from './components/RotaProtegida';
import Login from './pages/Login';
import Painel from './pages/Painel';
import NovoConserto from './pages/NovoConserto';
import DetalheConserto from './pages/DetalheConserto';
import Consulta from './pages/Consulta';

export default function App() {
  const protegida = (pagina) => <RotaProtegida>{pagina}</RotaProtegida>;
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/consulta" replace />} />
      <Route path="/consulta" element={<Consulta />} />
      <Route path="/consulta/:codigo" element={<Consulta />} />
      <Route path="/login" element={<Login />} />
      <Route path="/painel" element={protegida(<Painel />)} />
      <Route path="/consertos/novo" element={protegida(<NovoConserto />)} />
      <Route path="/consertos/:id" element={protegida(<DetalheConserto />)} />
      <Route path="*" element={<Navigate to="/consulta" replace />} />
    </Routes>
  );
}
