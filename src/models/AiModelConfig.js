/**
 * AiModelConfig Model
 * Cấu hình model AI cho mỗi chiến lược
 */
const mongoose = require('mongoose');

const aiModelConfigSchema = new mongoose.Schema(
  {
    strategyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Strategy',
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
    },
    // Parameters cho rule-based AI (có thể mở rộng cho ML sau)
    parameters: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        // RSI thresholds
        rsiOversold: 30,
        rsiOverbought: 70,
        // MA periods
        maShort: 9,
        maLong: 21,
        // Volatility threshold
        volatilityThreshold: 0.02,
        // Time-based rules
        avoidNewsHours: true,
      },
    },
    minConfidenceToTrade: {
      type: Number,
      default: 0.6,
      min: 0,
      max: 1,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('AiModelConfig', aiModelConfigSchema);

