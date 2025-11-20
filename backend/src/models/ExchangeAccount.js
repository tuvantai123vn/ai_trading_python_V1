/**
 * ExchangeAccount Model
 * Lưu thông tin tài khoản Binance (DEMO hoặc LIVE)
 * CẢNH BÁO: LIVE account dùng tiền thật, rủi ro mất vốn
 */
const mongoose = require('mongoose');

const exchangeAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['DEMO', 'LIVE'],
      required: true,
    },
    // API credentials (encrypted trong production)
    apiKey: {
      type: String,
      // Không required cho DEMO
    },
    apiSecret: {
      type: String,
      // Không required cho DEMO, nhưng nếu có thì nên encrypt
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Số dư demo (ảo)
    balanceDemo: {
      type: Number,
      default: 10000, // Mặc định 10,000 USDT demo
    },
    // Số dư ban đầu (không thay đổi, để tính toán PnL)
    initialBalance: {
      type: Number,
      default: 10000, // Mặc định 10,000 USDT demo
    },
    // Metadata
    lastSyncAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Index để query nhanh
exchangeAccountSchema.index({ userId: 1, type: 1 });

module.exports = mongoose.model('ExchangeAccount', exchangeAccountSchema);

