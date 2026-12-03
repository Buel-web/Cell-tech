const { gerarCodigo, normalizarCodigo, codigoComFormatoValido } = require('../../src/utils/codigo');
const { normalizarTelefone } = require('../../src/utils/telefone');

describe('normalizarTelefone', () => {
  test.each([
    ['TU-01', '(83) 99999-0000', '5583999990000'],
    ['TU-02', '83999990000', '5583999990000'],
    ['TU-03', '+55 83 99999-0000', '5583999990000'],
    ['TU-04', '5583999990000', '5583999990000'],
    ['TU-05', '(83) 3333-4444', '558333334444'],
    ['TU-06', '(55) 99999-0000', '5555999990000'],
  ])('%s aceita %s', (_id, entrada, esperado) => {
    expect(normalizarTelefone(entrada)).toBe(esperado);
  });

  test.each([
    ['TU-07', ''],
    ['TU-08', '123'],
    ['TU-09', 'abcdefghijk'],
    ['TU-10', '(83) 89999-0000'],
    ['TU-11', '(03) 99999-0000'],
    ['TU-12', '839999900001'],
    ['TU-13', null],
    ['TU-14', undefined],
  ])('%s recusa %p', (_id, entrada) => {
    expect(normalizarTelefone(entrada)).toBeNull();
  });
});

describe('código do conserto (RN01)', () => {
  test('TU-15 tem 8 caracteres do alfabeto sem letras ambíguas', () => {
    for (let i = 0; i < 200; i += 1) {
      const codigo = gerarCodigo();
      expect(codigo).toHaveLength(8);
      expect(codigoComFormatoValido(codigo)).toBe(true);
      expect(codigo).not.toMatch(/[ILO01]/);
    }
  });

  test('TU-16 códigos gerados em sequência não se repetem', () => {
    const codigos = new Set(Array.from({ length: 1000 }, () => gerarCodigo()));
    expect(codigos.size).toBe(1000);
  });

  test('TU-17 normaliza espaços e minúsculas', () => {
    expect(normalizarCodigo('  k7m2qx9a ')).toBe('K7M2QX9A');
  });

  test('TU-18 recusa formato inválido', () => {
    expect(codigoComFormatoValido('K7M2QX9')).toBe(false);
    expect(codigoComFormatoValido('K7M2QX9AB')).toBe(false);
    expect(codigoComFormatoValido('K7M2QX90')).toBe(false);
    expect(codigoComFormatoValido("K7M2'; --")).toBe(false);
  });
});
