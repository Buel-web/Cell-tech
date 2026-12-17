const {
  montarMensagemPronto,
  prepararAvisoDePronto,
} = require('../../src/services/notificacaoService');

const CONSERTO = {
  codigo: 'K7M2QX9A',
  marca: 'Samsung',
  modelo: 'Galaxy A54',
  lojaNome: 'Cell Tech',
  cliente: { nome: '  Maria da Silva ', telefone: '5583999990000' },
};

describe('mensagem de conserto pronto (RN06)', () => {
  test('TU-19 usa o primeiro nome, o aparelho, a loja e o código', () => {
    const mensagem = montarMensagemPronto({
      clienteNome: CONSERTO.cliente.nome,
      marca: CONSERTO.marca,
      modelo: CONSERTO.modelo,
      codigo: CONSERTO.codigo,
      lojaNome: CONSERTO.lojaNome,
    });

    expect(mensagem).toBe(
      'Olá, Maria! O seu Samsung Galaxy A54 está pronto para retirada na Cell Tech. Código do conserto: K7M2QX9A.',
    );
  });

  test('TU-20 o link do WhatsApp codifica a mensagem e usa o telefone com DDI', () => {
    const aviso = prepararAvisoDePronto(CONSERTO);

    expect(aviso.link.startsWith('https://wa.me/5583999990000?text=')).toBe(true);
    expect(aviso.link).not.toContain(' ');
    expect(decodeURIComponent(aviso.link.split('?text=')[1])).toBe(aviso.mensagem);
  });

  test('TU-21 sem telefone válido não há aviso', () => {
    const semTelefone = { ...CONSERTO, cliente: { nome: 'Maria', telefone: 'abc' } };
    expect(prepararAvisoDePronto(semTelefone)).toBeNull();
  });

  test('TU-22 caracteres especiais no nome não quebram o link', () => {
    const aviso = prepararAvisoDePronto({
      ...CONSERTO,
      cliente: { nome: 'Zé & Cia?#', telefone: '5583999990000' },
    });
    expect(aviso.link.split('?text=')).toHaveLength(2);
    expect(aviso.link).not.toMatch(/&Cia/);
  });
});
