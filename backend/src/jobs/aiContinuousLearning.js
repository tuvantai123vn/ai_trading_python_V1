/**
 * Job: AI Continuous Learning từ Market Data
 * AI phân tích market data liên tục và học từ dự đoán, ngay cả khi không đặt lệnh
 * Chạy mỗi 1 phút
 */
const Strategy = require('../models/Strategy');
const AiService = require('../services/AiService');
const BinanceService = require('../services/BinanceService');
const AiSample = require('../models/AiSample');
const logger = require('../utils/logger');

let intervalId = null;
const predictions = new Map(); // Lưu các dự đoán đang theo dõi: { strategyId_symbol_timeframe: { prediction, timestamp, targetPrice, direction } }

/**
 * Phân tích và dự đoán cho một strategy
 * Nếu strategy có autoTradingMode = 'ai_continuous', sẽ tự động đặt lệnh
 */
async function analyzeAndPredict(strategy) {
  try {
    // Chỉ chạy nếu strategy bật auto trading và không bị pause
    if (!strategy.autoTradingEnabled || strategy.paused) {
      return;
    }

    // Chỉ chạy nếu strategy có autoTradingMode = 'ai_continuous'
    // (hoặc không có mode nào được set, mặc định là ai_signal)
    if (strategy.autoTradingMode && strategy.autoTradingMode !== 'ai_continuous') {
      return; // Để autoTrading job xử lý
    }

    const symbols = strategy.autoTradingSymbol
      ? [strategy.autoTradingSymbol]
      : strategy.symbolList;

    if (!symbols || symbols.length === 0) {
      return;
    }

    const timeframe = strategy.autoTradingTimeframe || '5m';

    for (const symbol of symbols) {
      try {
        // Lấy AI signal
        const aiSignal = await AiService.getSignal(
          strategy._id.toString(),
          symbol,
          timeframe
        );

        if (aiSignal.suggestedDirection === 'NO_TRADE') {
          continue;
        }

        // Lấy giá hiện tại
        const ticker = await BinanceService.getTickerPrice(symbol, 'DEMO');
        const currentPrice = ticker.price;

        // Tính target price dựa trên TP suggestion
        const targetPrice = aiSignal.suggestedDirection === 'LONG'
          ? currentPrice * (1 + aiSignal.suggestedTpPercent / 100)
          : currentPrice * (1 - aiSignal.suggestedTpPercent / 100);

        // Lưu prediction để theo dõi
        const key = `${strategy._id}_${symbol}_${timeframe}`;
        predictions.set(key, {
          strategyId: strategy._id,
          userId: strategy.userId,
          symbol,
          timeframe,
          direction: aiSignal.suggestedDirection,
          confidence: aiSignal.confidence,
          currentPrice,
          targetPrice,
          targetPercent: aiSignal.suggestedTpPercent,
          timestamp: new Date(),
          slPrice: aiSignal.suggestedDirection === 'LONG'
            ? currentPrice * (1 - aiSignal.suggestedSlPercent / 100)
            : currentPrice * (1 + aiSignal.suggestedSlPercent / 100),
        });

        logger.info(`AI Prediction: ${symbol} ${aiSignal.suggestedDirection} - Target: $${targetPrice.toFixed(2)} (${aiSignal.suggestedTpPercent.toFixed(2)}%) - Confidence: ${(aiSignal.confidence * 100).toFixed(0)}%`);

        // Nếu strategy có autoTradingMode = 'ai_continuous' và confidence đủ cao, tự động đặt lệnh
        if (strategy.autoTradingMode === 'ai_continuous' && 
            strategy.autoTradingAccountId &&
            aiSignal.confidence >= (strategy.minConfidenceToTrade || 0.6) &&
            aiSignal.suggestedDirection !== 'NO_TRADE') {
          
          // Kiểm tra số lệnh đang mở
          const Trade = require('../models/Trade');
          const openTradesCount = await Trade.countDocuments({
            userId: strategy.userId,
            strategyId: strategy._id,
            status: 'OPEN',
          });
          
          if (openTradesCount < (strategy.maxConcurrentTrades || 5)) {
            try {
              const TradeService = require('../services/TradeService');
              const account = await require('../models/ExchangeAccount').findById(strategy.autoTradingAccountId);
              
              if (account) {
                logger.info(`AI Continuous: Auto placing trade for ${symbol} ${aiSignal.suggestedDirection}`);
                
                await TradeService.openTrade(strategy.userId.toString(), {
                  strategyId: strategy._id.toString(),
                  exchangeAccountId: strategy.autoTradingAccountId.toString(),
                  symbol,
                  side: aiSignal.suggestedDirection,
                  mode: account.mode || 'DEMO',
                  timeframe,
                });
              }
            } catch (error) {
              logger.error(`Error auto placing trade in AI Continuous mode:`, error);
            }
          }
        }
      } catch (error) {
        logger.error(`Error analyzing ${symbol} for strategy ${strategy._id}:`, error);
      }
    }
  } catch (error) {
    logger.error(`Error in analyzeAndPredict for strategy ${strategy._id}:`, error);
  }
}

/**
 * Check các predictions đã cũ và log feedback
 */
async function checkPredictions() {
  try {
    const now = new Date();
    const keysToRemove = [];

    for (const [key, prediction] of predictions.entries()) {
      try {
        // Chỉ check predictions cũ hơn 1 phút (để có thời gian giá thay đổi)
        const age = now - prediction.timestamp;
        if (age < 60000) {
          continue; // Chưa đủ thời gian
        }

        // Lấy giá hiện tại
        const ticker = await BinanceService.getTickerPrice(prediction.symbol, 'DEMO');
        const currentPrice = ticker.price;

        // Tính xem đã đạt target chưa
        let reachedTarget = false;
        let hitSL = false;

        if (prediction.direction === 'LONG') {
          reachedTarget = currentPrice >= prediction.targetPrice;
          hitSL = currentPrice <= prediction.slPrice;
        } else {
          reachedTarget = currentPrice <= prediction.targetPrice;
          hitSL = currentPrice >= prediction.slPrice;
        }

        // Tính PnL % thực tế
        const actualPnLPercent = prediction.direction === 'LONG'
          ? ((currentPrice - prediction.currentPrice) / prediction.currentPrice) * 100
          : ((prediction.currentPrice - currentPrice) / prediction.currentPrice) * 100;

        // Xác định kết quả
        let resultLabel = 'LOSS';
        if (reachedTarget) {
          resultLabel = 'WIN';
        } else if (hitSL) {
          resultLabel = 'LOSS';
        } else {
          // Chưa đạt target, nhưng có thể đang profit hoặc loss
          resultLabel = actualPnLPercent > 0 ? 'PARTIAL_WIN' : 'PARTIAL_LOSS';
        }

        // Tính error (sai số giữa dự đoán và thực tế)
        const predictedPnLPercent = prediction.targetPercent;
        const error = Math.abs(predictedPnLPercent - Math.abs(actualPnLPercent));

        // Lấy features từ market data tại thời điểm prediction
        // (Có thể lưu lại khi tạo prediction, nhưng tạm thời lấy lại)
        const features = {
          rsi: null, // Có thể lưu lại khi tạo prediction
          maShort: null,
          maLong: null,
          volatility: null,
        };

        // Log feedback để AI học
        await AiService.logFeedback(
          prediction.userId.toString(),
          prediction.strategyId.toString(),
          prediction.symbol,
          prediction.timeframe,
          features,
          prediction.direction,
          prediction.confidence,
          prediction.direction, // actualDirection = predicted direction (vì chưa đặt lệnh)
          resultLabel,
          error,
          null // tradeId = null vì không có lệnh thực tế
        );

        logger.info(`AI Learning: ${prediction.symbol} ${prediction.direction} - Predicted: ${predictedPnLPercent.toFixed(2)}%, Actual: ${actualPnLPercent.toFixed(2)}%, Result: ${resultLabel}, Error: ${error.toFixed(2)}%`);

        // Xóa prediction sau khi đã check (hoặc giữ lại nếu chưa đạt target và chưa hit SL)
        if (reachedTarget || hitSL || age > 3600000) { // 1 giờ
          keysToRemove.push(key);
        }
      } catch (error) {
        logger.error(`Error checking prediction ${key}:`, error);
        keysToRemove.push(key);
      }
    }

    // Xóa các predictions đã check
    keysToRemove.forEach(key => predictions.delete(key));
  } catch (error) {
    logger.error('Error in checkPredictions:', error);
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

    // Phân tích và tạo predictions mới
    for (const strategy of strategies) {
      await analyzeAndPredict(strategy);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Check các predictions cũ
    await checkPredictions();
  } catch (error) {
    logger.error('Error in checkAllStrategies:', error);
  }
}

/**
 * Start job
 */
function start() {
  if (intervalId) {
    logger.warn('aiContinuousLearning job is already running');
    return;
  }

  logger.info('Starting aiContinuousLearning job (every 1 minute)');

  // Chạy ngay lập tức
  checkAllStrategies();

  // Sau đó chạy mỗi 1 phút
  intervalId = setInterval(() => {
    checkAllStrategies();
  }, 60000); // 1 phút
}

/**
 * Stop job
 */
function stop() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logger.info('Stopped aiContinuousLearning job');
  }
}

module.exports = {
  start,
  stop,
  checkAllStrategies,
};

