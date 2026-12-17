const { Router } = require('express');
const authController = require('../controllers/authController');
const { rotaAssincrona } = require('../middlewares/rotaAssincrona');

const router = Router();

router.post('/login', rotaAssincrona(authController.login));

module.exports = router;
