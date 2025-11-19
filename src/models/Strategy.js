/**
 * Strategy Model
 * Chiến lược trading "ăn ít nhiều lần" + lãi kép + AI
 */
const mongoose = require('mongoose');

const strategySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    // Danh sách symbol được phép trade
    symbolList: {
      type: [String],
      default: ['BTCUSDT', 'ETHUSDT'],
    },
    // Thông số cơ bản
    initialCapital: {
      type: Number,
      required: true,
      default: 10000,
    },
    riskPerTradePercent: {
      type: Number,
      required: true,
      default: 2, // 2% rủi ro mỗi lệnh
    },
    tpPercent: {
      type: Number,
      required: true,
      default: 1, // Take profit 1%
    },
    slPercent: {
      type: Number,
      required: true,
      default: 1, // Stop loss 1%
    },
    leverage: {
      type: Number,
      default: 10,
      min: 1,
      max: 125,
    },
    maxConcurrentTrades: {
      type: Number,
      default: 5,
    },
    maxTradesPerDay: {
      type: Number,
      default: 20,
    },
    // AI Configuration (AI-FIRST: luôn bật)
    aiEnabled: {
      type: Boolean,
      default: true, // Luôn true theo yêu cầu
    },
    aiModelConfigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AiModelConfig',
    },
    minConfidenceToTrade: {
      type: Number,
      default: 0.6, // Confidence tối thiểu để trade (0-1)
      min: 0,
      max: 1,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

strategySchema.index({ userId: 1 });

module.exports = mongoose.model('Strategy', strategySchema);

