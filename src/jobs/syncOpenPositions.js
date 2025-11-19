/**
 * Job: Sync Open Positions
 * Đồng bộ trạng thái lệnh mở với Binance (hoặc mock cho DEMO)
 * TODO: Implement cron job để chạy định kỳ
 */
const Trade = require('../models/Trade');
const ExchangeAccount = require('../models/ExchangeAccount');
const BinanceService = require('../services/BinanceService');
const logger = require('../utils/logger');

async function syncOpenPositions() {
  try {
    const openTrades = await Trade.find({ status: 'OPEN' });
    
    logger.info(`Syncing ${openTrades.length} open positions...`);
    
    for (const trade of openTrades) {
      try {
        const account = await ExchangeAccount.findById(trade.exchangeAccountId);
        
        if (!account || !account.isActive) {
          continue;
        }
        
        if (trade.mode === 'DEMO') {
          // DEMO: Mock sync (có thể check TP/SL và tự động đóng)
          // TODO: Implement demo position sync logic
        } else if (trade.mode === 'LIVE' && account.apiKey) {
          // LIVE: Gọi Binance API để check position
          // TODO: Implement live position sync
          // const position = await BinanceService.getPosition(...)
        }
      } catch (error) {
        logger.error(`Error syncing trade ${trade._id}:`, error);
      }
    }
    
    logger.info('Position sync completed');
  } catch (error) {
    logger.error('syncOpenPositions error:', error);
  }
}

// Export để có thể gọi từ cron job hoặc manual
module.exports = syncOpenPositions;

