const { lerTrustProxy } = require('../../src/config');

describe('TRUST_PROXY (implantação atrás de proxy)', () => {
  test.each([
    ['TU-23', undefined, false],
    ['TU-24', '', false],
    ['TU-25', '1', 1],
    ['TU-26', 'true', true],
    ['TU-27', 'false', false],
  ])('%s aceita %p', (_id, entrada, esperado) => {
    expect(lerTrustProxy(entrada)).toBe(esperado);
  });

  test.each([
    ['TU-28', 'abc'],
    ['TU-29', '-1'],
    ['TU-30', '1.5'],
  ])('%s recusa %p com mensagem clara', (_id, entrada) => {
    expect(() => lerTrustProxy(entrada)).toThrow(/TRUST_PROXY/);
  });
});
