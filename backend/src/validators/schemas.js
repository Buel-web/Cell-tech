const { z } = require('zod');
const { STATUS } = require('../domain/status');
const { normalizarTelefone } = require('../utils/telefone');

const OBRIGATORIO = {
  required_error: 'Campo obrigatório',
  invalid_type_error: 'Deve ser um texto',
};

function texto(min, max) {
  return z
    .string(OBRIGATORIO)
    .trim()
    .min(min, min === 1 ? 'Campo obrigatório' : `Use ao menos ${min} caracteres`)
    .max(max, `Use no máximo ${max} caracteres`);
}

const telefone = z.string(OBRIGATORIO).transform((valor, ctx) => {
  const normalizado = normalizarTelefone(valor);
  if (!normalizado) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Telefone inválido: informe o DDD e o número',
    });
    return z.NEVER;
  }
  return normalizado;
});

const login = z.object({
  email: z.string(OBRIGATORIO).trim().email('E-mail inválido').max(254),
  senha: z.string(OBRIGATORIO).min(1, 'Informe a senha').max(200),
});

const criarConserto = z
  .object({
    clienteNome: texto(2, 100),
    clienteTelefone: telefone,
    marca: texto(2, 50),
    modelo: texto(1, 80),
    defeito: texto(3, 500),
  })
  .strict();

// RF09: qualquer campo pode mudar, menos o código (campos desconhecidos são recusados).
const editarConserto = criarConserto
  .partial()
  .strict()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: 'Informe ao menos um campo para alterar',
  });

const listarConsertos = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUS).optional(),
});

const alterarStatus = z
  .object({ status: z.enum(STATUS, { errorMap: () => ({ message: 'Status inválido' }) }) })
  .strict();

const id = z.coerce.number().int().positive().max(2147483647);

module.exports = { login, criarConserto, editarConserto, listarConsertos, alterarStatus, id };
