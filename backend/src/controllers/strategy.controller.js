/**
 * Strategy Controller
 */
const Strategy = require('../models/Strategy');
const StrategyService = require('../services/StrategyService');

class StrategyController {
  static async getStrategies(req, res, next) {
    try {
      const strategies = await Strategy.find({ userId: req.user.userId })
        .populate('aiModelConfigId');
      
      res.json({
        success: true,
        data: strategies,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getStrategy(req, res, next) {
    try {
      if (!req.params.id) {
        return res.status(400).json({
          success: false,
          message: 'Strategy ID is required',
        });
      }
      
      const strategy = await StrategyService.getStrategyWithAi(req.params.id);
      
      if (!strategy) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      if (strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
        });
      }
      
      res.json({
        success: true,
        data: strategy,
      });
    } catch (error) {
      console.error('Error in getStrategy:', error);
      next(error);
    }
  }
  
  static async createStrategy(req, res, next) {
    try {
      const strategy = await StrategyService.createStrategy(
        req.user.userId,
        req.body
      );
      
      res.status(201).json({
        success: true,
        data: strategy,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async updateStrategy(req, res, next) {
    try {
      const strategy = await Strategy.findById(req.params.id);
      
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      Object.assign(strategy, req.body);
      strategy.aiEnabled = true; // Luôn bật AI
      await strategy.save();
      
      res.json({
        success: true,
        data: strategy,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async deleteStrategy(req, res, next) {
    try {
      const strategy = await Strategy.findById(req.params.id);
      
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      await strategy.deleteOne();
      
      res.json({
        success: true,
        message: 'Strategy deleted',
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async simulateCompound(req, res, next) {
    try {
      const strategy = await Strategy.findById(req.params.id);
      
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      const { numTrades = 100, winRate = 0.6 } = req.body;
      const result = StrategyService.simulateCompound(strategy, numTrades, winRate);
      
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Bật/tắt auto trading
   */
  static async toggleAutoTrading(req, res, next) {
    try {
      const strategy = await Strategy.findById(req.params.id);
      
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      const { enabled, accountId, symbol, timeframe } = req.body;
      
      if (enabled !== undefined) {
        strategy.autoTradingEnabled = enabled;
      }
      
      if (accountId !== undefined) {
        strategy.autoTradingAccountId = accountId;
      }
      
      if (symbol !== undefined) {
        strategy.autoTradingSymbol = symbol;
      }
      
      if (timeframe !== undefined) {
        strategy.autoTradingTimeframe = timeframe;
      }
      
      await strategy.save();
      
      res.json({
        success: true,
        data: strategy,
      });
    } catch (error) {
      next(error);
    }
  }
  
  /**
   * Pause/Resume auto trading
   */
  static async pauseResume(req, res, next) {
    try {
      const strategy = await Strategy.findById(req.params.id);
      
      if (!strategy || strategy.userId.toString() !== req.user.userId.toString()) {
        return res.status(404).json({
          success: false,
          message: 'Strategy not found',
        });
      }
      
      const { paused } = req.body;
      
      if (paused !== undefined) {
        strategy.paused = paused;
        await strategy.save();
      }
      
      res.json({
        success: true,
        data: strategy,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = StrategyController;

