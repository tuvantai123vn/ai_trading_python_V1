/**
 * AiService
 * Trung tâm AI: signal prediction, feedback, self-correction
 * Hiện tại dùng rule-based, có thể thay thế bằng ML model sau
 */
const AiModelConfig = require('../models/AiModelConfig');
const AiSample = require('../models/AiSample');
const AiRunMetric = require('../models/AiRunMetric');
const MarketCandle = require('../models/MarketCandle');
const BinanceService = require('./BinanceService');
const logger = require('../utils/logger');

class AiService {
  /**
   * Tính RSI (Relative Strength Index)
   * @param {Array} closes - Mảng giá đóng cửa
   * @param {number} period - Chu kỳ (mặc định 14)
   */
  static calculateRSI(closes, period = 14) {
    if (closes.length < period + 1) return null;
    
    let gains = 0;
    let losses = 0;
    
    // Tính average gain và loss
    for (let i = 1; i <= period; i++) {
      const change = closes[i] - closes[i - 1];
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }
    
    const avgGain = gains / period;
    const avgLoss = losses / period;
    
    if (avgLoss === 0) return 100;
    
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    return rsi;
  }
  
  /**
   * Tính Moving Average
   */
  static calculateMA(closes, period) {
    if (closes.length < period) return null;
    const sum = closes.slice(-period).reduce((a, b) => a + b, 0);
    return sum / period;
  }
  
  /**
   * Tính volatility (độ biến động)
   */
  static calculateVolatility(closes, period = 20) {
    if (closes.length < period) return null;
    const recent = closes.slice(-period);
    const avg = recent.reduce((a, b) => a + b, 0) / period;
    const variance = recent.reduce((sum, price) => sum + Math.pow(price - avg, 2), 0) / period;
    return Math.sqrt(variance) / avg; // Coefficient of variation
  }
  
  /**
   * Lấy features từ market data
   */
  static async getFeatures(symbol, timeframe) {
    try {
      // Lấy klines từ Binance
      const klines = await BinanceService.getKlines(symbol, timeframe, 100);
      
      if (klines.length < 50) {
        throw new Error('Not enough market data');
      }
      
      const closes = klines.map(k => k.close);
      const highs = klines.map(k => k.high);
      const lows = klines.map(k => k.low);
      const volumes = klines.map(k => k.volume);
      
      // Tính indicators
      const rsi = this.calculateRSI(closes);
      const maShort = this.calculateMA(closes, 9);
      const maLong = this.calculateMA(closes, 21);
      const volatility = this.calculateVolatility(closes);
      
      // Price change
      const priceChange = (closes[closes.length - 1] - closes[closes.length - 2]) / closes[closes.length - 2];
      
      // Volume trend
      const avgVolume = volumes.slice(-20).reduce((a, b) => a + b, 0) / 20;
      const currentVolume = volumes[volumes.length - 1];
      const volumeRatio = currentVolume / avgVolume;
      
      // Time of day (hour)
      const now = new Date();
      const hour = now.getHours();
      
      return {
        rsi,
        maShort,
        maLong,
        volatility,
        priceChange,
        volumeRatio,
        currentPrice: closes[closes.length - 1],
        timeOfDay: hour,
      };
    } catch (error) {
      logger.error('AiService getFeatures error:', error);
      throw error;
    }
  }
  
  /**
   * Rule-based prediction (có thể thay bằng ML model sau)
   */
  static predictWithRules(features, parameters) {
    let longScore = 0;
    let shortScore = 0;
    let confidence = 0;
    
    const { rsi, maShort, maLong, volatility, priceChange, volumeRatio } = features;
    const {
      rsiOversold = 30,
      rsiOverbought = 70,
      maShort: maShortParam = 9,
      maLong: maLongParam = 21,
      volatilityThreshold = 0.02,
    } = parameters;
    
    // RSI signals
    if (rsi < rsiOversold) {
      longScore += 2;
    } else if (rsi > rsiOverbought) {
      shortScore += 2;
    }
    
    // MA crossover
    if (maShort && maLong) {
      if (maShort > maLong) {
        longScore += 1.5;
      } else {
        shortScore += 1.5;
      }
    }
    
    // Price momentum
    if (priceChange > 0.001) {
      longScore += 1;
    } else if (priceChange < -0.001) {
      shortScore += 1;
    }
    
    // Volume confirmation
    if (volumeRatio > 1.2) {
      if (priceChange > 0) longScore += 0.5;
      else shortScore += 0.5;
    }
    
    // Volatility filter
    if (volatility && volatility > volatilityThreshold) {
      confidence = 0.3; // Giảm confidence khi volatility cao
    }
    
    // Tính confidence dựa trên score
    const totalScore = longScore + shortScore;
    if (totalScore === 0) {
      return {
        direction: 'NO_TRADE',
        confidence: 0.3,
      };
    }
    
    const direction = longScore > shortScore ? 'LONG' : 'SHORT';
    const scoreDiff = Math.abs(longScore - shortScore);
    confidence = Math.min(0.95, 0.5 + (scoreDiff / totalScore) * 0.45);
    
    // Giảm confidence nếu volatility cao
    if (volatility && volatility > volatilityThreshold) {
      confidence *= 0.7;
    }
    
    return {
      direction,
      confidence: Math.max(0.3, Math.min(0.95, confidence)),
    };
  }
  
  /**
   * Lấy AI signal cho symbol/timeframe
   * Đây là endpoint chính cho AI prediction
   */
  static async getSignal(strategyId, symbol, timeframe = '15m') {
    try {
      // Lấy AI config
      const aiConfig = await AiModelConfig.findOne({ strategyId });
      if (!aiConfig) {
        throw new Error('AI config not found for strategy');
      }
      
      // Lấy features
      const features = await this.getFeatures(symbol, timeframe);
      
      // Predict
      const prediction = this.predictWithRules(features, aiConfig.parameters);
      
      // Gợi ý TP/SL dựa trên volatility
      const suggestedTpPercent = features.volatility ? Math.min(2, features.volatility * 100 * 1.5) : 1;
      const suggestedSlPercent = features.volatility ? Math.min(1.5, features.volatility * 100) : 1;
      
      logger.info(`AI Signal for ${symbol}: ${prediction.direction} (confidence: ${prediction.confidence.toFixed(2)})`);
      
      return {
        suggestedDirection: prediction.direction,
        confidence: prediction.confidence,
        suggestedTpPercent,
        suggestedSlPercent,
        features,
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error('AiService getSignal error:', error);
      throw error;
    }
  }
  
  /**
   * Log feedback sau khi lệnh đóng
   * Lưu sample và cập nhật metrics
   */
  static async logFeedback(
    userId,
    strategyId,
    symbol,
    timeframe,
    features,
    predictedDirection,
    predictedConfidence,
    actualDirection,
    resultLabel,
    error,
    tradeId = null
  ) {
    try {
      // Lưu sample
      const sample = await AiSample.create({
        userId,
        strategyId,
        symbol,
        timeframe,
        features,
        predictedDirection,
        predictedConfidence,
        actualDirection,
        resultLabel,
        error,
        tradeId,
      });
      
      // Cập nhật metrics
      await this.updateMetrics(strategyId);
      
      logger.info(`AI Feedback logged: ${resultLabel} for ${symbol}`);
      
      return sample;
    } catch (error) {
      logger.error('AiService logFeedback error:', error);
      throw error;
    }
  }
  
  /**
   * Cập nhật metrics cho strategy
   */
  static async updateMetrics(strategyId, window = 'all') {
    try {
      // Tính date range
      let startDate = null;
      if (window === '7d') {
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      } else if (window === '30d') {
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      }
      
      // Query samples
      const query = { strategyId, resultLabel: { $in: ['WIN', 'LOSS'] } };
      if (startDate) {
        query.createdAt = { $gte: startDate };
      }
      
      const samples = await AiSample.find(query);
      
      if (samples.length === 0) {
        // Tạo metric mặc định
        await AiRunMetric.findOneAndUpdate(
          { strategyId, window },
          {
            strategyId,
            window,
            accuracy: 0,
            avgError: 0,
            totalTrades: 0,
            winRate: 0,
            winCount: 0,
            lossCount: 0,
            lastUpdatedAt: new Date(),
          },
          { upsert: true }
        );
        return;
      }
      
      // Tính metrics
      const total = samples.length;
      const wins = samples.filter(s => s.resultLabel === 'WIN').length;
      const losses = samples.filter(s => s.resultLabel === 'LOSS').length;
      const winRate = wins / total;
      
      // Accuracy: % prediction đúng direction
      const correctPredictions = samples.filter(
        s => s.predictedDirection === s.actualDirection
      ).length;
      const accuracy = correctPredictions / total;
      
      // Average error
      const errors = samples.filter(s => s.error !== null && s.error !== undefined).map(s => Math.abs(s.error));
      const avgError = errors.length > 0 ? errors.reduce((a, b) => a + b, 0) / errors.length : 0;
      
      // Lưu metric
      await AiRunMetric.findOneAndUpdate(
        { strategyId, window },
        {
          strategyId,
          window,
          accuracy,
          avgError,
          totalTrades: total,
          winRate,
          winCount: wins,
          lossCount: losses,
          lastUpdatedAt: new Date(),
        },
        { upsert: true }
      );
      
      logger.info(`AI Metrics updated for strategy ${strategyId}: accuracy=${accuracy.toFixed(2)}, winRate=${winRate.toFixed(2)}`);
    } catch (error) {
      logger.error('AiService updateMetrics error:', error);
      throw error;
    }
  }
  
  /**
   * Self-correction: điều chỉnh minConfidence dựa trên accuracy
   */
  static async selfCorrect(strategyId) {
    try {
      const metric = await AiRunMetric.findOne({ strategyId, window: '30d' });
      if (!metric || metric.totalTrades < 20) {
        return; // Chưa đủ data
      }
      
      // Nếu accuracy thấp, tăng minConfidence
      if (metric.accuracy < 0.5) {
        const aiConfig = await AiModelConfig.findOne({ strategyId });
        if (aiConfig) {
          const newMinConfidence = Math.min(0.9, aiConfig.minConfidenceToTrade + 0.05);
          aiConfig.minConfidenceToTrade = newMinConfidence;
          await aiConfig.save();
          
          logger.warn(`AI Self-correction: Increased minConfidence to ${newMinConfidence} for strategy ${strategyId}`);
        }
      }
    } catch (error) {
      logger.error('AiService selfCorrect error:', error);
    }
  }
}

module.exports = AiService;

