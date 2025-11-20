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
const { calculateOptimalSplit, calculateEntryPrice } = require('../utils/positionSplitting');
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
        timeframe = '5m',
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
      
      // Bước 4: Tính position size với phân bổ tài sản hợp lý để tránh mất trắng
      // Lấy vốn hiện tại (demo hoặc từ account)
      let currentCapital = strategy.initialCapital;
      if (mode === 'DEMO') {
        currentCapital = account.balanceDemo;
      } else {
        // TODO: Lấy balance từ Binance API
        currentCapital = strategy.initialCapital;
      }
      
      // Kiểm tra số lệnh đang mở và tính tổng margin đang sử dụng
      const openTrades = await Trade.find({
        userId,
        exchangeAccountId,
        status: 'OPEN',
      });
      
      // Tính tổng margin đang sử dụng (entryPrice * qty / leverage)
      const totalUsedMargin = openTrades.reduce((sum, trade) => {
        const margin = (trade.entryPrice * trade.qty) / trade.leverage;
        return sum + margin;
      }, 0);
      
      // Giới hạn: không sử dụng quá 50% tài sản cho tất cả lệnh (tránh mất trắng)
      const maxTotalExposure = currentCapital * 0.5; // 50% tài sản tối đa
      const availableCapital = Math.max(0, maxTotalExposure - totalUsedMargin);
      
      if (availableCapital <= 0) {
        throw new Error(`Không đủ vốn để đặt lệnh. Đang sử dụng ${(totalUsedMargin / currentCapital * 100).toFixed(2)}% tài sản. Tối đa 50% cho phép để tránh mất trắng.`);
      }
      
      // Tính risk amount cho lệnh này
      // Lấy giá trị nhỏ hơn giữa: risk từ available capital hoặc risk từ total capital
      const riskAmount = Math.min(
        availableCapital * (strategy.riskPerTradePercent / 100),
        currentCapital * (strategy.riskPerTradePercent / 100)
      );
      
      // Tính quantity dựa trên risk amount và stop loss
      const stopLossPriceDistance = entryPrice * (strategy.slPercent / 100);
      const quantityWithoutLeverage = riskAmount / stopLossPriceDistance;
      let totalQty = quantityWithoutLeverage * strategy.leverage;
      
      // Kiểm tra margin requirement cho lệnh này
      const requiredMargin = (entryPrice * totalQty) / strategy.leverage;
      
      // Nếu margin requirement vượt quá available capital, điều chỉnh quantity
      if (requiredMargin > availableCapital) {
        // Điều chỉnh quantity để phù hợp với available capital
        totalQty = (availableCapital * strategy.leverage) / entryPrice;
        logger.warn(`Điều chỉnh quantity từ ${(quantityWithoutLeverage * strategy.leverage).toFixed(4)} xuống ${totalQty.toFixed(4)} do giới hạn vốn`);
      }
      
      // Log thông tin phân bổ
      logger.info(`Phân bổ tài sản: Tổng vốn: $${currentCapital.toFixed(2)}, Đã dùng: $${totalUsedMargin.toFixed(2)} (${(totalUsedMargin / currentCapital * 100).toFixed(2)}%), Còn lại: $${availableCapital.toFixed(2)}, Risk lệnh này: $${riskAmount.toFixed(2)} (${strategy.riskPerTradePercent}%), Quantity: ${totalQty.toFixed(4)}`);
      
      // Bước 5: Tính TP/SL (ưu tiên AI suggestion nếu có)
      const tpPercent = aiSignal.suggestedTpPercent || strategy.tpPercent;
      const slPercent = aiSignal.suggestedSlPercent || strategy.slPercent;
      
      // Bước 5.5: AI tự động chia nhỏ lệnh để hạn chế mất trắng
      const volatility = aiSignal.features?.volatility || 0.02;
      const splitResult = calculateOptimalSplit(
        aiSignal.confidence,
        volatility,
        totalQty,
        2, // minOrders
        5  // maxOrders
      );
      
      logger.info(`AI Position Splitting: ${splitResult.numOrders} orders, confidence: ${aiSignal.confidence.toFixed(2)}, volatility: ${volatility.toFixed(4)}`);
      
      // Bước 6: Tạo nhiều lệnh con
      const createdTrades = [];
      
      for (let i = 0; i < splitResult.orders.length; i++) {
        const orderConfig = splitResult.orders[i];
        
        // Tính entry price cho lệnh con
        const orderEntryPrice = calculateEntryPrice(entryPrice, orderConfig.entryPercent, side);
        
        // Tính TP/SL cho từng lệnh con
        const orderTpPercent = tpPercent * orderConfig.tpPercent;
        const orderSlPercent = slPercent * orderConfig.slPercent;
        
        const orderTpPrice = side === 'LONG'
          ? orderEntryPrice * (1 + orderTpPercent / 100)
          : orderEntryPrice * (1 - orderTpPercent / 100);
        
        const orderSlPrice = side === 'LONG'
          ? orderEntryPrice * (1 - orderSlPercent / 100)
          : orderEntryPrice * (1 + orderSlPercent / 100);
        
        // Tạo lệnh con
        let exchangeResponse = null;
        
        if (mode === 'DEMO') {
          // Demo: tạo lệnh ảo
          exchangeResponse = {
            orderId: `DEMO_${Date.now()}_${i}`,
            status: 'FILLED',
            executedQty: orderConfig.qty,
          };
        } else {
          // LIVE: gọi Binance API
          if (!account.apiKey || !account.apiSecret) {
            throw new Error('API credentials not configured for LIVE account');
          }
          
          try {
            exchangeResponse = await BinanceService.placeOrder(
              {
                symbol,
                side: side === 'LONG' ? 'BUY' : 'SELL',
                type: 'MARKET',
                quantity: orderConfig.qty,
                leverage: strategy.leverage,
              },
              account.apiKey,
              account.apiSecret,
              mode
            );
          } catch (error) {
            logger.error(`Binance placeOrder error for order ${i}:`, error);
            // Tiếp tục với lệnh tiếp theo thay vì throw
            continue;
          }
        }
        
        // Lưu lệnh con vào DB
        const trade = await Trade.create({
          userId,
          strategyId,
          exchangeAccountId,
          mode,
          symbol,
          side,
          entryPrice: orderEntryPrice,
          qty: orderConfig.qty,
          leverage: strategy.leverage,
          tpPrice: orderTpPrice,
          slPrice: orderSlPrice,
          status: 'OPEN',
          aiDirection: aiSignal.suggestedDirection,
          aiConfidence: aiSignal.confidence,
          aiSuggestedTpPercent: orderTpPercent,
          aiSuggestedSlPercent: orderSlPercent,
          userOverridenAi,
          rawExchangeResponse: exchangeResponse,
          parentTradeId: i === 0 ? null : createdTrades[0]?._id, // Lệnh đầu là parent
          orderIndex: i, // Thứ tự lệnh con
          totalOrders: splitResult.numOrders, // Tổng số lệnh
        });
        
        createdTrades.push(trade);
        logger.info(`Trade ${i + 1}/${splitResult.numOrders} opened: ${trade._id} - ${symbol} ${side} @ $${orderEntryPrice.toFixed(2)} (qty: ${orderConfig.qty.toFixed(4)})`);
        
        // Delay giữa các lệnh để tránh rate limit
        if (i < splitResult.orders.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      if (createdTrades.length === 0) {
        throw new Error('Failed to create any trades');
      }
      
      logger.info(`All ${createdTrades.length} trades opened for ${symbol} ${side}`);
      
      return {
        trades: createdTrades, // Trả về mảng các lệnh
        trade: createdTrades[0], // Lệnh đầu tiên (backward compatible)
        aiSignal,
        splitInfo: {
          numOrders: splitResult.numOrders,
          totalQty: splitResult.totalQty,
        },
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
        '5m', // timeframe
        features,
        trade.aiDirection,
        trade.aiConfidence,
        actualDirection,
        resultLabel,
        Math.abs(pnlPercent), // error
        trade._id
      );
      
      // Cập nhật balance khi đóng lệnh
      const account = await ExchangeAccount.findById(trade.exchangeAccountId);
      if (account) {
        if (trade.mode === 'DEMO') {
          // DEMO: Cộng/trừ trực tiếp vào balanceDemo
          account.balanceDemo += pnl;
          await account.save();
          logger.info(`DEMO Account balance updated: ${account.balanceDemo.toFixed(2)} (PnL: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)})`);
        } else if (trade.mode === 'LIVE') {
          // LIVE: Balance được quản lý bởi Binance, chỉ log
          // Có thể sync balance từ Binance API nếu cần
          logger.info(`LIVE Trade closed: PnL ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}. Balance managed by Binance.`);
          
          // TODO: Có thể sync balance từ Binance API
          // if (account.apiKey && account.apiSecret) {
          //   const balance = await BinanceService.getBalance(account.apiKey, account.apiSecret, 'LIVE');
          //   // Lưu balance vào account nếu cần
          // }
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

  /**
   * Lấy thống kê chi tiết với so sánh theo thời gian
   */
  static async getDetailedStats(userId) {
    try {
      const ExchangeAccount = require('../models/ExchangeAccount');
      const trades = await Trade.find({ userId });
      
      // Lấy tài khoản để tính tổng tài sản
      const accounts = await ExchangeAccount.find({ userId });
      const demoAccount = accounts.find(a => a.type === 'DEMO');
      const totalBalance = demoAccount ? demoAccount.balanceDemo : 0;
      
      // Tính tổng margin đang sử dụng
      const openTrades = trades.filter(t => t.status === 'OPEN');
      const totalUsedMargin = openTrades.reduce((sum, t) => {
        return sum + ((t.entryPrice * t.qty) / t.leverage);
      }, 0);
      
      // Tính tổng tiền đã đặt lệnh (tổng margin của tất cả lệnh đã đặt)
      const allTradesMargin = trades.reduce((sum, t) => {
        return sum + ((t.entryPrice * t.qty) / t.leverage);
      }, 0);
      
      const closedTrades = trades.filter(t => t.status === 'CLOSED');
      const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const wins = closedTrades.filter(t => t.pnl > 0);
      const losses = closedTrades.filter(t => t.pnl < 0);
      
      // Tính theo thời gian
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      const monthAgo = new Date(today);
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      
      // Lệnh hôm nay
      const todayTrades = closedTrades.filter(t => new Date(t.closeTime) >= today);
      const todayPnL = todayTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const todayWins = todayTrades.filter(t => t.pnl > 0).length;
      const todayLosses = todayTrades.filter(t => t.pnl < 0).length;
      
      // Lệnh hôm qua
      const yesterdayTrades = closedTrades.filter(t => {
        const closeTime = new Date(t.closeTime);
        return closeTime >= yesterday && closeTime < today;
      });
      const yesterdayPnL = yesterdayTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const yesterdayWins = yesterdayTrades.filter(t => t.pnl > 0).length;
      const yesterdayLosses = yesterdayTrades.filter(t => t.pnl < 0).length;
      
      // Lệnh tuần qua
      const weekTrades = closedTrades.filter(t => new Date(t.closeTime) >= weekAgo);
      const weekPnL = weekTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const weekWins = weekTrades.filter(t => t.pnl > 0).length;
      const weekLosses = weekTrades.filter(t => t.pnl < 0).length;
      
      // Lệnh tháng qua
      const monthTrades = closedTrades.filter(t => new Date(t.closeTime) >= monthAgo);
      const monthPnL = monthTrades.reduce((sum, t) => sum + (t.pnl || 0), 0);
      const monthWins = monthTrades.filter(t => t.pnl > 0).length;
      const monthLosses = monthTrades.filter(t => t.pnl < 0).length;
      
      return {
        // Tổng tài sản
        totalBalance,
        totalUsedMargin,
        availableBalance: totalBalance - totalUsedMargin,
        totalInvested: allTradesMargin,
        
        // Tổng quan
        totalTrades: trades.length,
        openTrades: openTrades.length,
        closedTrades: closedTrades.length,
        totalPnL,
        wins: wins.length,
        losses: losses.length,
        winRate: closedTrades.length > 0 ? wins.length / closedTrades.length : 0,
        
        // Hôm nay
        today: {
          trades: todayTrades.length,
          pnl: todayPnL,
          wins: todayWins,
          losses: todayLosses,
          winRate: todayTrades.length > 0 ? todayWins / todayTrades.length : 0,
        },
        
        // Hôm qua
        yesterday: {
          trades: yesterdayTrades.length,
          pnl: yesterdayPnL,
          wins: yesterdayWins,
          losses: yesterdayLosses,
          winRate: yesterdayTrades.length > 0 ? yesterdayWins / yesterdayTrades.length : 0,
        },
        
        // Tuần qua
        week: {
          trades: weekTrades.length,
          pnl: weekPnL,
          wins: weekWins,
          losses: weekLosses,
          winRate: weekTrades.length > 0 ? weekWins / weekTrades.length : 0,
        },
        
        // Tháng qua
        month: {
          trades: monthTrades.length,
          pnl: monthPnL,
          wins: monthWins,
          losses: monthLosses,
          winRate: monthTrades.length > 0 ? monthWins / monthTrades.length : 0,
        },
      };
    } catch (error) {
      logger.error('TradeService getDetailedStats error:', error);
      throw error;
    }
  }
}

module.exports = TradeService;

