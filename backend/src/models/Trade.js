/**
 * Trade Model
 * Lưu thông tin lệnh giao dịch (có tích hợp AI)
 */
const mongoose = require('mongoose');

const tradeSchema = new mongoose.Schema(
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
    exchangeAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExchangeAccount',
      required: true,
    },
    mode: {
      type: String,
      enum: ['DEMO', 'LIVE'],
      required: true,
    },
    // Thông tin lệnh
    symbol: {
      type: String,
      required: true,
    },
    side: {
      type: String,
      enum: ['LONG', 'SHORT'],
      required: true,
    },
    entryPrice: {
      type: Number,
      required: true,
    },
    qty: {
      type: Number,
      required: true,
    },
    leverage: {
      type: Number,
      required: true,
    },
    tpPrice: {
      type: Number,
    },
    slPrice: {
      type: Number,
    },
    // Trạng thái
    status: {
      type: String,
      enum: ['OPEN', 'CLOSED', 'CANCELLED'],
      default: 'OPEN',
    },
    openTime: {
      type: Date,
      default: Date.now,
    },
    closeTime: {
      type: Date,
    },
    // Kết quả
    pnl: {
      type: Number,
      default: 0,
    },
    pnlPercent: {
      type: Number,
      default: 0,
    },
    // AI Information (AI-FIRST requirement)
    aiDirection: {
      type: String,
      enum: ['LONG', 'SHORT', 'NO_TRADE'],
    },
    aiConfidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    aiSuggestedTpPercent: {
      type: Number,
    },
    aiSuggestedSlPercent: {
      type: Number,
    },
    // Flag: user có override AI không
    userOverridenAi: {
      type: Boolean,
      default: false,
    },
    // Response từ exchange (nếu có)
    rawExchangeResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
    // Multiple orders support (chia nhỏ lệnh)
    parentTradeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trade',
      default: null, // null = lệnh độc lập hoặc lệnh cha
    },
    orderIndex: {
      type: Number,
      default: 0, // Thứ tự lệnh con (0 = lệnh đầu tiên)
    },
    totalOrders: {
      type: Number,
      default: 1, // Tổng số lệnh trong nhóm
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
tradeSchema.index({ userId: 1, status: 1 });
tradeSchema.index({ userId: 1, strategyId: 1 });
tradeSchema.index({ openTime: -1 });

module.exports = mongoose.model('Trade', tradeSchema);

