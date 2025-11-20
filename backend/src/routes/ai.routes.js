const express = require('express');
const router = express.Router();
const AiController = require('../controllers/ai.controller');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/simple-signal', AiController.getSimpleSignal);
router.post('/samples', AiController.createSample);
router.post('/retrain', AiController.retrain);
router.get('/metrics', AiController.getMetrics);
router.get('/samples', AiController.getSamples);
router.get('/models', AiController.getModelConfigs);

module.exports = router;

