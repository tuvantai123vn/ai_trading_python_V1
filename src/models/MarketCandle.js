/**
 * MarketCandle Model
 * Lưu dữ liệu nến (candlestick) từ Binance
 */
const mongoose = require('mongoose');

const marketCandleSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      index: true,
    },
    timeframe: {
      type: String,
      required: true,
      enum: ['1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '12h', '1d', '3d', '1w', '1M'],
    },
    openTime: {
      type: Date,
      required: true,
      index: true,
    },
    open: {
      type: Number,
      required: true,
    },
    high: {
      type: Number,
      required: true,
    },
    low: {
      type: Number,
      required: true,
    },
    close: {
      type: Number,
      required: true,
    },
    volume: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Unique index để tránh duplicate
marketCandleSchema.index({ symbol: 1, timeframe: 1, openTime: 1 }, { unique: true });

module.exports = mongoose.model('MarketCandle', marketCandleSchema);

