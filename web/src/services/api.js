import axios from 'axios';
import { lerSessao, limparSessao } from './sessao';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3333',
  timeout: 15000,
});

// Envia o token em toda chamada feita depois do login.
api.interceptors.request.use((config) => {
  const sessao = lerSessao();
  if (sessao?.token) config.headers.Authorization = `Bearer ${sessao.token}`;
  return config;
});

// Sessão vencida: limpa os dados e volta para o login.
api.interceptors.response.use(
  (resposta) => resposta,
  (erro) => {
    const rota = erro.config?.url || '';
    if (erro.response?.status === 401 && !rota.startsWith('/auth/') && lerSessao()) {
      limparSessao();
      window.location.assign('/login');
    }
    return Promise.reject(erro);
  },
);
