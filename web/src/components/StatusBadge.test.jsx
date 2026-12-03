import { render, screen } from '@testing-library/react';
import StatusBadge from './StatusBadge';

describe('StatusBadge', () => {
  it('TW-01 mostra o nome do status', () => {
    render(<StatusBadge status="Em conserto" />);
    expect(screen.getByText('Em conserto')).toHaveClass('badge-conserto');
  });

  it('TW-02 usa o estilo de Pronto', () => {
    render(<StatusBadge status="Pronto" />);
    expect(screen.getByText('Pronto')).toHaveClass('badge-pronto');
  });
});
