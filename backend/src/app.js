const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const config = require('./config');
const { rotaNaoEncontrada, tratarErros } = require('./middlewares/erros');
const authRoutes = require('./routes/authRoutes');
const consertoRoutes = require('./routes/consertoRoutes');
const consultaRoutes = require('./routes/consultaRoutes');

const LIMITES_PADRAO = {
  login: { windowMs: 15 * 60 * 1000, limit: 20 },
  consulta: { windowMs: 60 * 1000, limit: 60 },
};

function limitador({ windowMs, limit }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { erro: 'Muitas tentativas. Tente novamente em instantes.' },
  });
}

// Monta a aplicação sem abrir porta, para que os testes possam usá-la diretamente.
function createApp({ limites = {} } = {}) {
  const config_limites = {
    login: { ...LIMITES_PADRAO.login, ...limites.login },
    consulta: { ...LIMITES_PADRAO.consulta, ...limites.consulta },
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/saude', (_req, res) => res.json({ status: 'ok' }));

  app.use('/auth/login', limitador(config_limites.login));
  app.use('/auth', authRoutes);
  app.use('/consertos', consertoRoutes);
  app.use('/consultas', limitador(config_limites.consulta), consultaRoutes);

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}

module.exports = { createApp };
