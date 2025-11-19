/**
 * Market Controller
 */
const BinanceService = require('../services/BinanceService');
const MarketCandle = require('../models/MarketCandle');

class MarketController {
  static async getSymbols(req, res, next) {
    try {
      const mode = req.query.mode || 'DEMO';
      const symbols = await BinanceService.getSymbols(mode);
      
      res.json({
        success: true,
        data: symbols,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getKlines(req, res, next) {
    try {
      const { symbol, timeframe = '15m', limit = 500 } = req.query;
      const mode = req.query.mode || 'DEMO';
      
      if (!symbol) {
        return res.status(400).json({
          success: false,
          message: 'Symbol is required',
        });
      }
      
      const klines = await BinanceService.getKlines(symbol, timeframe, parseInt(limit), mode);
      
      res.json({
        success: true,
        data: klines,
      });
    } catch (error) {
      next(error);
    }
  }
  
  static async getTicker(req, res, next) {
    try {
      const { symbol } = req.query;
      const mode = req.query.mode || 'DEMO';
      
      if (!symbol) {
        return res.status(400).json({
          success: false,
          message: 'Symbol is required',
        });
      }
      
      const ticker = await BinanceService.getTickerPrice(symbol, mode);
      
      res.json({
        success: true,
        data: ticker,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = MarketController;

