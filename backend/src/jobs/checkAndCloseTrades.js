/**
 * Job: Tự động check và đóng lệnh khi đạt TP/SL
 * Chạy mỗi 10 giây
 */
const Trade = require('../models/Trade');
const BinanceService = require('../services/BinanceService');
const TradeService = require('../services/TradeService');
const logger = require('../utils/logger');

let intervalId = null;

/**
 * Check một lệnh có đạt TP/SL chưa
 */
async function checkTrade(trade) {
  try {
    // Kiểm tra trade có hợp lệ không
    if (!trade || !trade._id || !trade.symbol || !trade.side) {
      logger.warn(`Invalid trade data: ${JSON.stringify(trade)}`);
      return false;
    }

    // Lấy giá hiện tại
    const ticker = await BinanceService.getTickerPrice(trade.symbol, trade.mode || 'DEMO');
    if (!ticker || !ticker.price) {
      logger.warn(`Failed to get ticker price for ${trade.symbol}`);
      return false;
    }
    
    const currentPrice = ticker.price;
    
    let shouldClose = false;
    let exitPrice = currentPrice;
    let exitReason = '';
    
    // Check TP
    if (trade.tpPrice && trade.tpPrice > 0) {
      if (trade.side === 'LONG' && currentPrice >= trade.tpPrice) {
        shouldClose = true;
        exitPrice = trade.tpPrice;
        exitReason = 'TP_HIT';
      } else if (trade.side === 'SHORT' && currentPrice <= trade.tpPrice) {
        shouldClose = true;
        exitPrice = trade.tpPrice;
        exitReason = 'TP_HIT';
      }
    }
    
    // Check SL
    if (trade.slPrice && trade.slPrice > 0 && !shouldClose) {
      if (trade.side === 'LONG' && currentPrice <= trade.slPrice) {
        shouldClose = true;
        exitPrice = trade.slPrice;
        exitReason = 'SL_HIT';
      } else if (trade.side === 'SHORT' && currentPrice >= trade.slPrice) {
        shouldClose = true;
        exitPrice = trade.slPrice;
        exitReason = 'SL_HIT';
      }
    }
    
    if (shouldClose) {
      logger.info(`Auto closing trade ${trade._id} - ${trade.symbol} ${trade.side} - Reason: ${exitReason} - Exit Price: ${exitPrice}`);
      try {
        await TradeService.closeTrade(trade.userId.toString(), trade._id.toString(), exitPrice);
        return true;
      } catch (closeError) {
        logger.error(`Error closing trade ${trade._id}:`, closeError);
        return false;
      }
    }
    
    return false;
  } catch (error) {
    logger.error(`Error checking trade ${trade._id}:`, error);
    return false;
  }
}

/**
 * Check tất cả lệnh đang mở
 */
async function checkAllOpenTrades() {
  try {
    const openTrades = await Trade.find({ status: 'OPEN' }).populate('userId').populate('strategyId');
    
    if (openTrades.length === 0) {
      return;
    }
    
    logger.info(`Checking ${openTrades.length} open trades for TP/SL...`);
    
    // Check từng lệnh (có thể parallel nhưng để tuần tự để tránh quá tải)
    let closedCount = 0;
    for (const trade of openTrades) {
      try {
        const closed = await checkTrade(trade);
        if (closed) {
          closedCount++;
        }
        // Delay nhỏ giữa các lệnh để tránh rate limit
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (tradeError) {
        logger.error(`Error processing trade ${trade._id}:`, tradeError);
        // Tiếp tục với trade tiếp theo
      }
    }
    
    if (closedCount > 0) {
      logger.info(`Closed ${closedCount} trades automatically`);
    }
  } catch (error) {
    logger.error('Error in checkAllOpenTrades:', error);
    logger.error('Error stack:', error.stack);
  }
}

/**
 * Start job
 */
function start() {
  if (intervalId) {
    logger.warn('checkAndCloseTrades job is already running');
    return;
  }
  
  logger.info('Starting checkAndCloseTrades job (every 1 second - realtime)');
  
  // Chạy ngay lập tức
  checkAllOpenTrades();
  
  // Sau đó chạy mỗi 1 giây để check realtime (ngắt lệnh ngay khi đạt TP/SL)
  intervalId = setInterval(() => {
    checkAllOpenTrades();
  }, 1000); // 1 giây - realtime check
}

/**
 * Stop job
 */
function stop() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logger.info('Stopped checkAndCloseTrades job');
  }
}

module.exports = {
  start,
  stop,
  checkAllOpenTrades,
};

