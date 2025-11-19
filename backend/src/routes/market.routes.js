const express = require('express');
const router = express.Router();
const MarketController = require('../controllers/market.controller');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/symbols', MarketController.getSymbols);
router.get('/klines', MarketController.getKlines);
router.get('/ticker', MarketController.getTicker);

module.exports = router;

