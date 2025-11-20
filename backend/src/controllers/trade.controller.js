/**
 * Trade Controller
 */
const Trade = require('../models/Trade');
const TradeService = require('../services/TradeService');

class TradeController {
  static async getOpenTrades(req, res, next) {
    try {
      const trades = await Trade.find({
        userId: req.user.userId,
        status: 'OPEN',
      })
        .populate('strategyId')
        .populate('exchangeAccountId')
        .sort({ openTime: -1 });
      
      res.json({
        success: true,
        data: trades,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getHistory(req, res, next) {
    try {
      const { limit = 100, skip = 0 } = req.query;
      
      const trades = await Trade.find({
        userId: req.user.userId,
        status: 'CLOSED',
      })
        .populate('strategyId')
        .populate('exchangeAccountId')
        .sort({ closeTime: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(skip));
      
      res.json({
        success: true,
        data: trades,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async openTrade(req, res, next) {
    try {
      const result = await TradeService.openTrade(req.user.userId, req.body);
      
      res.status(201).json({
        success: true,
        data: result.trade,
        aiSignal: result.aiSignal,
        warning: result.warning,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async closeTrade(req, res, next) {
    try {
      const { exitPrice } = req.body;
      const trade = await TradeService.closeTrade(req.user.userId, req.params.id, exitPrice);
      
      res.json({
        success: true,
        data: trade,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getStats(req, res, next) {
    try {
      const stats = await TradeService.getStats(req.user.userId);
      
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getDetailedStats(req, res, next) {
    try {
      const stats = await TradeService.getDetailedStats(req.user.userId);
      
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TradeController;

