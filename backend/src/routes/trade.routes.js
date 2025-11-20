const express = require('express');
const router = express.Router();
const TradeController = require('../controllers/trade.controller');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/open', TradeController.getOpenTrades);
router.get('/history', TradeController.getHistory);
router.post('/open', TradeController.openTrade);
router.post('/:id/close', TradeController.closeTrade);
router.get('/stats/summary', TradeController.getStats);
router.get('/stats/detailed', TradeController.getDetailedStats);

module.exports = router;

