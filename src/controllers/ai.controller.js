/**
 * AI Controller
 */
const AiService = require('../services/AiService');
const AiSample = require('../models/AiSample');
const AiRunMetric = require('../models/AiRunMetric');
const Strategy = require('../models/Strategy');

class AiController {
  static async getSimpleSignal(req, res, next) {
    try {
      const { strategyId, symbol, timeframe = '15m' } = req.query;
      
      if (!strategyId || !symbol) {
        return res.status(400).json({
          success: false,
          message: 'strategyId and symbol are required',
        });
      }
      
      // Kiểm tra strategy thuộc user
      const strategy = await Strategy.findById(strategyId);
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      const signal = await AiService.getSignal(strategyId, symbol, timeframe);
      
      res.json({
        success: true,
        data: signal,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async createSample(req, res, next) {
    try {
      const sample = await AiService.logFeedback(
        req.user.userId,
        req.body.strategyId,
        req.body.symbol,
        req.body.timeframe,
        req.body.features,
        req.body.predictedDirection,
        req.body.predictedConfidence,
        req.body.actualDirection,
        req.body.resultLabel,
        req.body.error,
        req.body.tradeId
      );
      
      res.status(201).json({
        success: true,
        data: sample,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async retrain(req, res, next) {
    try {
      const { strategyId } = req.body;
      
      if (!strategyId) {
        return res.status(400).json({
          success: false,
          message: 'strategyId is required',
        });
      }
      
      // Cập nhật metrics
      await AiService.updateMetrics(strategyId, 'all');
      await AiService.updateMetrics(strategyId, '7d');
      await AiService.updateMetrics(strategyId, '30d');
      
      // Self-correction
      await AiService.selfCorrect(strategyId);
      
      res.json({
        success: true,
        message: 'AI retrained and metrics updated',
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getMetrics(req, res, next) {
    try {
      const { strategyId, window = 'all' } = req.query;
      
      if (!strategyId) {
        return res.status(400).json({
          success: false,
          message: 'strategyId is required',
        });
      }
      
      // Kiểm tra strategy thuộc user
      const strategy = await Strategy.findById(strategyId);
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      const metric = await AiRunMetric.findOne({ strategyId, window });
      
      if (!metric) {
        // Trả về metric mặc định
        return res.json({
          success: true,
          data: {
            strategyId,
            window,
            accuracy: 0,
            avgError: 0,
            totalTrades: 0,
            winRate: 0,
            winCount: 0,
            lossCount: 0,
          },
        });
      }
      
      res.json({
        success: true,
        data: metric,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getSamples(req, res, next) {
    try {
      const { strategyId, limit = 100, skip = 0 } = req.query;
      
      const query = { userId: req.user.userId };
      if (strategyId) {
        query.strategyId = strategyId;
      }
      
      const samples = await AiSample.find(query)
        .populate('strategyId')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(skip));
      
      res.json({
        success: true,
        data: samples,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AiController;

