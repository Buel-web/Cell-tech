const { z } = require('zod');

const login = z.object({
  email: z.string().trim().email('E-mail inválido').max(254),
  senha: z.string().min(1, 'Informe a senha').max(200),
});

module.exports = { login };
