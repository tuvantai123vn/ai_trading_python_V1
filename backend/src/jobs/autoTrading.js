/**
 * Job: Tự động đặt lệnh khi có AI signal với confidence cao
 * Chạy mỗi 30 giây (hoặc theo timeframe của strategy)
 */
const Strategy = require('../models/Strategy');
const Trade = require('../models/Trade');
const ExchangeAccount = require('../models/ExchangeAccount');
const AiService = require('../services/AiService');
const TradeService = require('../services/TradeService');
const logger = require('../utils/logger');

let intervalId = null;

/**
 * Check và đặt lệnh cho một strategy
 */
async function checkAndTrade(strategy) {
  try {
    // Kiểm tra strategy có bật auto trading và không bị pause
    if (!strategy.autoTradingEnabled || strategy.paused) {
      return;
    }

    // Chỉ chạy nếu strategy có autoTradingMode = 'ai_signal' hoặc không có mode (backward compatible)
    if (strategy.autoTradingMode && strategy.autoTradingMode !== 'ai_signal') {
      return; // Để aiContinuousLearning job xử lý
    }
    
    // Kiểm tra có account không
    if (!strategy.autoTradingAccountId) {
      logger.warn(`Strategy ${strategy._id} has no autoTradingAccountId`);
      return;
    }
    
    const account = await ExchangeAccount.findById(strategy.autoTradingAccountId);
    if (!account) {
      logger.warn(`Account ${strategy.autoTradingAccountId} not found for strategy ${strategy._id}`);
      return;
    }
    
    // Kiểm tra số lệnh đang mở
    const openTradesCount = await Trade.countDocuments({
      userId: strategy.userId,
      strategyId: strategy._id,
      status: 'OPEN',
    });
    
    if (openTradesCount >= strategy.maxConcurrentTrades) {
      logger.info(`Strategy ${strategy._id} has reached max concurrent trades (${openTradesCount}/${strategy.maxConcurrentTrades})`);
      return;
    }
    
    // Kiểm tra số lệnh trong ngày
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTradesCount = await Trade.countDocuments({
      userId: strategy.userId,
      strategyId: strategy._id,
      openTime: { $gte: today },
    });
    
    if (todayTradesCount >= strategy.maxTradesPerDay) {
      logger.info(`Strategy ${strategy._id} has reached max trades per day (${todayTradesCount}/${strategy.maxTradesPerDay})`);
      return;
    }
    
    // Lấy danh sách symbols để trade
    const symbolsToTrade = strategy.autoTradingSymbol
      ? [strategy.autoTradingSymbol]
      : strategy.symbolList;
    
    if (!symbolsToTrade || symbolsToTrade.length === 0) {
      logger.warn(`Strategy ${strategy._id} has no symbols to trade`);
      return;
    }
    
    // Check từng symbol
    for (const symbol of symbolsToTrade) {
      try {
        // Kiểm tra đã có lệnh mở cho symbol này chưa
        const existingTrade = await Trade.findOne({
          userId: strategy.userId,
          strategyId: strategy._id,
          symbol,
          status: 'OPEN',
        });
        
        if (existingTrade) {
          // Đã có lệnh mở cho symbol này, skip
          continue;
        }
        
        // Lấy AI signal
        const timeframe = strategy.autoTradingTimeframe || '5m';
        const aiSignal = await AiService.getSignal(
          strategy._id.toString(),
          symbol,
          timeframe
        );
        
        // Kiểm tra confidence
        if (aiSignal.confidence < strategy.minConfidenceToTrade) {
          logger.info(`Strategy ${strategy._id} - ${symbol}: Low confidence (${aiSignal.confidence} < ${strategy.minConfidenceToTrade})`);
          continue;
        }
        
        // Kiểm tra direction
        if (aiSignal.suggestedDirection === 'NO_TRADE') {
          continue;
        }
        
        // Đặt lệnh
        logger.info(`Auto trading: Strategy ${strategy._id} - ${symbol} ${aiSignal.suggestedDirection} (confidence: ${aiSignal.confidence})`);
        
        await TradeService.openTrade(strategy.userId.toString(), {
          strategyId: strategy._id.toString(),
          exchangeAccountId: strategy.autoTradingAccountId.toString(),
          symbol,
          side: aiSignal.suggestedDirection,
          mode: account.mode || 'DEMO',
          timeframe,
        });
        
        // Delay giữa các lệnh để tránh rate limit
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        logger.error(`Error auto trading ${symbol} for strategy ${strategy._id}:`, error);
        // Tiếp tục với symbol tiếp theo
      }
    }
  } catch (error) {
    logger.error(`Error in checkAndTrade for strategy ${strategy._id}:`, error);
  }
}

/**
 * Check tất cả strategies có bật auto trading
 */
async function checkAllStrategies() {
  try {
    const strategies = await Strategy.find({
      autoTradingEnabled: true,
      paused: false,
    });
    
    if (strategies.length === 0) {
      return;
    }
    
    logger.info(`Checking ${strategies.length} auto trading strategies...`);
    
    // Check từng strategy
    for (const strategy of strategies) {
      await checkAndTrade(strategy);
      // Delay nhỏ giữa các strategies
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  } catch (error) {
    logger.error('Error in checkAllStrategies:', error);
  }
}

/**
 * Start job
 */
function start() {
  if (intervalId) {
    logger.warn('autoTrading job is already running');
    return;
  }
  
  logger.info('Starting autoTrading job (every 30 seconds)');
  
  // Chạy ngay lập tức
  checkAllStrategies();
  
  // Sau đó chạy mỗi 30 giây
  intervalId = setInterval(() => {
    checkAllStrategies();
  }, 30000); // 30 giây
}

/**
 * Stop job
 */
function stop() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logger.info('Stopped autoTrading job');
  }
}

module.exports = {
  start,
  stop,
  checkAllStrategies,
};


