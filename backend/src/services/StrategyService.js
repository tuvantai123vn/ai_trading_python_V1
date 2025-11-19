/**
 * StrategyService
 * Quản lý chiến lược trading
 */
const Strategy = require('../models/Strategy');
const AiModelConfig = require('../models/AiModelConfig');
const logger = require('../utils/logger');

class StrategyService {
  /**
   * Tạo chiến lược mới (tự động tạo AI config)
   */
  static async createStrategy(userId, strategyData) {
    try {
      // Tạo strategy
      const strategy = await Strategy.create({
        ...strategyData,
        userId,
        aiEnabled: true, // Luôn bật AI
      });
      
      // Tự động tạo AI config
      const aiConfig = await AiModelConfig.create({
        strategyId: strategy._id,
        name: `${strategyData.name} - AI Config`,
        description: 'Auto-generated AI config',
        parameters: {
          rsiOversold: 30,
          rsiOverbought: 70,
          maShort: 9,
          maLong: 21,
          volatilityThreshold: 0.02,
          avoidNewsHours: true,
        },
        minConfidenceToTrade: strategyData.minConfidenceToTrade || 0.6,
      });
      
      // Link AI config
      strategy.aiModelConfigId = aiConfig._id;
      await strategy.save();
      
      logger.info(`Strategy created: ${strategy.name} with AI config`);
      
      return strategy;
    } catch (error) {
      logger.error('StrategyService createStrategy error:', error);
      throw error;
    }
  }
  
  /**
   * Mô phỏng compound (lãi kép)
   */
  static simulateCompound(strategy, numTrades = 100, winRate = 0.6) {
    const {
      initialCapital,
      riskPerTradePercent,
      tpPercent,
      slPercent,
      leverage,
    } = strategy;
    
    let capital = initialCapital;
    const trades = [];
    let wins = 0;
    let losses = 0;
    
    for (let i = 0; i < numTrades; i++) {
      const isWin = Math.random() < winRate;
      
      // Tính PnL
      let pnl;
      if (isWin) {
        // Win: đạt TP
        pnl = capital * (riskPerTradePercent / 100) * (tpPercent / slPercent) * leverage;
        wins++;
      } else {
        // Loss: chạm SL
        pnl = -capital * (riskPerTradePercent / 100) * leverage;
        losses++;
      }
      
      // Compound: vốn mới = vốn cũ + PnL
      capital = capital + pnl;
      
      trades.push({
        tradeNumber: i + 1,
        capitalBefore: capital - pnl,
        pnl,
        capitalAfter: capital,
        isWin,
      });
      
      // Dừng nếu vốn < 10% ban đầu
      if (capital < initialCapital * 0.1) {
        break;
      }
    }
    
    return {
      initialCapital,
      finalCapital: capital,
      totalReturn: capital - initialCapital,
      totalReturnPercent: ((capital - initialCapital) / initialCapital) * 100,
      wins,
      losses,
      winRate: wins / (wins + losses),
      trades,
    };
  }
  
  /**
   * Lấy strategy với AI config
   */
  static async getStrategyWithAi(strategyId) {
    const strategy = await Strategy.findById(strategyId).populate('aiModelConfigId');
    return strategy;
  }
}

module.exports = StrategyService;

