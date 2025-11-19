/**
 * AiRunMetric Model
 * Thống kê hiệu suất AI theo chiến lược và time window
 */
const mongoose = require('mongoose');

const aiRunMetricSchema = new mongoose.Schema(
  {
    strategyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Strategy',
      required: true,
    },
    window: {
      type: String,
      enum: ['7d', '30d', 'all'],
      required: true,
    },
    // Độ chính xác (% đúng)
    accuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    // Lỗi trung bình
    avgError: {
      type: Number,
      default: 0,
    },
    // Tổng số trade
    totalTrades: {
      type: Number,
      default: 0,
    },
    // Win rate
    winRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    // Số lệnh thắng
    winCount: {
      type: Number,
      default: 0,
    },
    // Số lệnh thua
    lossCount: {
      type: Number,
      default: 0,
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Unique index
aiRunMetricSchema.index({ strategyId: 1, window: 1 }, { unique: true });

module.exports = mongoose.model('AiRunMetric', aiRunMetricSchema);

