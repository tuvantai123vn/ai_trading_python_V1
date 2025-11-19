/**
 * TradeService
 * Quản lý lệnh giao dịch (luôn tích hợp AI)
 */
const Trade = require('../models/Trade');
const Strategy = require('../models/Strategy');
const ExchangeAccount = require('../models/ExchangeAccount');
const AiService = require('./AiService');
const BinanceService = require('./BinanceService');
const { calculatePositionSize, calculatePnLPercent } = require('../utils/positionSizing');
const logger = require('../utils/logger');

class TradeService {
  /**
   * Mở lệnh mới (flow có AI)
   */
  static async openTrade(userId, tradeData) {
    try {
      const {
        strategyId,
        exchangeAccountId,
        symbol,
        side,
        mode,
        timeframe = '15m',
      } = tradeData;
      
      // Lấy strategy và account
      const strategy = await Strategy.findById(strategyId);
      if (!strategy) {
        throw new Error('Strategy not found');
      }
      
      if (!strategy.aiEnabled) {
        throw new Error('Strategy must have AI enabled');
      }
      
      const account = await ExchangeAccount.findById(exchangeAccountId);
      if (!account) {
        throw new Error('Exchange account not found');
      }
      
      if (account.userId.toString() !== userId.toString()) {
        throw new Error('Unauthorized');
      }
      
      // Bước 1: Gọi AI để lấy signal
      const aiSignal = await AiService.getSignal(strategyId, symbol, timeframe);
      
      logger.info(`AI Signal: ${aiSignal.suggestedDirection} (confidence: ${aiSignal.confidence})`);
      
      // Bước 2: Kiểm tra confidence
      const userOverridenAi = aiSignal.suggestedDirection !== side && side !== 'NO_TRADE';
      
      if (aiSignal.confidence < strategy.minConfidenceToTrade) {
        logger.warn(`Low AI confidence: ${aiSignal.confidence} < ${strategy.minConfidenceToTrade}`);
        // Vẫn cho phép trade nhưng log warning
      }
      
      // Bước 3: Lấy giá hiện tại
      const ticker = await BinanceService.getTickerPrice(symbol, mode);
      const entryPrice = ticker.price;
      
      // Bước 4: Tính position size (compound)
      // Lấy vốn hiện tại (demo hoặc từ account)
      let currentCapital = strategy.initialCapital;
      if (mode === 'DEMO') {
        currentCapital = account.balanceDemo;
      } else {
        // TODO: Lấy balance từ Binance API
        currentCapital = strategy.initialCapital;
      }
      
      // Tính quantity
      const qty = calculatePositionSize(
        currentCapital,
        strategy.riskPerTradePercent,
        entryPrice,
        strategy.slPercent,
        strategy.leverage
      );
      
      // Bước 5: Tính TP/SL (ưu tiên AI suggestion nếu có)
      const tpPercent = aiSignal.suggestedTpPercent || strategy.tpPercent;
      const slPercent = aiSignal.suggestedSlPercent || strategy.slPercent;
      
      const tpPrice = side === 'LONG'
        ? entryPrice * (1 + tpPercent / 100)
        : entryPrice * (1 - tpPercent / 100);
      
      const slPrice = side === 'LONG'
        ? entryPrice * (1 - slPercent / 100)
        : entryPrice * (1 + slPercent / 100);
      
      // Bước 6: Tạo lệnh
      let exchangeResponse = null;
      
      if (mode === 'DEMO') {
        // Demo: tạo lệnh ảo
        exchangeResponse = {
          orderId: `DEMO_${Date.now()}`,
          status: 'FILLED',
          executedQty: qty,
        };
      } else {
        // LIVE: gọi Binance API
        // CẢNH BÁO: Dùng tiền thật
        if (!account.apiKey || !account.apiSecret) {
          throw new Error('API credentials not configured for LIVE account');
        }
        
        try {
          exchangeResponse = await BinanceService.placeOrder(
            {
              symbol,
              side: side === 'LONG' ? 'BUY' : 'SELL',
              type: 'MARKET',
              quantity: qty,
              leverage: strategy.leverage,
            },
            account.apiKey,
            account.apiSecret,
            mode
          );
        } catch (error) {
          logger.error('Binance placeOrder error:', error);
          throw new Error(`Failed to place order on Binance: ${error.message}`);
        }
      }
      
      // Bước 7: Lưu vào DB
      const trade = await Trade.create({
        userId,
        strategyId,
        exchangeAccountId,
        mode,
        symbol,
        side,
        entryPrice,
        qty,
        leverage: strategy.leverage,
        tpPrice,
        slPrice,
        status: 'OPEN',
        aiDirection: aiSignal.suggestedDirection,
        aiConfidence: aiSignal.confidence,
        aiSuggestedTpPercent: tpPercent,
        aiSuggestedSlPercent: slPercent,
        userOverridenAi,
        rawExchangeResponse: exchangeResponse,
      });
      
      logger.info(`Trade opened: ${trade._id} - ${symbol} ${side} (AI: ${aiSignal.suggestedDirection})`);
      
      return {
        trade,
        aiSignal,
        warning: userOverridenAi
          ? 'AI suggested different direction'
          : aiSignal.confidence < strategy.minConfidenceToTrade
          ? 'Low AI confidence'
          : null,
      };
    } catch (error) {
      logger.error('TradeService openTrade error:', error);
      throw error;
    }
  }
  
  /**
   * Đóng lệnh
   */
  static async closeTrade(userId, tradeId, exitPrice = null) {
    try {
      const trade = await Trade.findOne({ _id: tradeId, userId });
      if (!trade) {
        throw new Error('Trade not found');
      }
      
      if (trade.status !== 'OPEN') {
        throw new Error('Trade is not open');
      }
      
      // Lấy giá exit (nếu không có thì dùng TP hoặc SL)
      let finalExitPrice = exitPrice;
      if (!finalExitPrice) {
        // Demo: giả lập đóng ở TP hoặc SL
        finalExitPrice = trade.tpPrice || trade.slPrice || trade.entryPrice;
      } else {
        // LIVE: lấy từ Binance
        if (trade.mode === 'LIVE') {
          const account = await ExchangeAccount.findById(trade.exchangeAccountId);
          if (account && account.apiKey) {
            // TODO: Gọi Binance API để đóng lệnh
            // const response = await BinanceService.closeOrder(...)
          }
        }
      }
      
      // Tính PnL
      const pnlPercent = calculatePnLPercent(
        trade.entryPrice,
        finalExitPrice,
        trade.side,
        trade.leverage
      );
      
      const pnl = (trade.entryPrice * trade.qty * pnlPercent) / 100;
      
      // Cập nhật trade
      trade.status = 'CLOSED';
      trade.closeTime = new Date();
      trade.pnl = pnl;
      trade.pnlPercent = pnlPercent;
      await trade.save();
      
      // Gửi feedback cho AI
      const actualDirection = pnl > 0 ? trade.side : trade.side === 'LONG' ? 'SHORT' : 'LONG';
      const resultLabel = pnl > 0 ? 'WIN' : 'LOSS';
      
      // Lấy features từ trade (có thể lưu lại khi mở lệnh)
      const features = {
        // Có thể lấy từ market data tại thời điểm mở lệnh
        // Tạm thời dùng giá trị mặc định
        rsi: null,
        maShort: null,
        maLong: null,
        volatility: null,
      };
      
      await AiService.logFeedback(
        userId,
        trade.strategyId,
        trade.symbol,
        '15m', // timeframe
        features,
        trade.aiDirection,
        trade.aiConfidence,
        actualDirection,
        resultLabel,
        Math.abs(pnlPercent), // error
        trade._id
      );
      
      // Cập nhật balance demo nếu là DEMO
      if (trade.mode === 'DEMO') {
        const account = await ExchangeAccount.findById(trade.exchangeAccountId);
        if (account) {
          account.balanceDemo += pnl;
          await account.save();
        }
      }
      
      logger.info(`Trade closed: ${tradeId} - PnL: ${pnl.toFixed(2)} (${pnlPercent.toFixed(2)}%)`);
      
      return trade;
    } catch (error) {
      logger.error('TradeService closeTrade error:', error);
      throw error;
    }
  }
  
  /**
   * Lấy thống kê tổng quan
   */
  static async getStats(userId) {
    try {
      const trades = await Trade.find({ userId });
      
      const openTrades = trades.filter(t => t.status === 'OPEN');
      const closedTrades = trades.filter(t => t.status === 'CLOSED');
      
      const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const wins = closedTrades.filter(t => t.pnl > 0).length;
      const losses = closedTrades.filter(t => t.pnl < 0).length;
      const winRate = closedTrades.length > 0 ? wins / closedTrades.length : 0;
      
      return {
        totalTrades: trades.length,
        openTrades: openTrades.length,
        closedTrades: closedTrades.length,
        totalPnL,
        wins,
        losses,
        winRate,
      };
    } catch (error) {
      logger.error('TradeService getStats error:', error);
      throw error;
    }
  }
}

module.exports = TradeService;

