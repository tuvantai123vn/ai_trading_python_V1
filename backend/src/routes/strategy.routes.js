const express = require('express');
const router = express.Router();
const StrategyController = require('../controllers/strategy.controller');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', StrategyController.getStrategies);
router.get('/:id', StrategyController.getStrategy);
router.post('/', StrategyController.createStrategy);
router.put('/:id', StrategyController.updateStrategy);
router.delete('/:id', StrategyController.deleteStrategy);
router.post('/:id/simulate-compound', StrategyController.simulateCompound);
router.put('/:id/auto-trading', StrategyController.toggleAutoTrading);
router.put('/:id/pause', StrategyController.pauseResume);

module.exports = router;

