const { Router } = require('express');
const consertoController = require('../controllers/consertoController');
const { autenticar } = require('../middlewares/autenticar');
const { rotaAssincrona } = require('../middlewares/rotaAssincrona');

const router = Router();

// Todas as rotas de consertos são da área da loja e exigem login (RN03).
router.use(autenticar);

router.post('/', rotaAssincrona(consertoController.criar));
router.get('/', rotaAssincrona(consertoController.listar));
router.get('/:id', rotaAssincrona(consertoController.obter));
router.patch('/:id', rotaAssincrona(consertoController.editar));
router.post('/:id/status', rotaAssincrona(consertoController.alterarStatus));

module.exports = router;
