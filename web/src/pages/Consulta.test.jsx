import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import App from '../App';
import { api } from '../services/api';

vi.mock('../services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

function abrir(rota) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <App />
    </MemoryRouter>,
  );
}

describe('Consulta pública', () => {
  beforeEach(() => vi.clearAllMocks());

  it('TW-08 mostra o andamento do conserto ao consultar o código', async () => {
    api.get.mockResolvedValue({
      data: {
        codigo: 'K7M2QX9A',
        aparelho: { marca: 'Samsung', modelo: 'A15' },
        lojaNome: 'Loja Teste',
        statusAtual: 'Pronto',
        atualizadoEm: '2026-12-02T10:00:00Z',
        historico: [{ status: 'Recebido', dataHora: '2026-12-01T10:00:00Z' }],
      },
    });
    abrir('/consulta');
    await userEvent.type(screen.getByLabelText(/código do conserto/i), 'k7m2qx9a');
    await userEvent.click(screen.getByRole('button', { name: 'Consultar' }));

    expect(await screen.findByText('Samsung A15')).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith('/consultas/k7m2qx9a');
    expect(screen.getAllByText('Pronto').length).toBeGreaterThan(0);
  });

  it('TW-09 mostra erro quando o código não existe', async () => {
    api.get.mockRejectedValue({
      response: { status: 404, data: { erro: 'Código não encontrado' } },
    });
    abrir('/consulta/ZZZZZZZZ');
    expect(await screen.findByRole('alert')).toHaveTextContent('Código não encontrado');
  });

  it('TW-10 mostra aviso de falta de conexão', async () => {
    api.get.mockRejectedValue(new Error('Network Error'));
    abrir('/consulta/ABCDEFGH');
    expect(await screen.findByRole('alert')).toHaveTextContent(/sem conexão/i);
  });
});
