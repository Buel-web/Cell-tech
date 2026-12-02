// Variáveis usadas por todos os testes. O banco de teste é separado do de desenvolvimento.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || 'postgresql://celltech:celltech@localhost:5432/celltech_test';
process.env.JWT_SECRET = 'segredo-somente-para-testes';
