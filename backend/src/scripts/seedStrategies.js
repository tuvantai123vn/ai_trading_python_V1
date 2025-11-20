/**
 * Seed script: Tạo strategies mặc định cho user mới
 * Chạy khi user đăng ký hoặc có thể chạy manual
 */
const Strategy = require('../models/Strategy');
const AiModelConfig = require('../models/AiModelConfig');
const logger = require('../utils/logger');

/**
 * Tạo strategies mặc định cho user
 */
async function seedStrategies(userId) {
  try {
    // Kiểm tra đã có strategies chưa
    const existing = await Strategy.countDocuments({ userId });
    if (existing > 0) {
      logger.info(`User ${userId} already has strategies, skipping seed`);
      return;
    }

    // Strategy 1: Conservative (Bảo thủ - ăn ít nhiều lần)
    const strategy1 = await Strategy.create({
      userId,
      name: 'Conservative - Ăn ít nhiều lần',
      description: 'Chiến lược bảo thủ, risk thấp, TP/SL nhỏ, nhiều lệnh nhỏ để compound',
      symbolList: ['BTCUSDT', 'ETHUSDT', 'BNBUSDT'],
      initialCapital: 10000,
      riskPerTradePercent: 1.5, // 1.5% risk mỗi lệnh
      tpPercent: 0.8, // TP 0.8%
      slPercent: 0.8, // SL 0.8%
      leverage: 5, // Leverage thấp
      maxConcurrentTrades: 3,
      maxTradesPerDay: 15,
      aiEnabled: true,
      minConfidenceToTrade: 0.65, // Confidence cao hơn
      isDefault: true,
    });

    // AI Config cho Strategy 1
    await AiModelConfig.create({
      strategyId: strategy1._id,
      name: 'Conservative AI Config',
      description: 'AI config cho chiến lược bảo thủ - ưu tiên accuracy',
      parameters: {
        rsiOversold: 25,
        rsiOverbought: 75,
        maShort: 9,
        maLong: 21,
        volatilityThreshold: 0.015, // Volatility thấp
        avoidNewsHours: true,
      },
      minConfidenceToTrade: 0.65,
    });

    strategy1.aiModelConfigId = (await AiModelConfig.findOne({ strategyId: strategy1._id }))._id;
    await strategy1.save();

    // Strategy 2: Aggressive (Tích cực - lợi nhuận cao hơn)
    const strategy2 = await Strategy.create({
      userId,
      name: 'Aggressive - Lợi nhuận cao',
      description: 'Chiến lược tích cực, risk cao hơn, TP/SL lớn hơn, ít lệnh nhưng lợi nhuận cao',
      symbolList: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'ADAUSDT'],
      initialCapital: 10000,
      riskPerTradePercent: 3, // 3% risk
      tpPercent: 2, // TP 2%
      slPercent: 1.5, // SL 1.5%
      leverage: 10,
      maxConcurrentTrades: 5,
      maxTradesPerDay: 10,
      aiEnabled: true,
      minConfidenceToTrade: 0.55, // Confidence thấp hơn để có nhiều cơ hội
      isDefault: false,
    });

    await AiModelConfig.create({
      strategyId: strategy2._id,
      name: 'Aggressive AI Config',
      description: 'AI config cho chiến lược tích cực - chấp nhận risk cao hơn',
      parameters: {
        rsiOversold: 30,
        rsiOverbought: 70,
        maShort: 7,
        maLong: 20,
        volatilityThreshold: 0.03, // Chấp nhận volatility cao hơn
        avoidNewsHours: false,
      },
      minConfidenceToTrade: 0.55,
    });

    strategy2.aiModelConfigId = (await AiModelConfig.findOne({ strategyId: strategy2._id }))._id;
    await strategy2.save();

    // Strategy 3: Scalping (Lướt sóng - timeframe nhỏ)
    const strategy3 = await Strategy.create({
      userId,
      name: 'Scalping - Lướt sóng nhanh',
      description: 'Chiến lược scalping, nhiều lệnh nhỏ, timeframe ngắn, compound nhanh',
      symbolList: ['BTCUSDT', 'ETHUSDT'],
      initialCapital: 10000,
      riskPerTradePercent: 1, // Risk rất thấp
      tpPercent: 0.5, // TP nhỏ
      slPercent: 0.5, // SL nhỏ
      leverage: 10,
      maxConcurrentTrades: 5,
      maxTradesPerDay: 30, // Nhiều lệnh
      aiEnabled: true,
      minConfidenceToTrade: 0.6,
      isDefault: false,
    });

    await AiModelConfig.create({
      strategyId: strategy3._id,
      name: 'Scalping AI Config',
      description: 'AI config cho scalping - timeframe ngắn, phản ứng nhanh',
      parameters: {
        rsiOversold: 35,
        rsiOverbought: 65,
        maShort: 5,
        maLong: 15,
        volatilityThreshold: 0.01,
        avoidNewsHours: true,
      },
      minConfidenceToTrade: 0.6,
    });

    strategy3.aiModelConfigId = (await AiModelConfig.findOne({ strategyId: strategy3._id }))._id;
    await strategy3.save();

    logger.info(`Created 3 default strategies for user ${userId}`);
    
    return [strategy1, strategy2, strategy3];
  } catch (error) {
    logger.error('Error seeding strategies:', error);
    throw error;
  }
}

module.exports = { seedStrategies };

