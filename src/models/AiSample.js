/**
 * AiSample Model
 * Lưu sample training data cho AI (features + prediction + actual result)
 */
const mongoose = require('mongoose');

const aiSampleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    strategyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Strategy',
      required: true,
    },
    symbol: {
      type: String,
      required: true,
    },
    timeframe: {
      type: String,
      required: true,
    },
    // Features tại thời điểm prediction
    features: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        rsi: null,
        maShort: null,
        maLong: null,
        volatility: null,
        volume: null,
        priceChange: null,
        timeOfDay: null,
      },
    },
    // Prediction của AI
    predictedDirection: {
      type: String,
      enum: ['LONG', 'SHORT', 'NO_TRADE'],
      required: true,
    },
    predictedConfidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    // Kết quả thực tế
    actualDirection: {
      type: String,
      enum: ['LONG', 'SHORT', 'NO_TRADE'],
    },
    resultLabel: {
      type: String,
      enum: ['WIN', 'LOSS', 'NO_TRADE'],
    },
    // Error metric (sai lệch bao nhiêu)
    error: {
      type: Number, // Có thể là % PnL sai lệch, hoặc absolute error
    },
    // Reference tới Trade nếu có
    tradeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trade',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
aiSampleSchema.index({ userId: 1, strategyId: 1, createdAt: -1 });
aiSampleSchema.index({ strategyId: 1, resultLabel: 1 });

module.exports = mongoose.model('AiSample', aiSampleSchema);

