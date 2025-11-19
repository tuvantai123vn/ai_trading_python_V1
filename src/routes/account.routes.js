const express = require('express');
const router = express.Router();
const AccountController = require('../controllers/account.controller');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', AccountController.getAccounts);
router.post('/demo/init', AccountController.initDemoAccount);
router.post('/live/connect', AccountController.connectLiveAccount);
router.patch('/:id/activate', AccountController.activateAccount);
router.patch('/:id/deactivate', AccountController.deactivateAccount);

module.exports = router;

