import { formatarTelefone, mascararTelefone } from './formatar';

describe('formatarTelefone', () => {
  it('formata celular com DDI', () => {
    expect(formatarTelefone('5583999990000')).toBe('(83) 99999-0000');
  });
  it('formata fixo', () => {
    expect(formatarTelefone('8332221111')).toBe('(83) 3222-1111');
  });
  it('mantém valor que não é telefone', () => {
    expect(formatarTelefone('abc')).toBe('abc');
  });
});

describe('mascararTelefone', () => {
  it('aplica a máscara aos poucos', () => {
    expect(mascararTelefone('8')).toBe('(8');
    expect(mascararTelefone('83999')).toBe('(83) 999');
    expect(mascararTelefone('83999990000')).toBe('(83) 99999-0000');
  });
  it('ignora letras e excesso', () => {
    expect(mascararTelefone('83a99999-0000999')).toBe('(83) 99999-0000');
  });
});
