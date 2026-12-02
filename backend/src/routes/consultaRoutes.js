const { Router } = require('express');
const consultaController = require('../controllers/consultaController');
const { rotaAssincrona } = require('../middlewares/rotaAssincrona');

const router = Router();

// Rota pública: o cliente não faz login.
router.get('/:codigo', rotaAssincrona(consultaController.consultar));

module.exports = router;
